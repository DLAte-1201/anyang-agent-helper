// The mark on a saved list whose day is in question: where it stands, when it comes and when it goes, in the three languages of the page.
import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarFile } from "../calendar.js";
import { Desk, desk } from "../desk.js";
import { doubtLines, doubtMark } from "../plain.js";
import { empty, goOn, play, setToday } from "./play.mjs";

const store = () => { const kept = new Map(); return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) }; };
const BASE = ["I am a Korean citizen.", "I rent.", "I move on Sunday, December 20, 2026.", "I signed the lease on Tuesday, December 8, 2026.", "Make my checklist."];
const marked = (one = desk) => one.current().filter((task) => task.doubt).map((task) => task.id), reload = () => new Desk({ storage: desk.storage, now: desk.now });
const begin = async () => { setToday("2026-12-26"); empty(); desk.storage = store(); await play(BASE); assert.equal(desk.current().length, 3); assert.deepEqual(marked(), []); return [...BASE]; };
const end = () => { desk.storage = null; empty(); };

test("each event marks its own last day, both mark both, and a reload keeps it", async () => {
  try {
    for (const [word, ids] of [["Sorry, I moved on the 3rd.", ["plan-report"]], ["No, the lease. I moved on the 3rd.", ["plan-report", "plan-lease-report"]]]) {
      const chat = await begin(); chat.push(word); await goOn(chat);
      for (const id of ids) { assert.ok(marked().includes(id), `${word} ${id}`); assert.ok(marked(reload()).includes(id), `${word} ${id} reload`); }
      assert.equal(reload().current().length, 3);
    }
  } finally { end(); }
});

test("the top line, the word beside the day, the list read in the chat and the calendar file all say it", async () => {
  try {
    const chat = await begin(); assert.deepEqual(doubtLines(desk.getPlan(), "en"), []); assert.doesNotMatch(calendarFile(desk.current(), "citizen", "en"), /In question/);
    chat.push("No, that is wrong. I moved on the 3rd."); await goOn(chat);
    for (const [lang, day] of [["en", /Dec 20, 2026/], ["ko", /2026년 12월 20일/], ["es", /20 de diciembre de 2026/]]) { assert.match(doubtLines(desk.getPlan(), lang)[0], day); assert.ok(doubtMark(lang)); assert.ok(calendarFile(desk.current(), "citizen", lang).replace(/\r\n /g, "").includes(doubtMark(lang)), lang); }
    chat.push("What is on my checklist?"); assert.ok((await goOn(chat)).content.includes(doubtMark("en")));
  } finally { end(); }
});

test("a new list or the old day confirmed takes the mark away, a no in the dialog or another day does not", async () => {
  try {
    let chat = await begin(); chat.push("Sorry, I moved on the 3rd."); await goOn(chat); chat.push("I move on Sunday, December 20, 2026."); await goOn(chat); assert.ok(!marked().includes("plan-report")); assert.ok(!marked(reload()).includes("plan-report"));
    chat = await begin(); chat.push("Sorry, I moved on the 3rd.", "I move on Thursday, December 3, 2026."); await play(chat.slice(0, -2)); await goOn(chat.slice(0, -1)); await goOn(chat, { answer: false }); assert.ok(marked().includes("plan-report"), "declined");
    // The form on the page: the same day again confirms it, too.
    const { move } = desk; desk.planMove({ moveDate: move.date.date, status: move.status, renting: move.renting, signed: move.signed }); assert.deepEqual(marked(), []); assert.deepEqual(marked(reload()), []);
    // What was said before the list was made does not bring the mark back.
    chat.push("How do I throw away a sofa?"); await goOn(chat); assert.deepEqual(marked(), []);
  } finally { end(); }
});

test("after a reload the old day confirmed, or a new list, still takes the mark away", async () => {
  try {
    for (const how of ["chat", "form"]) {
      const chat = await begin(); chat.push("No, the lease. I moved on the 3rd."); await goOn(chat); assert.deepEqual(marked(), ["plan-report", "plan-lease-report"]);
      const again = reload(); desk.tasks = again.tasks; desk.move = again.move; assert.deepEqual(marked(), ["plan-report", "plan-lease-report"]);
      if (how === "chat") { await play(["I move on Sunday, December 20, 2026."]); assert.deepEqual(marked(), ["plan-lease-report"]); await goOn(["I move on Sunday, December 20, 2026.", "I signed the lease on Tuesday, December 8, 2026."]); }
      else desk.planMove({ moveDate: "2026-12-03", status: "citizen", renting: true, signed: "2026-12-08" });
      assert.deepEqual(marked(), [], how); assert.deepEqual(marked(reload()), [], how);
    }
  } finally { end(); }
});

test("the mark comes from the same decision that drops the days, in the same chat and in a new one", async () => {
  try {
    for (const word of ["I got the dates backwards.", "I got the dates backwards. Make my checklist.", "I never moved.", "I moved on the 20th."]) {
      let chat = await begin(); chat.push(word); await goOn(chat, { answer: false }); assert.ok(marked().includes("plan-report"), word); assert.ok(marked(reload()).includes("plan-report"), word);
      chat.push("I moved on the 20th."); await goOn(chat, { answer: false }); assert.ok(marked().includes("plan-report"), `${word} and a day without a month`);
      await begin(); await play([word], { answer: false }); assert.ok(marked().includes("plan-report"), `${word} in a new chat`);
    }
  } finally { end(); }
});

test("another errand or a word of thanks puts no mark on the list", async () => {
  try {
    for (const word of ["How do I throw away a sofa, not a chair?", "No thanks", "No, thank you!", "아니요 괜찮아요", "No, gracias", "How much is a desk?", "How do I get from Anyang to Beomgye?", "When must I report the lease?", "고마워요"]) { const chat = await begin(); chat.push(word); await goOn(chat); assert.deepEqual(marked(), [], word); }
    // The same in a new chat, with the list still there.
    for (const word of ["How do I throw away a sofa, not a chair?", "When must I report my move?", "I am not Korean. When must I report my move?", "Hello"]) { await begin(); await play([word]); assert.deepEqual(marked(), [], word); }
  } finally { end(); }
});
