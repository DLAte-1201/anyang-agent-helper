// The thirteenth outside check: a typed day of the lease fell into the field of the move. All orders are played in twodays-1 to -4.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SAY } from "../visitor.js";
import { grade } from "./grade.mjs";
import { empty, goOn, play, setToday } from "./play.mjs";

const say = async (...messages) => { setToday("2026-12-26"); empty(); return play(messages); };
test("a day named as signing never fills the move, in the chats of the reader", async () => {
  const c3 = ["외국인 이사 신고", "등록외국인입니다", "12월 20일", "20일은 계약일이고 3일에 입주했어요", "임대차 2026년 12월 20일"], late = await say(...c3);
  assert.doesNotMatch(late.content, /2027년 1월 4일/); assert.match(late.content, /계약일\(2026년 12월 20일\(일\)\) 기준으로 신고 기한은 2027년 1월 19일/);
  const chat = [...c3, "저는 등록외국인이에요.", "세를 들어 살아요.", "체크리스트 만들어줘"]; let end = await say(...chat); assert.equal(end.question?.slot, "moveDay"); assert.equal(end.tasks.length, 0);
  chat.push(SAY.moveDay("2026-12-03", "ko")); end = await goOn(chat); assert.deepEqual(end.tasks.filter((one) => one.due).map((one) => [one.id, one.due.date]), [["plan-report", "2026-12-18"], ["plan-lease-report", "2027-01-19"]]);
  for (const first of ["Signed the lease on Dec 5 and moved Dec 20 in Anyang. When is the lease report due?", "Signed the lease on Dec 5 and moved Dec 20 in Anyang. Rent 850000 won. When is the lease report due?"]) { const { content } = await say(first, "I am a Korean citizen.", "Lease date: 2026-12-05"); assert.match(content, /Do it by Mon, Jan 4, 2027, counted from the day you signed, Sat, Dec 5, 2026/, first); assert.doesNotMatch(content, /Dec 21, 2026/, first); }
  for (const [day, last] of [["2026-12-02", "2027년 1월 4일"], ["2026-11-02", "2026년 12월 2일"]]) { const { content } = await say("12월 2일 계약 임대차 신고 마감", "전입신고는요", "이사는 20일", "계약은 지난달이었어요 임대차 마감은요", "저는 대한민국 국민이에요.", `임대차 ${day}`); assert.doesNotMatch(content, /12월 16일|11월 16일/, day); if (/기한은 20/.test(content)) assert.ok(content.includes(`기한은 ${last}`), `${day} ${content}`); }
});
test("a bare day while both are open is asked back with its two meanings", async () => {
  for (const [ask, lang, words, day] of [["전입신고랑 임대차신고 언제까지 해요", "ko", /이사하는 날인가요, 계약서에 서명한 날인가요\?/, "12월 20일"], ["When must I report the lease and the move?", "en", /the day you move in, or the day you signed the lease\?/, "December 20"], ["¿Hasta cuándo declaro la mudanza y el contrato de alquiler?", "es", /te mudas o el día en que firmaste/, "el 20 de diciembre"]]) {
    const chat = [ask, day], { content, question } = await say(...chat); assert.match(content, words); assert.deepEqual(question.options, [SAY.moveDay("2026-12-20", lang), SAY.signed("2026-12-20", lang)]);
    assert.doesNotMatch(content, /기한은 20|Do it by|a más tardar el \p{L}+, \d/u); const after = await goOn([...chat, question.options[1]]); assert.match(after.content, /2027년 1월 19일|Jan 19, 2027|19 de enero de 2027/); assert.notEqual(after.question?.slot, "signed");
  }
  // Only one of the two is spoken of: the answer belongs to the question.
  assert.match((await say("한국인 전입신고 언제까지예요", "12월 20일")).content, /기한은 2027년 1월 4일/);
});
test("a word that moves a day counts for both, and a date without a tense stays in its year", async () => {
  for (const chat of [["외국인등록증 있어요 12월 21일 이사했어요 신고 언제까지", "계약서 보니까 그보다 일주일 빨랐어요"], ["한국인 12월 20일에 이사했어요 전입신고 언제까지", "계약 이틀 뒤가 맞아요"], ["I am Korean. I moved on December 20. When must I report?", "Actually two days after I signed."]]) { const { content, question } = await say(...chat); assert.doesNotMatch(content, /기한은 20|Do it by/, chat.join()); assert.equal(question.slot, "moveDay"); }
  const { content } = await say("When must I report my move?", "Moving date: December 3", "I am a Korean citizen."); assert.match(content, /Dec 17, 2026/); assert.doesNotMatch(content, /2027/);
  assert.match((await say("한국인 이번 달 12일 이사했어요 신고 마감은")).content, /2026년 12월 28일/);
});
test("the housing buttons answer their question in every language", async () => {
  for (const [wish, lang] of [["한국인 1월 9일에 이사해요 체크리스트 만들어 주세요", "ko"], ["I am Korean. I move on January 9. Make my checklist.", "en"], ["Soy coreana. Me mudo el 9 de enero. Haz mi lista.", "es"]]) for (const [i, home] of SAY.home[lang].entries()) {
    let chat = [wish], reply = await say(...chat); for (let k = 0; k < 3 && ["moveDay", "status"].includes(reply.question?.slot); k++) { chat.push(reply.question.slot === "status" ? SAY.status[lang][0] : SAY.moveDay("2027-01-09", lang)); reply = await goOn(chat); }
    assert.equal(reply.question?.slot, "home", wish); const { question, tasks } = await goOn([...chat, home]); assert.notEqual(question?.slot, "home", home); assert.equal(tasks.some((one) => one.id === "plan-lease-report"), i === 0, home); assert.equal(tasks[0].due.date, "2027-01-25");
  }
});
test("30 fresh messages with both days: none wrong", async () => {
  const all = { right: 0, asked: 0, referred: 0, wrong: 0 }, bad = [];
  for (const line of readFileSync(new URL("fresh15-messages.txt", import.meta.url), "utf8").trim().split(/\r?\n/)) { const [, want, text] = line.split("\t"), turns = text.split(" || "), [mark, why] = grade(want, await say(...turns), turns.length > 1); all[mark]++; if (mark === "wrong") bad.push(`${text} | ${why}`); }
  // Eight of the thirty tell the signing day without its year: since the seventeenth check that year is asked for.
  if (process.env.COUNT) console.log(JSON.stringify(all)); assert.deepEqual(bad, []); assert.ok(all.right >= 19, JSON.stringify(all));
});
