import assert from "node:assert/strict";
import { test } from "node:test";
import { CUT_OFF, STOPPED, listStarts, rescue, rescueEmptyReplies, wholeSentences } from "../answers.js";
import { ITEMS } from "../data.js";
import { Desk } from "../desk.js";
import { ACTIONS } from "../site-actions.js";
import { cleanAnswer, plainAnswer } from "../plain.js";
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
    rescueEmptyReplies(llm, plainAnswer, cleanAnswer);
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

// ---- Replies recorded from the live page on 24 December 2026.
const B2 = 'Here’s a concise plan for your move into the rented flat on\u202fJanuary\u202f4,\u202f2027:\n\n1. Report your new address by Tue, Jan\u202f19\u202f2027. Bring your residence card (외국인등록증).\n2. Get the fixed‑date stamp (확정일자) on your lease by Tue, Jan\u202f19\u202f2027. Bring the original signed lease and 600\u202f원.\n\nAll tasks are now added to your checklist. Good luck with your move!\n\nSource: {"origin":"dlate-1201.github.io","network":"anyang_helper","agent":"moving_desk","invocation":"cruse-2"}';
const SOFA = "소파는 **대형폐기물**(bulky waste)로 분류됩니다.  \n1. 시청 대형생활폐기물 신청 페이지에서 소파를 신청하고 비용을 결제합니다.  \n3. 단독주택·빌라라면 시청이 지정한 도시 가방(시티백) 위치에 놓습니다.  \n\n**출처**  \n- Anyang City: bulky waste – https://www.anyang.go.kr/main/contents.do?key=807";
const whole = (content, ask = "Plan it for me.") => reply(() => stream([{ content }], [{}, "stop"]), { messages: [{ role: "user", content: ask }, tool({ cruse: 1, text: "Said." })], tools: tools(...front) });

test("the waste desk reads the bag's Korean name beside every city bag", () => {
  const find = ACTIONS.find((action) => action.name === "find_disposal");
  let seen = 0;
  for (const item of ITEMS) {
    const text = JSON.stringify(find.execute({ item: item.ko }));
    for (const hit of text.matchAll(/city bags?/gi)) { seen++; assert.ok(text.slice(hit.index).match(/^city bags? \(종량제봉투\)(?! \(종)/i), item.id); }
  }
  assert.ok(seen > 4);
});
test("the recorded Korean reply names the bag as people there do", async () => {
  const text = await whole(SOFA, "소파는 어떻게 버려요?");
  assert.equal(text, SOFA.replace("도시 가방(시티백)", "종량제봉투"));
  assert.equal(cleanAnswer("도시 가방을 사세요. 시티백은 마트에 있습니다. 종량제봉투(시티백)에 담고 도시가방으로 버리세요."), "종량제봉투를 사세요. 종량제봉투는 마트에 있습니다. 종량제봉투에 담고 종량제봉투로 버리세요.");
  assert.equal(cleanAnswer("종량제봉투(20L)를 사세요. 가방은 의류입니다."), "종량제봉투(20L)를 사세요. 가방은 의류입니다.");
});
test("the recorded b2 reply loses its raw source line and gets the page's dates", async () => {
  const text = await whole(B2);
  assert.doesNotMatch(text, /[{}\u202f]|Source/); assert.match(text, /Good luck with your move!$/);
  assert.equal(text.match(/Tue, Jan 19, 2027/g).length, 2); assert.match(text, /on January 4, 2027:/); assert.match(text, /600 원/);
});
test("raw data becomes its official link, or goes", async () => {
  const url = "https://www.anyang.go.kr/main/contents.do?key=807";
  assert.equal(cleanAnswer(`Stick on a label.\n\nSource: {"title":"Bulky","url":"${url}"}`), `Stick on a label.\n\nSource: ${url}`);
  assert.equal(cleanAnswer(`Done.\n\n**출처:**\n- [{"url":"${url}"}]`), `Done.\n\n**출처:**\n- ${url}`);
  assert.equal(cleanAnswer('Done.\n```json\n{"a":{"b":"}"}}\n```\nBye.'), "Done.\n\nBye.");
  assert.equal(cleanAnswer('Done.\n\nSource: {"action":"https://dlate-1201.github.io/x#find_disposal","sta'), "Done.");
  assert.equal(cleanAnswer(`Done.\n\nSource:\n${url}`), `Done.\n\nSource:\n${url}`);
  assert.equal(await whole('{"cruse":1,"status":"succeeded"}'), "Said.");
});
test("dates get the page's form, and other numbers stay", () => {
  assert.equal(cleanAnswer("By Tue Jan\u202f19\u202f2027 or Tuesday, January 19 2027."), "By Tue, Jan 19, 2027 or Tuesday, January 19, 2027.");
  for (const text of ["By Tue, Jan 19, 2027.", "On January 4 I move.", "Call 031-8045-7000.", "1. Pay.  \n2. Go."]) assert.equal(cleanAnswer(text), text);
});
