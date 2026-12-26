// The eighth outside check by kinds: every answer with a fact of Anyang says so first, a place nobody here knows is asked about
// once, leaving Anyang, denied days, a registration under way, cancelled and shop leases, city gas, the price of the bags.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { bagPrices, leavesAnyang, strangePlace } from "../desk.js";
import { grade } from "./grade.mjs";
import { asksBack, empty, play, setToday } from "./play.mjs";

const say = async (...messages) => { setToday("2026-12-26"); empty(); return play(messages); };
const SCOPE = /^\*\*(?:For homes and things in Anyang\.\*\* Anywhere else in Korea, ask that town's office or 110\.|안양에 있는 집과 물건에 대한 안내입니다\.\*\* 다른 곳이면 그곳 시·군·구청이나 110에 물어보세요\.|Para casas y cosas en Anyang\.\*\* En otro lugar de Corea, pregunta en la oficina de esa ciudad o al 110\.)$/;
const FACT = /031-\d{3,4}-\d{4}|1544-3002|1599-0903|15990903|anyang\.go\.kr|auc\.or\.kr|\d (?:won|wones)\b|\d원/;
const ASKED = /있는 곳인가요\?|in Anyang\?|está en Anyang\?/;
for (const [name, file, least] of [["the 300 new messages of the eighth check", "strict8-messages.txt", 198], ["175 fresh ones, written before the repair", "fresh8-messages.txt", 125]]) test(`${name}: none wrong, everyday ones answered, and the first line says for whom it holds`, async () => {
  const all = { right: 0, asked: 0, referred: 0, wrong: 0 }, plain = { right: 0, asked: 0, all: 0 }, bad = [], silent = [];
  for (const line of readFileSync(new URL(file, import.meta.url), "utf8").trim().split(/\r?\n/)) {
    const [kind, want, text] = line.split("\t"), reply = await say(...text.split(" >> ")), [mark, why] = grade(want, reply, text.includes(" >> "));
    all[mark]++; if (kind === "p") { plain.all++; if (mark in plain) plain[mark]++; } if (mark === "wrong") bad.push(`${text} | ${want} | ${why}`);
    const [first, ...rest] = reply.content.split("\n");
    if (FACT.test(reply.content) !== SCOPE.test(first) || rest.some((one) => SCOPE.test(one))) silent.push(`${text} | ${first}`);
  }
  if (process.env.COUNT) console.log(JSON.stringify({ file, ...all, plain }));
  assert.deepEqual(bad, []); assert.deepEqual(silent, []); assert.ok(all.right >= least, JSON.stringify(all)); assert.ok(plain.right / plain.all > 0.7 && plain.asked / plain.all < 0.25, JSON.stringify(plain));
});
test("the first line stands in the visitor's language", async () => {
  for (const [text, start] of [["How do I throw away a sofa?", "**For homes"], ["소파 버리는 법", "**안양에 있는"], ["¿Cómo tiro un sofá?", "**Para casas"]]) assert.ok((await say(text)).content.startsWith(start), text);
});
test("a place no list holds is asked about once, before any price, office or number", async () => {
  for (const place of ["조치원읍", "봉평면 무이리", "양수리", "협재리", "하회마을", "홍대입구", "대부도", "안면도", "성수동", "서면역", "교하신도시"]) {
    const { content, question } = await say(`${place} 소파 버리는 값`); assert.equal(question?.slot, "town", place); assert.match(content, ASKED, place); assert.doesNotMatch(content, /\d,000|031-|key=/, place);
  }
  for (const text of ["上海에서 수도요금 이사정산 번호", "LA에 사는데 가구 버릴 곳 좀", "판교에서 매트리스 싱글 버릴때 얼마죠", "판교 도시가스 이사 전화", "in Shibuya how much is it to throw away a chair", "Vivo en Arequipa. ¿Cuánto cuesta tirar un sofá?"]) { const { content, question } = await say(text); assert.equal(question?.slot, "town", text); assert.doesNotMatch(content, /\d,000|031-|1544|key=/, text); }
  const yes = await say("홍대입구에서 소파 버리려는데 얼마", "네, 안양이에요."); assert.match(yes.content, /3,000/); assert.equal(yes.question, null);
  const no = await say("홍대입구에서 소파 버리려는데 얼마", "아니요, 안양이 아니에요."); assert.match(no.content, /110/); assert.doesNotMatch(no.content, /\d,000/);
});
test("Anyang's own neighbourhoods, stations and villages are never asked about, nor are words that only end like places", async () => {
  const HOME = "안양1동 안양7동 명학동 병목안 석수1동 석수2동 충훈동 박달동 호현동 비산1동 비산3동 부흥동 달안동 관양동 인덕원동 부림동 평촌동 평안동 귀인동 호계1동 호계3동 범계동 신촌동 갈산동 안양역 명학역 석수역 관악역 범계역 평촌역 인덕원역 공작마을 귀인마을 꿈마을 동편마을 범계마을 샘마을 푸른마을".split(" ");
  for (const home of HOME) { for (const text of [`${home}에서 이사 수도요금 정산`, `${home} 사는데 냉장고 무료수거`]) assert.equal(strangePlace(text), "", text); assert.match((await say(`${home} 거울 버릴 때 얼마`)).content, /2,000/, home); }
  for (const text of ["소파도 버리고 의자도 버려요", "월세도 신고", "세탁소에서 옷걸이", "사다리 버리기", "항아리 버리기", "양문짜리 옷장", "내놔도 돼요?", "티비 딱 한대도 무료로 와줘요?", "이사시 상수도 요금", "쿠팡에서 산 매트리스", "부모님이랑 사는데 전입신고", "원룸 사는데 매트리스", "E-7 비자로 살고 있어요 이사 신고", "월세로 살고 있어요 이사 신고", "한국에 십년째 살고 있어요 이사 신고", "한국에 오래 살았어요 소파 버리기", "아내와 둘이 살아요 냉장고 버리기", "가족끼리 사는데 전입신고", "외국인으로 살고 있어요 이사 신고", "친척이랑 따로 살아요 전입신고", "단지 입구에 내놔요", "At the office I need a bag", "In Korea how do I throw a sofa", "In January I move, water bill"]) assert.equal(strangePlace(text), "", text);
});
test("moving out of Anyang is an errand of Anyang; the report belongs to the new town", async () => {
  for (const text of ["안양에서 이사 가요", "moving out of Anyang", "Me mudo de Anyang", "안양에서 하남 가요"]) assert.ok(leavesAnyang(text), text);
  for (const text of ["안양으로 이사 왔어요", "moved to Anyang from Suwon", "서울에서 안양으로 이사 갔어요"]) assert.ok(!leavesAnyang(text), text);
  const both = (await say("gas and water phone numbers for moving out of Anyang")).content; assert.match(both, /1544-3002/); assert.match(both, /2445/);
  const report = (await say("I am moving out of Anyang on January 5. When do I report it?")).content; assert.match(report, /110/); assert.doesNotMatch(report, /Jan 19|14 days|key=/);
  const sofa = await say("안양에서 하남 가요 여기서 3인용 소파 버리고 갈건데 얼마"); assert.ok(asksBack(sofa) || /4,000/.test(sofa.content));
});
test("a denied day is no day, and days are read as people write them", async () => {
  for (const [text, due] of [["한국인 오늘 말고 열흘 전에 이사 전입 언제까진가", "2026년 12월 30일"], ["한국인 이사는 어제가 아니라 나흘 전이에요 신고 기한은", "2027년 1월 5일"], ["한국인 전입신고 이달 십오일 이사 마감 계산", "2026년 12월 29일"], ["한국인 전입신고 12월 스무날 이사 언제까지", "2027년 1월 4일"], ["Korean moved Dec 18 not Dec 19 registration deadline", "Jan 4, 2027"], ["I'm Korean. I moved not today but ten days ago. Last day to report?", "Dec 30, 2026"], ["Soy coreano. No me mudé ayer sino hace una semana. ¿Último día para declararlo?", "4 de enero de 2027"]]) { const reply = await say(text), { content } = reply; assert.ok(content.includes(due) || asksBack(reply), `${text}\n${content}`); assert.doesNotMatch(content, /2027년 1월 11일|Jan 11|11 de enero/, text); }
  for (const text of ["한국인 어제나 그제 이사했어요 전입신고 마감일은", "한국인 12월 14일 아니 15일 이사 전입신고 마감일"]) assert.equal((await say(text)).question?.slot, "moveDay", text);
});
test("a registration under way has neither 15 days nor the rules of the registered", async () => {
  for (const text of ["외국인등록 준비중 이사했는데 15일 안에만 하면 돼?", "외국인등록 예약만 해 놨어요 이사 신고 며칠 안에 해요", "I haven't got my ARC appointment yet and I moved. 15 days?", "Estoy tramitando la tarjeta de extranjero y me mudé. ¿15 días?"]) { const { content } = await say(text); assert.match(content, /1345/, text); assert.doesNotMatch(content, /15일 안에 신고|within 15 days|have 15 days|100만원|1,000,000/, text); }
});
test("a cancelled lease that was reported is reported again, and a pure shop is no housing lease", async () => {
  for (const [text, one] of [["월세 40 보증금 500 계약 해제했는데 신고 언제까지", /해제가 확정된 날부터 30일/], ["We cancelled a lease that we had already reported. Do we have to report that?", /within 30 days of the day it is final/], ["상가 월세 100만원 주택임대차신고 해야함?", /신고 대상이 아닙니다/], ["Do I report the lease of my shop?", /no housing lease/], ["¿Tengo que declarar el alquiler de mi local comercial?", /no es una vivienda/]]) { const { content } = await say(text); assert.match(content, one, text); assert.doesNotMatch(content, /답하지 않았습니다|have not answered|No he respondido/, text); }
  assert.doesNotMatch((await say("오피스텔 주거용 보증금 6001만원 월세 없음 신고 대상?")).content, /상가나 사무실/);
});
test("city gas has its own company, and is not mixed up with a stove, a can or the water", async () => {
  for (const text of ["이사전 도시까스 끊는법", "삼천리 이사 번호", "Gas company phone for moving out in Anyang please", "voy a cambiar de piso a quién llamo por el gas", "수도 말구 가스 이사정산 연락처"]) { const { content } = await say(text); assert.match(content, /1544-3002/, text); assert.doesNotMatch(content, /2445/, text); }
  for (const text of ["가스 아니고 물요금 이사정산 전화", "가스레인지 버리는 법", "부탄가스 캔 어떻게 버려요", "How do I throw away a gas can?"]) assert.doesNotMatch((await say(text)).content, /1544-3002/, text);
  const two = (await say("가스 이사 예약 번호랑 의자 버리는 값 알려줘요")).content; assert.match(two, /1544-3002/); assert.match(two, /2,000|어느 것을 말씀하시나요/);
});
test("the price of a city bag, and a size that is not sold with the next ones", async () => {
  for (const [text, one] of [["안양 일반쓰레기 봉투 20리터 얼마예요", /20 L 550원/], ["음쓰 봉지 3리터 하나 얼마함", /3L 봉투는 팔지 않습니다[^]*2\.5 L 80원, 5 L 150원/], ["종량제 일반 10리터랑 음식물 3리터 한장씩 얼마임", /일반용[^\n]*10 L 300원[^]*음식물용[^\n]*3L 봉투는 팔지/], ["how much is a 10 liter general trash bag", /10 L 300 won/], ["cuánto cuesta la bolsa de basura de 20 litros", /20 L 550 wones/]]) assert.match((await say(text)).content, one, text);
  assert.deepEqual(bagPrices(["general"], [{ liters: 30, kind: "general" }])[0].asked, [{ liters: 30, near: [[20, 550], [50, 1400]] }]);
  assert.match((await say("수원에서 쓰던 종량제 봉투 안양에서 써도 돼요?")).content, /5448/);
});
test("eggshells go into the standard bag, and 'no … sino', 'not … but' leave only the second", async () => {
  const shell = await say("계란껍데기음식물이야일반이야"); assert.ok(asksBack(shell) || /종량제봉투/.test(shell.content));
  const sofa = (await say("no quiero tirar la nevera sino un sofá de dos plazas cuánto pago")).content; assert.match(sofa, /3,000|¿A cuál te refieres/); assert.doesNotMatch(sofa, /nevera|frigor|Electrodom/i);
  const chair = (await say("not the water bill but a chair, how much to throw it away")).content; assert.match(chair, /2,000|Which of these/); assert.doesNotMatch(chair, /2445/);
});
