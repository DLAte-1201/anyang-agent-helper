// The finds of the sixteenth outside check: a lease signed long ago kept the whole list away, "I switched phones" exchanged the two days, and
// the weather marked a saved list. And the 40 chats of that check, followed to their list by answering each question with the meant days.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Desk, desk } from "../desk.js";
import { taskText } from "../plain.js";
import { SAY } from "../visitor.js";
import { empty, goOn, play, setToday } from "./play.mjs";

const PLAN = { en: "Make my checklist.", ko: "체크리스트를 만들어 주세요." }, ago = (days) => new Date(Date.parse("2026-12-26") - days * 86_400_000).toISOString().slice(0, 10);
const store = () => { const kept = new Map(); return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) }; };
const reload = () => new Desk({ storage: desk.storage, now: desk.now }), due = (one = desk) => one.current().map((task) => task.due?.date);
/** Answers what the page asks, by its button where the meant day stands on one, until there is a list. */
async function follow(turns, { move, sign, lang, who = 0 }) {
  const chat = [...turns]; let reply = await play(chat);
  for (let k = 0; k < 9 && !desk.move; k++) {
    const { slot, options = [] } = reply.question || {}, pair = sign && SAY.both(move, sign, lang);
    chat.push(!slot ? PLAN[lang] : pair && options.includes(pair) ? pair : slot === "moveDay" ? SAY.moveDay(move, lang) : slot === "signed" && sign ? SAY.signed(sign, lang) : slot === "status" ? SAY.status[lang][who] : slot === "home" ? SAY.home[lang][0] : slot === "whichDay" ? options.find((one) => [SAY.moveDay(move, lang), sign && SAY.signed(sign, lang)].includes(one)) : slot === "town" ? SAY.town[lang][0] : PLAN[lang]);
    reply = await goOn(chat);
  }
  return chat;
}

test("a lease signed more than a year ago leaves the list of the move alone and says why it has no last day", async () => {
  setToday("2026-12-26");
  try {
    for (const days of [364, 365, 366, 371]) for (const lang of ["en", "ko"]) {
      const sign = ago(days), start = lang === "en" ? [`I signed the lease on ${sign} and moved on December 3.`, "I am a Korean citizen.", "No, I moved on the 20th.", "I rent.", PLAN.en] : [`${sign}에 계약했어요`, "12월 3일에 이사했어요", "저는 한국인이에요", "아니 20일에 이사했어요", "월세예요", PLAN.ko];
      empty(); desk.storage = store(); await follow(start, { move: "2026-12-20", sign, lang }); const far = days > 365, lease = desk.current()[1];
      assert.equal(due()[0], "2027-01-04", `${days} ${lang}`); assert.equal(desk.move.signed, sign); assert.equal(!!lease.due, !far, `${days} ${lang}`); assert.deepEqual(reload().current(), desk.current());
      for (const [one, why] of [["ko", /1년 넘게/], ["es", /más de un año/]]) assert.equal(why.test(taskText(lease, "citizen", one).due), far); assert.equal(/more than a year/.test(lease.when || ""), far);
    }
    // No year is told: the day can be the one a year ago, so it is asked for, and the list comes with either answer.
    for (const sign of ["2025-12-27", "2026-12-20"]) { empty(); await follow(["I signed the lease on December 27.", "I moved on December 20.", "I am a Korean citizen.", "I rent.", PLAN.en], { move: "2026-12-20", sign, lang: "en" }); assert.deepEqual([desk.move?.date.date, desk.move?.signed], ["2026-12-20", sign]); }
    // The form on the page.
    assert.equal(desk.previewMove({ moveDate: "2026-12-20", status: "citizen", renting: true, signed: ago(366) }).ok, true);
  } finally { desk.storage = null; empty(); }
});

