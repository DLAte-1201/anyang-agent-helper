import assert from "node:assert/strict";
import { test } from "node:test";
import { CUT_OFF, STOPPED, listStarts, rescue, rescueEmptyReplies, wholeSentences } from "../answers.js";
import { ITEMS } from "../data.js";
import { Desk } from "../desk.js";
import { plainAnswer } from "../plain.js";
import { LlmClient } from "../runtime/llm.js";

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
test("a reply cut off half way gives way to the whole facts", async () => {
  const llm = { chat: async () => ({ content: "**How to**", toolCalls: [], finishReason: "length" }) };
  rescueEmptyReplies(llm);
  const desk = { messages: [tool({ status: "succeeded", result: { matches: ["Furniture"] } })], tools: [{ function: { name: "website_find_disposal" } }] };
  assert.match((await llm.chat(desk)).content, /Furniture/);
  const shown = await llm.chat({ messages: [tool({ cruse: 1, text: "Said." })], tools: front.map((name) => ({ function: { name } })) });
  assert.equal(shown.content, "Said.");
});
test("a numbered list goes on counting past the details under a step", () => {
  const starts = (...tags) => listStarts(tags.map((tag) => (typeof tag === "string" ? { tag, items: 1 } : { tag: "OL", items: tag })));
  assert.deepEqual(starts("P", 1, "UL", 1, "UL"), [null, 1, null, 2, null]);
  assert.deepEqual(starts(1, "P", 1, "P"), [1, null, 2, null]);
  assert.deepEqual(starts(2, "UL", "P", 3), [1, null, null, 1]);
  assert.deepEqual(starts(4, "H3", 2), [1, null, 1]);
});

// ---- A reply that runs into the router's length limit, read by the real runtime client from a real-looking stream.
const FINISHED = /(?:[.!?”]|다\.|요\.|https:\/\/\S+)$/u;
const stream = (...parts) => new Response(parts.map(([delta, finish_reason = null]) => `data: ${JSON.stringify({ choices: [{ index: 0, delta, finish_reason }] })}\n\n`).join("") + "data: [DONE]\n\n", { headers: { "Content-Type": "text/event-stream" } });
const thinkingOnly = () => stream([{ reasoning_content: "Now we should" }], [{ reasoning_content: " bring the" }, "length"]);
const half = (text) => () => stream([{ content: text }], [{ content: "" }, "length"]);
async function reply(answer, call) {
  const real = globalThis.fetch;
  globalThis.fetch = async () => answer();
  try {
    const llm = new LlmClient({ baseUrl: "https://router.example/v1", publisherFunded: true });
    rescueEmptyReplies(llm, plainAnswer);
    return (await llm.chat({ model: "@cf/openai/gpt-oss-20b", ...call })).content;
  } finally { globalThis.fetch = real; }
}
const tools = (...names) => names.map((name) => ({ type: "function", function: { name, parameters: {} } }));
const now = () => Date.parse("2026-12-24T00:00:00Z");
const ok = (result) => ({ status: "succeeded", result });
/** Both models hit the limit: the specialist writes nothing, and then so does the front desk. */
async function bothCut(ask, results, front2 = thinkingOnly) {
  const specialist = await reply(thinkingOnly, { messages: [{ role: "user", content: ask }, ...results.map(tool)], tools: tools("website_plan_move") });
  return reply(front2, { messages: [{ role: "user", content: ask }, tool({ cruse: 1, text: specialist })], tools: tools(...front) });
}
const PLAN = { moveDate: "2027-01-04", status: "foreigner", renting: true };

