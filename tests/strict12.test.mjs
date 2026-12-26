// The twelfth outside check. Its six messages with only wrong days on the buttons, and five wrong answers of the older sets.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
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
  for (const line of readFileSync(new URL("fresh13-messages.txt", import.meta.url), "utf8").trim().split(/\r?\n/)) { const [, want, text] = line.split("\t"), turns = text.split(" || "), reply = await say(...turns), [mark, why] = grade(want, reply, turns.length > 1); assert.notEqual(mark, "wrong", `${text} ${why}`); if (["moveDay", "signed"].includes(reply.question?.slot)) assert.deepEqual(reply.question.options, [], text); }
});
test("a part that was not taken out, a fault, the glass of a table, the chair of a desk", async () => {
  for (const text of ["냉장고 부품 안 뺐는데 무료로 수거 오나요", "세탁기 분해 안 했어요 무료 수거 되나요", "망가진 냉장고 버리려면 어떻게 해요"]) { const { content } = await say(text); assert.match(content, /1599-0903/, text); assert.doesNotMatch(content, /무상수거 대상이 아닙니다/, text); }
  for (const text of ["냉장고 부품 뺐는데 무료로 수거 오나요", "냉장고 부품 몇 개는 안 뺐고 모터는 뺐는데 무료 수거 돼요", "부서진 전기밥솥 버리는 가격"]) assert.match((await say(text)).content, /무상수거 대상이 아닙니다/, text);
  assert.match((await say("깨진 유리 식탁 상판 버리는 비용 얼마예요")).content, /식탁유리·깨진 유리: 3,000원/);
  const cooker = (await say("망가진 전기밥솥 유료 배출 가격")).content; assert.match(cooker, /전기밥솥: 모든 규격 2,000원/); assert.match(cooker, /훼손된 제품은 무상으로 배출할 수 없습니다/);
  for (const text of ["책상의자 하나 버리면 얼마죠", "식탁 의자 한 개 버리는데 얼마예요"]) { const { content, question } = await say(text); assert.equal(question, null, text); assert.match(content, /의자: 2,000원/, text); assert.doesNotMatch(content, /[45],000원/, text); }
  const two = await say("책상 의자 버리면 얼마죠"); assert.equal(two.question.options.length, 2);
  const power = (await say("한전 자동납부 해지랑 이사예약취소 차이")).content; assert.match(power, /한국전력 123/); assert.doesNotMatch(power, /정산합니다|지우기|031-8045-7000에 물어보세요\.$/);
});
