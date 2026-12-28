import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { empty, goOn, play, setToday } from "./play.mjs";

const after = async (first, then, more = {}) => { setToday("2026-12-28"); empty(); return play([first, then], { thing: "mattress", desks: ["waste_desk"], ...more }); };
const ASKS = {
  "How do I throw away an old mattress?": ["Delete my checklist.", "Clear my list", "What is on my checklist?", "Show me my list", "Keep my checklist.", "Add call the bank to my checklist."],
  "매트리스 어떻게 버려요?": ["체크리스트 지워 줘", "목록 다 지워", "목록 보여 줘", "체크리스트에 은행 전화 추가해 줘"],
  "¿Cómo tiro un colchón viejo?": ["Borra mi lista.", "Muestra mi lista"],
};
test("a word about the list does not bring back the thing asked before", async () => {
  for (const [first, list] of Object.entries(ASKS)) for (const then of list) {
    const { content, question } = await after(first, then);
    assert.notEqual(question?.slot, "thing", then); assert.doesNotMatch(content, /Which of these|어느 것을|A cuál|Bulky waste|대형폐기물|voluminoso/, then);
  }
});
test("a no to deleting the list says only that nothing changed", async () => {
  const film = "I am a registered foreign resident. I rent. I signed the lease on December 22, 2026, and I move in on January 29, 2027. Make my checklist, and how do I get rid of an old mattress?";
  setToday("2026-12-28"); empty(); await play([film], { thing: "mattress" });
  const kept = desk.tasks.length; assert.ok(kept > 0);
  const { content, question } = await goOn([film, "Delete my checklist."], { thing: "mattress", answer: false });
  assert.equal(desk.tasks.length, kept); assert.equal(question, null); assert.match(content, /Nothing was changed/); assert.doesNotMatch(content, /Which of these|mattress/i); empty();
});
test("the price of the thing asked before still comes", async () => {
  for (const then of ["How much?", "Single"]) assert.match((await after("How do I throw away an old mattress?", then)).content, /Bulky waste/, then);
});
test("a question about the price list still offers the thing asked before", async () => {
  const { content, question } = await after("How do I throw away an old mattress?", "Where is the price list?");
  assert.ok(question?.slot === "thing" && /mattress/i.test(JSON.stringify(question)) || /Bulky waste/.test(content));
});
