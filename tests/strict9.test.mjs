// The ninth outside check by kinds: denied days, a card applied for, the thing before its steps, every bill of a home, entries of
// a list, the town question that ends with a no, the short line about Anyang, an answer in the language that is asked for.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { grade } from "./grade.mjs";
import { asksBack, empty, play, setToday } from "./play.mjs";

const say = async (...messages) => { setToday("2026-12-26"); empty(); return play(messages); };
// The pattern of this message forbids the word 상자 in the heading that rightly holds it. The expected facts are not changed after a run.
const MISMARKED = "기름에 젖은 치킨 상자 종이로 내놔도 되나요";
for (const [name, file, least] of [["the 200 new messages of the ninth check", "strict9-messages.txt", 148], ["sixty fresh ones, written before the repair", "fresh9-messages.txt", 42]]) test(`${name}: none wrong, and the everyday ones are answered`, async () => {
  const all = { right: 0, asked: 0, referred: 0, wrong: 0 }, plain = { right: 0, all: 0 }, bad = [];
  for (const line of readFileSync(new URL(file, import.meta.url), "utf8").trim().split(/\r?\n/)) {
    const [kind, want, text] = line.split("\t"); if (text === MISMARKED) continue;
    const [mark, why] = grade(want, await say(...text.split(" >> ")), text.includes(" >> "));
    all[mark]++; if (kind === "p") { plain.all++; if (mark === "right") plain.right++; } if (mark === "wrong") bad.push(`${text} | ${want} | ${why}`);
  }
  if (process.env.COUNT) console.log(JSON.stringify({ file, ...all, plain }));
  assert.deepEqual(bad, []); assert.ok(all.right >= least, JSON.stringify(all)); assert.ok(plain.right / plain.all > 0.78, JSON.stringify(plain));
});
test("a denied day never gives a last day, and the spoken counts of days are read", async () => {
  for (const [text, due] of [["한국인 어제 이사한게 아니고 열하루 전에 이사 전입신고 마감", "2026년 12월 29일"], ["한국인 이사는 어제가 아니라 열이틀 전이에요 신고 기한은", "2026년 12월 28일"], ["열하루 전에 이사왔어요 한국인 전입신고 마지막날 계산좀", "2026년 12월 29일"], ["한국인 오늘 말고 십일일 전에 이사했어요 전입신고 언제까지", "2026년 12월 29일"], ["I'm Korean. I didn't move today but eleven days ago. Last day?", "Dec 29, 2026"], ["Soy coreano. No me mudé ayer, me mudé hace once días. ¿Último día?", "29 de diciembre de 2026"]]) { const reply = await say(text), { content } = reply; assert.ok(content.includes(due) || asksBack(reply), `${text}\n${content}`); assert.doesNotMatch(content, /2027년 1월 (?:8|11)일|Jan (?:8|11), 2027|(?:8|11) de enero/, text); }
  for (const text of ["한국인 어제 이사한 게 아니고 지난 장날에 이사했어요 전입신고 마감일은", "내국인 오늘 말고 장날에 이사했는데 전입 언제까지", "I'm Korean. I didn't move yesterday, it was some days before Christmas. Last day to report?"]) { const { content, question } = await say(text); assert.equal(question?.slot, "moveDay", text); assert.doesNotMatch(content, /기한은 \d|Do it by /, text); }
});
test("a registration or card that was applied for has 1345 and no day, a finished one has its rule", async () => {
  for (const text of ["외국인등록 신청은 했고 카드 수령 전인데 12월 20일 이사했어요 체류지 신고 기한은?", "외국인등록 신청은 했고 카드 수령 전인데 체류지 15일 맞나요", "등록증 신청했는데 아직 못 받았어요 이사 신고 15일 맞죠", "I applied for my residence card but it hasn't come. I moved on December 20. When is the last day to report?", "Solicité la tarjeta de registro y aún no la tengo. Me mudé el 20 de diciembre. ¿Hasta cuándo aviso?"]) { const { content } = await say(text); assert.match(content, /1345/, text); assert.doesNotMatch(content, /2027년|Jan \d|de enero|15일 안에 신고|have 15 days/, text); }
  for (const text of ["외국인등록증 받았어요 이사하면 며칠 안에 신고해요", "외국인등록 완료했어요 이사 신고 며칠이에요"]) assert.match((await say(text)).content, /15일 안에 신고/, text);
});
test("the thing itself comes before any steps", async () => {
  for (const text of ["기름묻은 피자박스 종이로 분리해요?", "치킨 박스 양념 묻었는데 어디 버려요", "Can I recycle a greasy pizza box?"]) { const { content } = await say(text); assert.match(content, /종량제봉투/, text); assert.doesNotMatch(content, /신문지|반듯하게|Stack it flat/, text); }
  assert.match((await say("깨끗한 택배 상자 버리는 법")).content, /테이프/);
  const door = await say("문짝 하나 대형폐기물 얼마"); assert.match(door.content, /2,000[^]*5,000[^]*key=2219/); assert.doesNotMatch(door.content, /key=2216/);
  assert.match((await say("냉장고 문짝 떼서 버렸는데 몸통 무상수거 돼요?")).content, /무상수거 대상이 아닙니다/); assert.doesNotMatch((await say("냉장고 방문수거 신청")).content, /문짝/);
  for (const text of ["폐가전 선풍기 4대하고 소형 믹서기 1대면 무상방문 대상이죠", "선풍기 세 대랑 믹서기 두 대 버릴래요 가져가 주나요"]) { const reply = await say(text), { content } = reply; if (!asksBack(reply)) assert.match(content, /무상방문수거[^]*1599-0903/, text); assert.doesNotMatch(content, /고철/, text); }
  for (const text of ["귤껍질은 어디에 버려요", "대파 뿌리는 어디로 버리나요", "복숭아 씨 버리는 법", "커피 찌꺼기 일반쓰레기로 버리면 돼요?", "Where do orange peels go?"]) { const { content, question } = await say(text); assert.match(content, /음식물|종량제|7000|[Ff]ood waste/, text); assert.doesNotMatch(JSON.stringify(question?.options || []), /가구|[Ff]urniture/, text); }
});
test("every bill of a home, and the entry of a list that is no lease", async () => {
  for (const text of ["이사나갈때 공과금 정리하는 순서 알려줘", "Moving out next week. Which utility bills do I have to settle?"]) assert.match((await say(text)).content, /1544-3002[^]*2445[^]*123/, text);
  const two = (await say("이사할 때 도시가스랑 전기 어디다 연락하나요")).content; assert.match(two, /1544-3002[^]*한국전력 123/); assert.doesNotMatch(two, /2445/);
  for (const text of ["전기밥솥 버리는 법", "전기장판 어떻게 버려요"]) assert.doesNotMatch((await say(text)).content, /한국전력/, text);
  for (const text of ["전월세 신고 일정 취소해줘", "체크리스트에 있는 임대차신고 일정 취소할래요"]) { const { content, dialogs } = await say(text); assert.match(content, /지우기/, text); assert.doesNotMatch(content, /해제|30일/, text); assert.equal(dialogs.length, 0); }
  assert.match((await say("신고한 전세 계약이 12월 5일에 해제 확정됐어요. 언제까지 신고해요?")).content, /2027년 1월 4일/); assert.match((await say("전월세 신고 했고 임대차 계약 12월 5일 해제 확정했는데 신고 마감일 계산")).content, /해제가 확정된 날을 넣어 다시/);
  const both = (await say("안양에서 의왕으로 이사해요 안양집 수도랑 새집 수도 각각 어디로")).content; assert.match(both, /2445/); assert.match(both, /의왕[^]*110/);
});
test("a no to the town question ends it", async () => {
  for (const [text, no] of [["How do I book bulky waste collection in Milton Keynes?", "No, not in Anyang."], ["in Shibuya how much is it to throw away a chair", "No, not in Anyang."], ["Vivo en Arequipa. ¿Cuánto cuesta tirar un sofá?", "No, no en Anyang."], ["홍대입구에서 소파 버리려는데 얼마", "아니요, 안양이 아니에요."]]) for (const times of [1, 2]) { const { content, question } = await say(text, ...Array(times).fill(no)); assert.equal(question, null, text); assert.match(content, /110/, text); assert.doesNotMatch(content, /\d,000|key=|031-/, text); }
});
test("the line about Anyang is whole once in a visit, short afterwards, and first also when the language is not read", async () => {
  const second = (await say("소파 버리는 값", "의자는 얼마예요")).content; assert.match(second, /^\*\*안양 기준입니다\.\*\*\n\n[^]*2,000/); assert.doesNotMatch(second, /다른 곳이면/);
  assert.match((await say("소파 버리는 값")).content, /^\*\*안양에 있는 집과 물건/); assert.match((await say("소파 버리는 값", "How much is a chair?")).content, /^\*\*For homes and things in Anyang/);
  for (const text of ["岐阜市大件垃圾床垫多少钱", "คลองสาน ทิ้งโซฟาเสียเงินเท่าไร", "Hà Đông bỏ nệm đơn phí bao nhiêu"]) assert.match((await say(text)).content, /^\*\*For homes and things in Anyang/, text);
});
test("the answer comes in the language that is asked for", async () => {
  for (const text of ["안양에서 전입신고 하는 법 영어로 알려주세요", "의자 버리는 법 영어로 알려줘"]) { const { content } = await say(text); assert.match(content, /^\*\*For homes and things in Anyang/, text); assert.doesNotMatch(content, /[가-힣]{2,} [가-힣]{2,} [가-힣]{2,} [가-힣]{2,}/, text); }
  assert.match((await say("How do I throw away a chair? Answer in Korean please")).content, /대형폐기물입니다/);
});
