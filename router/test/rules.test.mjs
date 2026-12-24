import assert from "node:assert/strict";
import { test } from "node:test";
import { DayBook, LIMITS, cleanRequest, neurons, usageFrom, usedUpStream, usedUpText, worstCase } from "../src/rules.js";

const T = Date.parse("2026-12-22T01:00:00Z");
const ask = { messages: [{ role: "user", content: "hi" }] };

test("the caller cannot choose the model, the length or other settings", () => {
  const { model, request } = cleanRequest({ ...ask, model: "expensive", max_tokens: 99999, n: 50 }, "ours");
  assert.equal(model, "ours");
  assert.equal(request.max_tokens, LIMITS.maxTokens);
  assert.equal(request.n, undefined);
  assert.equal(request.tools, undefined);
});
test("a tool call without text gets empty text", () => {
  const { request } = cleanRequest({ messages: [{ role: "assistant", content: null, tool_calls: [] }] }, "ours");
  assert.deepEqual(request.messages, [{ role: "assistant", content: "", tool_calls: [] }]);
});
test("an agent must use a tool before its first answer, and may write after it", () => {
  const tools = [{ type: "function", function: { name: "look" } }];
  assert.equal(cleanRequest({ ...ask, tools }, "ours").request.tool_choice, "required");
  assert.equal(cleanRequest({ messages: [...ask.messages, { role: "tool", content: "{}" }], tools }, "ours").request.tool_choice, "auto");
});
test("bad requests are refused", () => {
  for (const body of [null, {}, { messages: [] }, { messages: "hi" }, { messages: Array(61).fill({}) }, { ...ask, tools: Array(17).fill({}) }]) {
    assert.ok(cleanRequest(body, "ours").error);
  }
});
test("the day never spends more than its limit", () => {
  const book = new DayBook(100);
  let taken = 0;
  for (let i = 0; i < 50; i += 1) if (!book.reserve(`v${i}`, 7, T)) { taken += 7; book.settle(`v${i}`, 7, 7, "2026-12-22"); }
  assert.equal(taken, 98);
  assert.match(book.reserve("late", 7, T), /^day$/);
  assert.equal(book.reserve("late", 7, T + 86_400_000), null);
});
test("one visitor gets half a day at most, and 120 calls in ten minutes", () => {
  const book = new DayBook(100);
  while (!book.reserve("a", 10, T)) book.settle("a", 10, 10, "2026-12-22");
  assert.equal(book.book.spent, 50);
  assert.equal(book.reserve("b", 10, T), null);
  const busy = new DayBook(1e6);
  for (let i = 0; i < 120; i += 1) assert.equal(busy.reserve("a", 1, T), null);
  assert.match(busy.reserve("a", 1, T), /^busy$/);
  assert.equal(busy.reserve("a", 1, T + 600_000), null);
});
test("a finished call gives back what it did not use, but not into the next day", () => {
  const book = new DayBook(1000);
  book.reserve("a", 100, T);
  book.settle("a", 100, 4, "2026-12-22");
  assert.equal(book.book.spent, 4);
  assert.equal(book.book.visitors.a.spent, 4);
  book.reserve("a", 100, T + 86_400_000);
  book.settle("a", 100, 4, "2026-12-22");
  assert.equal(book.book.spent, 100);
});
test("reads the total from the last usage line and matches the price list", () => {
  const text = 'data: {"usage":{"prompt_tokens":223,"completion_tokens":0}}\n\ndata: {"usage":{"prompt_tokens":223,"completion_tokens":39}}\n\ndata: [DONE]\n';
  const usage = usageFrom(text);
  assert.ok(Math.abs(neurons(usage.prompt_tokens, usage.completion_tokens) - 5.1182) < 0.001);
  assert.equal(usageFrom("data: [DONE]"), null);
  assert.ok(worstCase(1000) > neurons(1000, LIMITS.maxTokens) - 1e-9);
});
test("a used-up answer is an ordinary finished stream that says what happened and what works", () => {
  const read = (why, content) => usedUpStream(why, [{ role: "user", content }]).split("\n\n").filter((line) => line.startsWith("data: {")).map((line) => JSON.parse(line.slice(6)));
  const chunks = read("share", "sofa?");
  assert.ok(chunks.every((one) => one.object === "chat.completion.chunk" && one.id && one.choices.length === 1));
  assert.equal(chunks.at(-1).choices[0].finish_reason, "stop");
  const text = chunks.map((one) => one.choices[0].delta.content || "").join("");
  assert.match(text, /your own share[^]*Use your own AI key[^]*Look it up[^]*Make my checklist/);
  assert.match(read("busy", "sofa?").map((one) => one.choices[0].delta.content || "").join(""), /ten minutes/);
  assert.match(read("day", "소파는요?")[1].choices[0].delta.content, /무료 이용이 모두 끝났습니다/);
});
test("why a call does not run: the visitor's share, one question too large, held for a moment, or the day's total", () => {
  const day = "2026-12-22", small = worstCase(LIMITS.shortQuestion), limit = 10 * small;
  const spend = (book, who, cost) => { assert.equal(book.reserve(who, cost, T), null); book.settle(who, cost, cost, day); };
  // One visitor has used the share. Another one still gets an answer.
  const share = new DayBook(limit);
  spend(share, "a", 5 * small);
  assert.equal(share.reserve("a", small, T), "share"); assert.equal(share.reserve("b", small, T), null);
  // One large question does not fit, a short one does.
  const large = new DayBook(limit);
  spend(large, "a", 3.5 * small);
  assert.equal(large.reserve("a", 2 * small, T), "large"); assert.equal(large.reserve("a", small, T), null);
  // Room that running calls only hold comes back.
  const wait = new DayBook(limit);
  assert.equal(wait.reserve("a", 5 * small, T), null);
  assert.equal(wait.reserve("a", small, T), "wait");
  wait.settle("a", 5 * small, 1, day);
  assert.equal(wait.reserve("a", small, T), null);
  // The total for everybody.
  const total = new DayBook(limit);
  spend(total, "a", 5 * small); spend(total, "b", 5 * small);
  assert.equal(total.reserve("c", small, T), "day");
  const text = (why, content) => usedUpText(why, [{ role: "user", content }]);
  assert.match(text("day", "hi"), /for all visitors together/); assert.match(text("share", "hi"), /Other visitors can still ask/);
  assert.match(text("large", "hi"), /too large[^]*A shorter question still works/); assert.match(text("wait", "hi"), /in a minute/);
  for (const why of ["share", "large", "wait", "busy"]) assert.doesNotMatch(text(why, "hi"), /is used up/);
  assert.equal(new Set(["day", "share", "large", "wait", "busy"].map((why) => text(why, "소파").split("\n")[0])).size, 5);
});