test("take b1: both desks hit the limit, and the visitor still gets the whole plan", async () => {
  const desk = new Desk({ now }), before = ok(desk.getPlan());
  const text = await bothCut("I'm moving into a rented flat on January 4. Plan it for me.", [before, ok(desk.planMove(PLAN))]);
  assert.match(text, /by Tue, Jan 19, 2027/); assert.match(text, /외국인등록증/); assert.match(text, /600 won/);
  assert.doesNotMatch(text, /cut off|[{}]/); assert.match(text, FINISHED);
});
test("the same in Korean", async () => {
  const desk = new Desk({ now });
  const text = await bothCut("1월 4일에 월세로 이사해요. 등록외국인이에요. 계획을 세워 주세요.", [ok(desk.planMove(PLAN))]);
  assert.match(text, /2027년 1월 19일/); assert.match(text, /확정일자/); assert.doesNotMatch(text, /[{}]|undefined|Report/); assert.match(text, FINISHED);
});
test("the longest answers end whole: every kind of waste at once and a full checklist, in both languages", async () => {
  const desk = new Desk({ now });
  const all = ITEMS.map((item) => ok({ ok: true, matches: [desk.item(item.id)] }));
  for (let i = 0; i < 38; i++) desk.addTask({ text: `Buy bin bags ${i}`, due: "2027-01-02" });
  const full = [ok(desk.planMove(PLAN))];
  for (const ask of ["How do I throw all of this out?", "이걸 다 어떻게 버려요?"]) for (const facts of [all, full]) for (const last of [thinkingOnly, half("Here is the first **step")]) {
    const text = await bothCut(ask, facts, last);
    assert.match(text, FINISHED); assert.doesNotMatch(text, /[{}]|undefined|cut off|끊겼/);
    if (facts === all) for (const item of ITEMS) assert.ok(text.includes(ask.startsWith("How") ? item.en : item.ko), item.id);
    else assert.ok(text.includes("Buy bin bags 37"));
  }
});
test("rides, refusals, the site's own facts and a pressed Keep button are finished sentences too", async () => {
  const desk = new Desk({ now });
  const facts = { ride: ok(desk.planRoute("anyang", "beomgye")), about: ok(desk.about()), rules: ok(desk.getPlan()), unknown: ok(desk.findDisposal("spaceship")), date: ok(desk.planMove({ ...PLAN, moveDate: "2020-01-01" })), keep: { status: "cancelled" }, lost: { status: "unknown" } };
  for (const ask of ["Please help me", "도와주세요"]) for (const [name, fact] of Object.entries(facts)) {
    const direct = await reply(thinkingOnly, { messages: [{ role: "user", content: ask }, tool(fact)], tools: tools(...front) });
    for (const text of [direct, await bothCut(ask, [fact])]) { assert.match(text, FINISHED, `${name}: ${text}`); assert.doesNotMatch(text, /[{}]|undefined|cut off|끊겼/, name); }
  }
});
test("a Korean visitor gets Korean facts when the specialist wrote English and the front desk was cut", async () => {
  const llm = { chat: async (call) => call.answer }, desk = new Desk({ now }), said = "Stick a label on it.";
  rescueEmptyReplies(llm, plainAnswer);
  await llm.chat({ answer: { content: said, toolCalls: [], finishReason: "stop" }, messages: [{ role: "user", content: "sofa" }, tool(ok(desk.findDisposal("sofa")))], tools: tools("website_find_disposal") });
  const shown = await llm.chat({ answer: { content: "", toolCalls: [], finishReason: "length" }, messages: [{ role: "user", content: "소파 어떻게 버려요?" }, tool({ cruse: 1, text: said })], tools: tools(...front) });
  assert.match(shown.content, /대형폐기물/);
});
test("with no facts, a cut reply keeps its finished sentences and says there was more", async () => {
  const ask = (content, answer) => reply(half(answer), { messages: [{ role: "user", content }], tools: tools(...front) });
  assert.equal(await ask("hi", "I can help with waste. 1.5 litres of wat"), `I can help with waste.\n\n${STOPPED}`);
  assert.match(await ask("안녕하세요", "쓰레기 배출을 도와드립니다. 그리고 지하"), /^쓰레기 배출을 도와드립니다\.\n\n답변이 길어/);
  assert.equal(await ask("hi", "Half a sent"), CUT_OFF);
  assert.equal(wholeSentences("Do this:\n1. Pay **online.** Then\n2. Pri"), "Do this:\n1. Pay **online.**");
  assert.equal(wholeSentences("Steps:\n1. "), "");
});
