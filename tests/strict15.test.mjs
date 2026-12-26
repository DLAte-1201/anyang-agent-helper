// The 215 chats of the fifteenth outside check, as they were written there, with the days that are meant. `null`: no day is left to count from.
// Behind each the status, the home and the wish for the list are said, and no day. What is saved then is the day that is meant, or nothing.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SAY } from "../visitor.js";
import { desk } from "../desk.js";
import { empty, goOn, play, setToday } from "./play.mjs";

test("no wrong day is saved in the reader's 215 chats", async () => {
  const chats = JSON.parse(readFileSync(new URL("strict15-chats.json", import.meta.url), "utf8")), bad = [], count = { right: 0, asked: 0 }; assert.equal(chats.length, 215); setToday("2026-12-26");
  for (const { id, turns, move, sign, who } of chats) {
    const lang = /[가-힣]/.test(turns[0]) ? "ko" : "en", yesterday = (turn) => (turn === "@yesterday" ? SAY.moveDay(move, lang) : turn);
    empty(); await play([...turns.map(yesterday), SAY.status[lang][who], SAY.home[lang][sign ? 0 : 1], lang === "ko" ? "체크리스트를 만들어 주세요." : "Make my checklist."]);
    if (!desk.move) { count.asked++; continue; }
    if (desk.move.date.date !== move || (desk.move.signed && desk.move.signed !== sign)) bad.push(`${id} ${turns.join(" >> ")}: ${desk.move.date.date} ${desk.move.signed || ""}, meant ${move} ${sign}`); else count.right++;
  }
  empty(); if (process.env.COUNT) console.log(JSON.stringify({ strict15: chats.length, ...count, wrong: bad.length })); if (process.env.GAPS) console.log(bad.map((one) => `BAD ${one}`).join("\n"));
  assert.deepEqual(bad.slice(0, 5), []);
});

test("days said to be exchanged are asked for as the exchanged pair, and one press saves them", async () => {
  setToday("2026-12-26");
  for (const word of ["I got the dates backwards. Make my checklist.", "Make my checklist, I swapped the dates", "the dates are the other way round"]) {
    const chat = ["I signed the lease on December 3 and moved on December 20.", "I am a Korean citizen.", word], pair = SAY.both("2026-12-03", "2026-12-20", "en"); empty();
    const { question } = await play(chat); assert.deepEqual([question?.slot, question?.options], ["moveDay", [pair]], word); assert.equal(desk.move, null);
    chat.push(pair); await goOn(chat); chat.push("I rent.", "Make my checklist."); await goOn(chat.slice(0, -1)); await goOn(chat);
    assert.deepEqual(desk.current().map((task) => task.due?.date), ["2026-12-17", "2027-01-19", undefined], word);
  }
  empty(); const ko = await play(["12월 3일에 계약했어요", "12월 20일에 이사했어요", "저는 한국인이에요", "날짜를 반대로 말했어요. 체크리스트를 만들어 주세요."]); assert.deepEqual(ko.question?.options, [SAY.both("2026-12-03", "2026-12-20", "ko")]);
});

test("a remark the page does not know costs one press, a word about the day offers no old day", async () => {
  setToday("2026-12-26"); const base = ["I signed the lease on December 3 and moved on December 20.", "I am a Korean citizen.", "I rent."];
  for (const remark of ["My cat is very fluffy", "The weather is lovely over here", "We had pizza with the neighbours"]) {
    empty(); const chat = [...base, remark, "Make my checklist."], { question, content } = await play(chat), pair = SAY.both("2026-12-20", "2026-12-03", "en"); assert.deepEqual(question?.options, [pair], remark); assert.match(content, /still the day you move in/);
    chat.push(pair); await goOn(chat); assert.equal(desk.move?.date.date, "2026-12-20", remark); assert.equal(desk.move.signed, "2026-12-03", remark);
  }
  for (const word of ["Sorry, I moved on the 3rd.", "I never moved.", "that day is wrong", "It was the lease day"]) { empty(); const { question } = await play([...base, word, "Make my checklist."]); assert.equal(question?.slot, "moveDay", word); assert.deepEqual(question.options, [], word); }
});
