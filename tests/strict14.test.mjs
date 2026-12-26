// The fault the outside reader found on 26 December: "No, the lease. I moved on the 3rd." left the disputed day standing, up to the saved
// list. Both directions, in the reader's own words, up to a reload. And the small cases of the same report.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Desk, desk } from "../desk.js";
import { empty, goOn, play, setToday } from "./play.mjs";

const store = () => { const kept = new Map(); return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) }; };
const saved = () => new Desk({ storage: desk.storage, now: desk.now }).tasks.find((task) => task.id === "plan-report")?.due?.date;
const BEGIN = ["When must I report my move?", "I am a Korean citizen."];
/** `wrong`: the last day of the disputed day. `press`: the day the visitor gives when asked. `right`: its last day. */
for (const [name, given, word, wrong, press, right] of [
  ["a late last day", "December 20", "No, the lease. I moved on the 3rd.", "2027-01-04", "I move on Thursday, December 3, 2026.", "2026-12-17"],
  ["an early last day", "December 3", "No, the lease. I moved on the 20th.", "2026-12-17", "I move on Sunday, December 20, 2026.", "2027-01-04"],
]) test(`${name}: the disputed day is gone, the new one is asked and then saved`, async () => {
  setToday("2026-12-26"); empty(); desk.storage = store();
  try {
    const chat = [...BEGIN, given, word], [y, m, d] = wrong.split("-").map(Number), shown = new RegExp(`${["Jan", "Dec"][m === 1 ? 0 : 1]}\\w* ${d}, ${y}`);
    let reply = await play(chat); assert.equal(reply.question.slot, "moveDay"); assert.deepEqual(reply.question.options, []); assert.doesNotMatch(reply.content, shown);
    for (const more of ["I rent.", "Make my checklist."]) { chat.push(more); reply = await goOn(chat); assert.doesNotMatch(reply.content + JSON.stringify(reply.dialogs), shown, more); assert.equal(saved(), undefined, more); }
    chat.push(press); reply = await goOn(chat);
    for (let k = 0; k < 3 && !saved(); k++) { chat.push(reply.question?.slot === "signed" ? "I signed the lease on December 1, 2026." : "Make my checklist."); reply = await goOn(chat); }
    assert.equal(saved(), right);
  } finally { desk.storage = null; empty(); }
});

test("a list saved before the day was disputed says from which day it still counts", async () => {
  setToday("2026-12-26"); empty(); desk.storage = store();
  try {
    const chat = [...BEGIN, "December 20", "I own the home.", "Make my checklist."]; await play(chat); assert.equal(saved(), "2027-01-04");
    chat.push("No, that is wrong. I moved on the 3rd."); let reply = await goOn(chat);
    assert.match(reply.content, /Your checklist still counts from Sunday, December 20, 2026/); assert.equal(reply.question.slot, "moveDay");
    for (const more of ["I move on Thursday, December 3, 2026.", "Make my checklist."]) { chat.push(more); reply = await goOn(chat); }
    assert.equal(saved(), "2026-12-17"); assert.doesNotMatch(reply.content, /still counts/);
  } finally { desk.storage = null; empty(); }
});

test("asking after the other report leaves a day alone, naming the event does not", async () => {
  setToday("2026-12-26"); const lease = async (word) => { empty(); return (await play(["2026년 12월 2일 계약 임대차 신고 마감", word, "임대차신고는요"])).content; };
  for (const word of ["전입신고는요", "그럼 전입신고는요?"]) assert.match(await lease(word), /2027년 1월 4일/, word);
  for (const word of ["전입신고한 날이에요", "그건 이사예요", "이사한 날이요", "그 날짜 틀렸어요"]) assert.doesNotMatch(await lease(word), /2027년 1월 4일/, word);
});

test("a report by somebody else, by a minor, and the first registration are no ordinary move", async () => {
  setToday("2026-12-26"); const say = async (text) => { empty(); return (await play([text])).content; };
  for (const text of ["Can my landlord report my move for me?", "Can someone file my move-in report online for me?"]) assert.match(await say(text), /At gov\.kr nobody can report for you/, text);
  for (const text of ["Can my 16-year-old file a move-in report alone online?", "16살 혼자 온라인 전입신고 돼요?"]) assert.match(await say(text), /no confirmed rule on whether a minor|미성년자의 온라인 전입신고/, text);
  for (const text of ["외국인등록은 입국 후 언제까지 하나요", "When is the first alien registration due after arrival?"]) { const content = await say(text); assert.match(content, /1345/, text); assert.doesNotMatch(content, /15 days|15일/, text); }
  assert.match(await say("I am a registered foreigner. When must I report my move?"), /15 days/);
  assert.match(await say("Can you report my move for me?"), /14 days/);
});
