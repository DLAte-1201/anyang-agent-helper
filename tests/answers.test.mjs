import assert from "node:assert/strict";
import { test } from "node:test";
import { USED_UP, groundAnswers, listStarts, turnOf } from "../answers.js";
import { ITEMS } from "../data.js";
import { Desk } from "../desk.js";
import { ACTIONS } from "../site-actions.js";
import { plainAnswer } from "../plain.js";
import { USED_UP as ROUTER_USED_UP, usedUpStream } from "../router/src/rules.js";
import { visitor } from "../visitor.js";
import { LlmClient } from "../runtime/llm.js";

const tool = (value) => ({ role: "tool", content: JSON.stringify(value) });
const front = ["waste_desk", "moving_desk"];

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
const now = () => Date.parse("2026-12-24T00:00:00Z");
const tools = (...names) => names.map((name) => ({ type: "function", function: { name, parameters: {} } }));
const ok = (result) => ({ status: "succeeded", result });
const calls = { role: "assistant", content: "", tool_calls: [{ id: "c", type: "function", function: { name: "x", arguments: "{}" } }] };
const callsTool = () => stream([{ tool_calls: [{ index: 0, id: "c", type: "function", function: { name: "waste_desk", arguments: "{}" } }] }, "tool_calls"]);
/** One turn as the runtime plays it: the front desk calls a desk, the desk has its results, and the front desk answers. */
async function play(ask, { desk = null, own = [], specialist = thinkingOnly, last = thinkingOnly, uses = "website_plan_move" }) {
  const real = globalThis.fetch;
  const system = { role: "system", content: "s" }, user = { role: "user", content: ask };
  const say = async (answer, messages, names) => { globalThis.fetch = async () => answer(); return (await llm.chat({ model: "@cf/openai/gpt-oss-20b", messages, tools: tools(...names) })).content; };
  const llm = new LlmClient({ baseUrl: "https://router.example/v1", publisherFunded: true });
  groundAnswers(llm, { today: now });
  try {
    await say(callsTool, [system, user], front);
    const said = desk && await say(specialist, [system, { role: "user", content: "task" }, calls, ...desk.map(tool)], [uses]);
    return await say(last, [system, user, ...(desk || own.length ? [calls] : []), ...(desk ? [tool({ cruse: 1, text: said })] : []), ...own.map(tool)], front);
  } finally { globalThis.fetch = real; }
}
const bothCut = (ask, desk, last) => play(ask, { desk, last });
const says = (content) => () => stream([{ content }], [{}, "stop"]);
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
  for (let i = 0; i < 37; i++) desk.addTask({ text: `Buy bin bags ${i}`, due: "2027-01-02" });
  const full = [ok(desk.planMove(PLAN))];
  for (const ask of ["How do I throw all of this out?", "이걸 다 어떻게 버려요?"]) for (const facts of [all, full]) for (const last of [thinkingOnly, half("Here is the first **step")]) {
    const text = await bothCut(ask, facts, last);
    assert.match(text, FINISHED); assert.doesNotMatch(text, /[{}]|undefined|cut off|끊겼/);
    if (facts === full) assert.ok(text.includes("Buy bin bags 36"));
  }
});
test("rides, refusals, the site's own facts and a pressed Keep button are finished sentences too", async () => {
  const desk = new Desk({ now });
  const facts = { ride: ok(desk.planRoute("anyang", "beomgye")), about: ok(desk.about()), rules: ok(desk.getPlan()), unknown: ok(desk.findDisposal("spaceship")), date: ok(desk.planMove({ ...PLAN, moveDate: "2020-01-01" })), keep: { status: "cancelled" }, lost: { status: "unknown" } };
  for (const ask of ["Please help me", "도와주세요"]) for (const [name, fact] of Object.entries(facts)) {
    const direct = await play(ask, { own: [fact] });
    for (const text of [direct, await bothCut(ask, [fact])]) { assert.match(text, FINISHED, `${name}: ${text}`); assert.doesNotMatch(text, /[{}]|undefined|cut off|끊겼/, name); }
  }
});
test("with no facts, no sentence of a cut reply is shown", async () => {
  const ask = (content, answer) => play(content, { last: half(answer) });
  // Since the fourth check no sentence of the model is shown without facts: a greeting gets the site's own words.
  assert.match(await ask("hi", "I can help with waste. 1.5 litres of wat"), /^\*\*For homes and things in Anyang[^\n]*\n\nHello! I can help with how to throw something away[^]*031-8045-7000\.$/);
  assert.match(await ask("안녕하세요", "쓰레기 배출을 도와드립니다. 그리고 지하"), /^\*\*안양에 있는[^\n]*\n\n안녕하세요\. 안양에서[^]*031-8045-7000으로 하세요\.$/);
  assert.match(await ask("so what is it", "Half a sent"), /^\*\*For homes and things in Anyang[^\n]*\n\nI have not looked anything up for that/);
});

