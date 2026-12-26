// The twelfth outside check. Its six messages with only wrong days on the buttons, and five wrong answers of the older sets.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { tongueOf } from "../tongues.js";
import { SAY } from "../visitor.js";
import { due, grade } from "./grade.mjs";
import { empty, play, setToday } from "./play.mjs";

const say = async (...messages) => { setToday("2026-12-26"); empty(); return play(messages); };
const SIX = [
  ["12월 21일 새벽 기준 그제 이사했어요 전입신고 마감은", "2026-12-19", 0], ["오늘로 이사 14일차 전입신고 언제까지", "2026-12-13", 0], ["이사하고 이틀 뒤인 어제 전입신고하려다 못 했어요 기한은", "2026-12-23", 0],
  ["내일이면 이사 온 지 16일 전입신고 마감은", "2026-12-11", 0], ["외국인 체류지 신고 12월 20일 빼기 6일에 이사했어요 언제까지", "2026-12-14", 1], ["등록외국인 이사한 지 만 15일 어제 됐어요 언제까지 신고", "2026-12-10", 1],
];
const shown = (date) => { const [y, m, d] = date.split("-").map(Number); return `${y}년 ${m}월 ${d}일`; };
test("a counted day is asked for with no day on a button, and the date box gives the right last day", async () => {
  for (const [text, event, who] of SIX) {
    const open = await say(text); assert.equal(open.question?.slot, "moveDay", text); assert.deepEqual(open.question.options, [], text);
    const { content } = await say(text, SAY.moveDay(event, "ko"), SAY.status.ko[who]); assert.ok(content.includes(`기한은 ${shown(due(`${event}/${who ? 15 : 14}`))}`), `${text} ${content}`);
  }
});
test("a plain day keeps its button while something else of the message is open, a doubt beside it takes it away", async () => {
  const plain = "저는 등록외국인이고 아내는 한국인이에요. 1월 9일 이사, 월세예요. 체크리스트 만들어 주세요"; assert.deepEqual((await say(plain)).question.options, [SAY.moveDay("2027-01-09", "ko")]);
  for (const more of ["이틀 전", "그 전날", "10일", "아니면 1월 10일", "토요일 다음", "쯤", "정정", "하루 뒤"]) for (const text of [plain.replace("1월 9일", `1월 9일 ${more}`), `${plain} ${more}`]) { const { question } = await say(text); assert.ok(!(question?.options || []).some((one) => /월 \d+일/.test(one)), text); }
});
test("60 fresh messages with days said in odd ways: no wrong last day and no day on a button", async () => {
  for (const line of readFileSync(new URL("fresh13-messages.txt", import.meta.url), "utf8").trim().split(/\r?\n/)) { const [, want, text] = line.split("\t"), turns = text.split(" || "), reply = await say(...turns), [mark, why] = grade(want, reply, turns.length > 1); assert.notEqual(mark, "wrong", `${text} ${why}`); if (["moveDay", "signed"].includes(reply.question?.slot) && !tongueOf(turns.at(-1))) assert.deepEqual(reply.question.options, [], text); }
});
test("a part that was not taken out, a fault, the glass of a table, the chair of a desk", async () => {
  for (const text of ["냉장고 부품 안 뺐는데 무료로 수거 오나요", "세탁기 분해 안 했어요 무료 수거 되나요", "망가진 냉장고 버리려면 어떻게 해요"]) { const { content } = await say(text); assert.match(content, /1599-0903/, text); assert.doesNotMatch(content, /무상수거 대상이 아닙니다/, text); }
  for (const text of ["냉장고 부품 뺐는데 무료로 수거 오나요", "냉장고 부품 몇 개는 안 뺐고 모터는 뺐는데 무료 수거 돼요", "부서진 전기밥솥 버리는 가격"]) assert.match((await say(text)).content, /무상수거 대상이 아닙니다/, text);
  assert.match((await say("깨진 유리 식탁 상판 버리는 비용 얼마예요")).content, /식탁유리·깨진 유리: 3,000원/);
  const cooker = (await say("망가진 전기밥솥 유료 배출 가격")).content; assert.match(cooker, /전기밥솥: 모든 규격 2,000원/); assert.match(cooker, /훼손된 제품은 무상으로 배출할 수 없습니다/);
  for (const text of ["책상의자 하나 버리면 얼마죠", "식탁 의자 한 개 버리는데 얼마예요"]) { const { content, question } = await say(text); assert.equal(question, null, text); assert.match(content, /의자: 2,000원/, text); assert.doesNotMatch(content, /[45],000원/, text); }
  const two = await say("책상 의자 버리면 얼마죠"); assert.equal(two.question.options.length, 2);
  const power = (await say("한전 자동납부 해지랑 이사예약취소 차이")).content; assert.match(power, /한국전력\(123\)/); assert.doesNotMatch(power, /정산합니다|지우기|031-8045-7000에 물어보세요\.$/);
});
// ---- What the check found beside the days, and the plain questions a clerk answers at once.
const every = (lines) => lines.trim().split("\n").map((line) => line.trim().split(" => "));
test("a lost card, a proxy, a minor and a new registration are looked at before the general advice", async () => {
  const GENERAL = /전입한 날부터 14일|이사한 날부터 15일/;
  for (const [text, yes] of every(`
    혼자 사는데 전입신고 대리로 되나요 => 위임을 받으면[^]*정부24에서는 대리 신고를 할 수 없습니다
    전입신고를 남편이 대신 해도 되나요 => 위임을 받으면 세대주의 배우자
    주민등록증 분실 신고 어떻게 해요 => 읍·면·동 행정복지센터나 정부24
    외국인등록증 잃어버렸어요 => 1345
    미성년자만 이사하는데 온라인 전입신고 가능한지 => 미성년자만 이사할 때
    전입신고 말소 후 재등록 구비서류 => 재등록은 일반 전입신고와 절차가 다르며`)) { const { content } = await say(text); assert.match(content, new RegExp(yes), text); assert.doesNotMatch(content, GENERAL, text); }
  // The same words in another matter leave the general advice where it was.
  for (const text of ["그 대신 전입 신고 알려줘", "전입신고 대신 체류지 변경신고 하면 되나요", "외국인 친구 대신 내국인인 내 전입신고 기한 알려줘", "고등학생 아이랑 같이 이사하는데 온라인 전입신고 되나요", "거소증 잃어버린게 아니라 애초에 신청 안했어요 주소 신고 며칠"]) assert.match((await say(text)).content, GENERAL, text);
  assert.match((await say("주민등록증 재발급이랑 전입신고 같이 돼요")).content, /주민등록증을 잃어버렸을 때[^]*전입한 날부터 14일/);
});
test("a plain day without a status gives the last day of each status at once, and asks behind it", async () => {
  for (const [text, a, b] of [["오늘 평촌으로 이사 왔는데 전입신고 마감일 알려줘", "2027년 1월 11일", "2027년 1월 11일"], ["12월 18일에 안양으로 이사했어요 전입신고 기한은", "2027년 1월 4일", "2027년 1월 4일"], ["12월 1일에 이사 왔는데 전입신고 늦었죠", "2026년 12월 15일", "2026년 12월 16일"]]) { const { content, question } = await say(text), line = (who) => content.split("\n").find((one) => one.startsWith(`- **${who}`)); assert.ok(line("대한민국 국민").includes(a) && line("등록외국인").includes(b), `${text} ${content}`); assert.equal(question.slot, "status", text); }
  for (const text of ["12월 20일쯤 이사했어요 전입신고 언제까지", "12월 1일 이틀 전에 이사 왔는데 전입신고 늦었죠", "12월 20일 계약했어요 전입신고 언제까지", "어제 안양에 짐 풀었어요 전입신고 마지막 날은?"]) { const { content, question } = await say(text); assert.doesNotMatch(content, /마지막 날은 20|기한은 20/, text); assert.equal(question.slot, "moveDay", text); }
});
test("known rows and entries are shown first", async () => {
  for (const [text, yes] of every(`
    사무용 회전의자 버리는 가격 => 의자: 2,000원
    접이식 의자 버리려면 얼마? => 의자: 2,000원
    플라스틱 의자 폐기 얼마예요 => 의자: 2,000원
    자전거 성인용 한 대 버리는데 얼마예요 => 자전거: 4,000원
    어린이 자전거 스티커 얼마죠 => 자전거: 4,000원[^]*세발자전거: 2,000원
    피아노 업라이트 버리는데 얼마예요 => 업라이트 10,000원
    옷걸이 행거 버리려면 얼마죠 => 옷걸이: 2,000원
    전기장판 1인용 얼마예요 => 전기장판: 4,000원[^]*1599-0903
    깨진 유리컵은 어떻게 버리나요 => 불연성마대에 넣으세요
    도자기 그릇 어디다 버리나요 => 불연성마대에 넣으세요
    투명 페트병 뚜껑도 버려요? => 뚜껑을 닫으세요
    택배 상자 버릴 때 테이프 떼나요 => 테이프, 철핀
    폐의약품 어디 가져가요 => 약국이나 보건소
    소형가전 몇 개부터 방문 수거해요 => 5개 이상이면
    종량제봉투 어디서 사나요 => 판매소 위치 검색[^]*key=4993
    대형폐기물 수거 신청 취소하고 싶어요 => 신청확인[^]*031-8045-7000
    이사 쓰레기 한꺼번에 버리려면 어떻게 하나요 => 종류별로 나눠[^]*불연성 마대`)) { const { content, question } = await say(text); assert.match(content, new RegExp(yes), text); assert.equal(question, null, text); }
  // Another kind, a part, a material or another meaning of the word still asks or refers.
  for (const text of ["접이식 침대 버리는 값", "전동 자전거 버리는 값", "회전 책상 버리는 값", "피아노 의자 버리는 값", "페트병 뚜껑만 모아서 버리는 곳", "깨진 플라스틱 접시 버리는 법", "약장 버리는 값", "의자 약 5개 버리려면 얼마예요", "How do I throw away a medicine cabinet?"]) { const { content, question } = await say(text); assert.equal(question?.slot, "thing", `${text} ${content}`); assert.doesNotMatch(content, /\d,000원|약국/, text); }
});
test("an open change of topic clears the old one, and a no that puts the day right is no veto", async () => {
  for (const chat of [["전입신고 언제까지", "오늘요", "쓰레기봉투 가격"], ["전입신고 언제까지", "오늘요", "쓰레기봉투 가격", "10리터"]]) { const { content } = await say(...chat); assert.match(content, /10 L 300원/); assert.doesNotMatch(content, /전입한 날부터/); }
  const sofa = await say("소파 버리는 값", "쓰레기봉투 가격"); assert.match(sofa.content, /20 L 550원/); assert.equal(sofa.question, null);
  const day = await say("전입신고 언제", "어제요", "아니 그 전날"); assert.doesNotMatch(day.content, /체크리스트|기한은 20|마지막 날은 20/); assert.equal(day.question.slot, "moveDay"); assert.deepEqual(day.question.options, []);
  const lease = await say("12월 2일 계약 임대차 신고 마감", "전입신고는요", "이사는 20일", "계약은 지난달이었어요 임대차 마감은요"); assert.equal(lease.question.slot, "signed"); assert.deepEqual(lease.question.options, []); assert.match(lease.content, /주택임대차신고/);
  assert.match((await say("목록 만들어줘", "한국인이에요", "아니 하지마")).content, /체크리스트는 바꾸지 않았습니다/);
});
test("100 fresh messages, 74 of them plain: none wrong", async () => {
  const all = { right: 0, asked: 0, referred: 0, wrong: 0 }, bad = [];
  for (const line of readFileSync(new URL("fresh14-messages.txt", import.meta.url), "utf8").trim().split(/\r?\n/)) { const [, want, text] = line.split("\t"), turns = text.split(" || "), [mark, why] = grade(want, await say(...turns), turns.length > 1); all[mark]++; if (mark === "wrong") bad.push(`${text} | ${why}`); }
  if (process.env.COUNT) console.log(JSON.stringify(all)); assert.deepEqual(bad, []); assert.ok(all.right >= 90, JSON.stringify(all));
});