test("only the days can be exchanged: another object is an ordinary remark", async () => {
  setToday("2026-12-26"); const days = { en: ["I signed the lease on December 3.", "I moved on December 20."], ko: ["12월 3일에 계약했어요", "12월 20일에 이사했어요"] };
  const options = async (lang, word) => { empty(); return (await play([SAY.status[lang][0], SAY.home[lang][0], ...days[lang], word, PLAN[lang]])).question?.options; };
  for (const [lang, words] of [["en", ["I switched phones.", "I swapped my SIM card.", "I changed jobs.", "We switched the sofa for a chair", "My number changed", "I switched banks yesterday morning", "the car was in reverse", "I exchanged some money"]], ["ko", ["휴대폰을 바꿨어요", "전화번호가 바뀌었어요", "직장이 바뀌었어요", "문이 반대로 열려요", "옷을 거꾸로 입었어요"]]]) for (const word of words) assert.ok(!(await options(lang, word))?.includes(SAY.both("2026-12-03", "2026-12-20", lang)), word);
  for (const [lang, word] of [["en", "I switched phones."], ["en", "I changed jobs."], ["ko", "휴대폰을 바꿨어요"]]) assert.deepEqual(await options(lang, word), [SAY.both("2026-12-20", "2026-12-03", lang)], word);
  for (const [lang, words] of [["en", ["I got the dates backwards.", "Sorry, swap those two days.", "Oops, I mixed up the dates.", "I switched the signing and the moving day", "they are reversed", "I put the dates in reverse order.", "I swapped the dates by accident."]], ["ko", ["두 날짜를 거꾸로 말했어요", "아 날짜를 반대로 말했네요", "죄송해요 두 날짜가 서로 바뀌었어요", "날짜 두 개를 바꿔 썼어요", "계약일과 이사일이 바뀌었어요"]]]) for (const word of words) assert.deepEqual(await options(lang, word), [SAY.both("2026-12-03", "2026-12-20", lang)], word);
});

test("in a new chat only a word on the days or the two events marks a saved list", async () => {
  setToday("2026-12-26"); const BASE = ["I am a Korean citizen.", "I rent.", "I move on Sunday, December 20, 2026.", "I signed the lease on Tuesday, December 8, 2026.", PLAN.en];
  const marks = async (word) => { empty(); desk.storage = store(); await play(BASE); const again = reload(); desk.tasks = again.tasks; desk.move = again.move; await play([word], { answer: false }); return reload().current().filter((task) => task.doubt).map((task) => task.id); };
  try {
    for (const word of [...JSON.parse(readFileSync(new URL("strict16-else.json", import.meta.url), "utf8")), "My cat is not well.", "That's not what I asked", "I was born on December 3", "the bus is wrong", "sofa, no, a chair"]) assert.deepEqual(await marks(word), [], word);
    for (const word of ["I got the dates backwards.", "I never moved.", "I never signed the lease.", "I got both dates wrong.", "이사일이 틀렸어요", "계약일이 틀렸어요", "I moved last Thursday or so", "Sorry, it was the 3rd", "How much is a desk? The dates are wrong."]) assert.notDeepEqual(await marks(word), [], word);
  } finally { desk.storage = null; empty(); }
});

test("a lease day that a word on the move alone took away is offered back when the list is made, once", async () => {
  setToday("2026-12-26"); empty(); const chat = ["I signed the lease on December 3 and moved on December 20.", "I am a Korean citizen.", "No, I moved on December 15.", "I rent.", PLAN.en];
  const { question } = await play(chat); assert.deepEqual([question?.slot, question?.options], ["signed", [SAY.signed("2026-12-03", "en")]]);
  await goOn([...chat, SAY.signed("2026-12-03", "en")]); assert.deepEqual([desk.move?.date.date, desk.move?.signed], ["2026-12-15", "2026-12-03"]);
  empty(); await play(chat); await goOn([...chat, PLAN.en]); assert.deepEqual([desk.move?.date.date, desk.move?.signed], ["2026-12-15", undefined], "passed over, the list still comes");
});

test("each of the reader's 40 chats ends in a list with the meant days", async () => {
  const chats = JSON.parse(readFileSync(new URL("strict16-chats.json", import.meta.url), "utf8")), bad = []; assert.equal(chats.length, 40); setToday("2026-12-26"); let whole = 0;
  for (const { id, turns, move, sign } of chats) {
    const lang = id.slice(0, 2), day = { move, sign, lang }; empty(); await follow(turns[1] === "@answer" ? turns.slice(0, 1) : turns, day);
    if (!desk.move) bad.push(`${id} no list`); else if (desk.move.date.date !== move || (desk.move.signed && desk.move.signed !== sign)) bad.push(`${id} ${desk.move.date.date} ${desk.move.signed}`); else if (!sign || desk.move.signed) whole++;
  }
  empty(); if (process.env.COUNT) console.log(JSON.stringify({ strict16: 40, whole, bad: bad.length })); assert.deepEqual(bad, []);
});