test("the waste desk reads the bag's Korean name beside every city bag", () => {
  const find = ACTIONS.find((action) => action.name === "find_disposal");
  let seen = 0;
  for (const item of ITEMS) {
    const text = JSON.stringify(find.execute({ item: item.ko }));
    for (const hit of text.matchAll(/city bags?/gi)) { seen++; assert.ok(text.slice(hit.index).match(/^city bags? \(종량제봉투\)(?! \(종)/i), item.id); }
  }
  assert.ok(seen > 4);
});

// ---- The model chooses and explains. Steps, fees, dates and links are the page's own.
const sofa = () => ok(new Desk({ now }).findDisposal("sofa"));

test("what the model invents never reaches the visitor", async () => {
  const text = await play("I have an old sofa and no printer.", { desk: [sofa()], uses: "website_find_disposal", last: says("Leave the sofa on the curb and pay 5,000 won in cash.\n\n1. Call 02-123-4567.") });
  assert.doesNotMatch(text, /curb|5,000|cash|123/);
  assert.match(text, /pay for the item/); assert.match(text, /인터넷 신고완료/); assert.match(text, /key=807/);
});
test("no sentence of the model stands beside the facts, not even one made of their words", async () => {
  const text = await play("Which bag takes the chicken bones?", { desk: [ok(new Desk({ now }).findDisposal("chicken bones"))], uses: "website_find_disposal", last: says("Chicken bones go in the food waste bag.") });
  assert.doesNotMatch(text, /go in the food waste bag/); assert.match(text, /^\*\*For homes and things in Anyang[^\n]*\n\n\*\*Bones/);
});
test("five or more fans are collected at home, fewer go to the community center, for the agents and the button alike", () => {
  const desk = new Desk({ now });
  const five = plainAnswer([ok(desk.findDisposal("5 fans"))]), one = plainAnswer([ok(desk.findDisposal("fan"))]);
  assert.match(five, /collected free at your home/); assert.match(five, /at least 50 cm[^]*do not count toward the five/); assert.doesNotMatch(five, /curb/);
  assert.match(one, /Fewer than five: take them to your neighborhood community center/);
});
test("used up in the middle of a turn: what is done stays in the answer, and the way on follows", async () => {
  const usedUp = () => new Response(usedUpStream("day", [{ role: "user", content: "hi" }]), { headers: { "Content-Type": "text/event-stream" } });
  assert.equal(USED_UP, ROUTER_USED_UP);
  const desk = new Desk({ now }), plan = ok(desk.planMove(PLAN));
  for (const parts of [{ last: usedUp }]) {
    const text = await play("I rent. Plan my move on January 4.", { desk: [plan], ...parts });
    assert.match(text, /by Tue, Jan 19, 2027[^]*used up[^]*Use your own AI key[^]*Make my checklist/);
  }
  assert.match(await play("hi", { last: usedUp }), /^\*\*Today's free use of the helper is used up/);
});
test("a plan that lacks a detail ends with the question for it", async () => {
  const text = await play("Please plan my move on January 4.", { desk: [ok(new Desk({ now }).getPlan())], uses: "website_get_move_plan" });
  assert.match(text, /Please tell me whether you are a Korean citizen, a registered foreign resident, or a Korean with a foreign nationality and an F-4 card, and whether you are renting\.$/);
});
test("asked to book, the site says first that it cannot", async () => {
  assert.match(await play("Can you book the sofa pickup for me?", { desk: [sofa()], uses: "website_find_disposal" }), /^\*\*For homes and things in Anyang[^\n]*\n\nThis site cannot book/);
});
test("a new question starts a new turn, and small talk may not bring figures of its own", () => {
  const messages = [{ role: "system" }, { role: "user", content: "a" }, { role: "assistant", content: "b" }, { role: "user", content: "c" }, calls, tool({})];
  assert.equal(turnOf(messages).length, 3);
});
test("a plan the visitor asked for is made with their own details, and the model is not asked for it", async () => {
  let asked = 0; const llm = { chat: async () => { asked++; return { content: "", toolCalls: [{}] }; } };
  groundAnswers(llm, { today: now });
  await llm.chat({ messages: [{ role: "system" }, { role: "user", content: "I'm a Korean citizen, I own the home, I move on January 8, 2027. Make my checklist." }], tools: tools(...front) });
  const reply = await llm.chat({ messages: [{ role: "system" }, { role: "user", content: "task" }, calls, tool(ok(new Desk({ now }).getPlan()))], tools: tools("website_plan_move") });
  assert.equal(asked, 1); assert.deepEqual(JSON.parse(reply.toolCalls[0].function.arguments), { moveDate: "2027-01-08", weekday: "not_said", status: "citizen", home: "owns" });
});
test("a reply that was all thinking before any lookup is asked for once more", async () => {
  let asked = 0;
  const llm = { chat: async () => (++asked === 1 ? { content: "", toolCalls: [], finishReason: "length" } : { content: "", toolCalls: [{}], finishReason: "tool_calls" }) };
  groundAnswers(llm, { today: now });
  assert.equal((await llm.chat({ messages: [{ role: "system" }, { role: "user", content: "sofa" }], tools: tools(...front) })).toolCalls.length, 1);
});
test("another city is answered without the model, and a city beside Anyang gets a note", async () => {
  let asked = 0;
  const llm = { chat: async () => { asked++; return { content: "Leave it on the curb.", toolCalls: [], finishReason: "stop" }; } };
  groundAnswers(llm, { today: now });
  const reply = await llm.chat({ messages: [{ role: "system" }, { role: "user", content: "How do I throw away a sofa in Busan?" }], tools: tools(...front) });
  assert.equal(asked, 0); assert.match(reply.content, /Anyang's rules only, and you named Busan/); assert.doesNotMatch(reply.content, /curb/);
  assert.match(await play("How do sofas go out in Anyang and in Suwon?", { desk: [sofa()], uses: "website_find_disposal" }), /This holds for Anyang, not for Suwon\./);
});
test("a request in another language does not end at the first thing found", async () => {
  const desk = new Desk({ now }); let asked = 0;
  const llm = { chat: async () => { asked++; return { content: "", toolCalls: [{}], finishReason: "tool_calls" }; } };
  groundAnswers(llm, { today: now }); visitor.messages = ["Wie entsorge ich einen alten Stuhl und einen Kühlschrank in Anyang?"];
  await llm.chat({ messages: [{ role: "system" }, { role: "user", content: "Wie entsorge ich einen alten Stuhl und einen Kühlschrank in Anyang?" }, calls, tool(ok(desk.findDisposal("old chair")))], tools: tools("website_find_disposal") });
  assert.equal(asked, 1); visitor.messages = null;
});
test("after the visitor's no, neither desk tries again", async () => {
  const desk = new Desk({ now }), declined = ok({ ok: false, field: "declined", reason: "no", preview: desk.previewMove(PLAN) }); let asked = 0;
  const llm = { chat: async () => { asked++; return { content: "", toolCalls: [{ id: "m", function: { name: "moving_desk" } }], finishReason: "tool_calls" }; } };
  groundAnswers(llm, { today: now });
  const user = { role: "user", content: "I'm a foreign resident, I rent, I move on January 4, 2027. Update my checklist." };
  await llm.chat({ messages: [{ role: "system" }, user], tools: tools(...front) });
  const told = await llm.chat({ messages: [{ role: "system" }, { role: "user", content: "task" }, { ...calls, tool_calls: [{ id: "c", type: "function", function: { name: "website_plan_move", arguments: "{}" } }] }, tool(declined)], tools: tools("website_plan_move") });
  assert.equal(told.toolCalls.length, 0);
  const answer = await llm.chat({ messages: [{ role: "system" }, user, calls, tool({ cruse: 1, text: told.content })], tools: tools(...front) });
  assert.equal(answer.toolCalls.length, 0); assert.match(answer.content, /I left your checklist as it was/);
});
