import assert from "node:assert/strict";
import { test } from "node:test";
import { CUT_OFF, listStarts, rescue, rescueEmptyReplies } from "../answers.js";

const tool = (value) => ({ role: "tool", content: JSON.stringify(value) });
const front = ["waste_desk", "moving_desk"];

test("a specialist that wrote nothing hands on the facts its tools returned", () => {
  const text = rescue([{ role: "user", content: "sofa" }, tool({ status: "succeeded", result: { ok: true, matches: [{ en: "Furniture" }] } })], ["website_find_disposal"]);
  assert.match(text, /Furniture/);
  assert.equal(rescue([{ role: "user", content: "sofa" }], ["website_find_disposal"]), "");
});
test("a front desk that wrote nothing repeats the specialist, never raw data", () => {
  assert.equal(rescue([tool({ cruse: 1, text: "Stick a label on it." })], front), "Stick a label on it.");
  assert.equal(rescue([tool({ cruse: 1, text: '[{"status":"succeeded"}]' })], front), CUT_OFF);
  assert.equal(rescue([tool({ status: "succeeded", result: {} })], front), CUT_OFF);
  assert.equal(rescue([{ role: "user", content: "hi" }], front), CUT_OFF);
});
test("only an empty reply is replaced", async () => {
  let reply = { content: "Fine.", toolCalls: [] };
  const llm = { chat: async () => reply };
  rescueEmptyReplies(llm);
  const call = { messages: [tool({ cruse: 1, text: "Said." })], tools: front.map((name) => ({ function: { name } })) };
  assert.equal((await llm.chat(call)).content, "Fine.");
  reply = { content: "", toolCalls: [{}] };
  assert.equal((await llm.chat(call)).content, "");
  reply = { content: " ", toolCalls: [] };
  assert.equal((await llm.chat(call)).content, "Said.");
});
test("a reply cut off half way hands on the facts, or says that it stopped", async () => {
  const llm = { chat: async () => ({ content: "**How to**", toolCalls: [], finishReason: "length" }) };
  rescueEmptyReplies(llm);
  const desk = { messages: [tool({ status: "succeeded", result: { matches: ["Furniture"] } })], tools: [{ function: { name: "website_find_disposal" } }] };
  assert.match((await llm.chat(desk)).content, /Furniture/);
  const shown = await llm.chat({ messages: [tool({ cruse: 1, text: "Said." })], tools: front.map((name) => ({ function: { name } })) });
  assert.equal(shown.content, `**How to**\n\n${CUT_OFF}`);
});
test("a numbered list goes on counting past the details under a step", () => {
  const starts = (...tags) => listStarts(tags.map((tag) => (typeof tag === "string" ? { tag, items: 1 } : { tag: "OL", items: tag })));
  assert.deepEqual(starts("P", 1, "UL", 1, "UL"), [null, 1, null, 2, null]);
  assert.deepEqual(starts(1, "P", 1, "P"), [1, null, 2, null]);
  assert.deepEqual(starts(2, "UL", "P", 3), [1, null, null, 1]);
  assert.deepEqual(starts(4, "H3", 2), [1, null, 1]);
});
