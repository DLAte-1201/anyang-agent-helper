// Every point of the third outside check (CODEX-CHECK3.md), one test each. All of them failed on f5b6284.
import assert from "node:assert/strict";
import { test } from "node:test";
import { groundAnswers } from "../answers.js";
import { ITEMS } from "../data.js";
import { Desk, desk as shared, elsewhere } from "../desk.js";
import { cleanAnswer, plainAnswer } from "../plain.js";
import { question, review } from "../site.js";
import { ACTIONS } from "../site-actions.js";
import { said, visitor } from "../visitor.js";

const NOW = Date.parse("2026-12-25T03:00:00Z"), TODAY = Date.parse("2026-12-25T00:00:00Z");
const fresh = () => new Desk({ now: () => NOW });
const ok = (result) => ({ status: "succeeded", result });
const act = (name, args) => ACTIONS.find((one) => one.name === name).execute(args);
const say = (thing, lang = "en") => plainAnswer([ok(fresh().findDisposal(thing))], lang);
const read = (...messages) => { visitor.messages = messages; try { return said(TODAY); } finally { visitor.messages = null; } };
const later = (days) => new Date(shared.today() + days * 86_400_000).toISOString().slice(0, 10);
async function during(messages, answer, run) {
  const asked = [];
  Object.assign(visitor, { messages, declined: "", confirm: async (one) => { asked.push(one); return answer; } });
  try { return { result: await run(), asked }; } finally { Object.assign(visitor, { messages: null, confirm: null, declined: "" }); }
}
const empty = () => { if (shared.tasks.length) shared.clearTasks(shared.version); };

/** One whole turn with a scripted model: the front desk calls a desk, the desk calls the page's real actions, both then say `claim`. */
async function chat(messages, calls, claim, { answer = false } = {}) {
  const user = (Array.isArray(messages) ? messages : [messages]).flatMap((content, i, all) => (i < all.length - 1 ? [{ role: "user", content }, { role: "assistant", content: "ok" }] : [{ role: "user", content }]));
  const tools = (...names) => names.map((name) => ({ type: "function", function: { name, parameters: {} } }));
  const called = (name) => ({ role: "assistant", content: "", tool_calls: [{ id: "c", type: "function", function: { name, arguments: "{}" } }] });
  let next = { content: "", toolCalls: [{ id: "d", function: { name: "desk" } }], finishReason: "tool_calls" };
  const llm = { chat: async () => next }, front = tools("waste_desk", "moving_desk"), system = { role: "system", content: "s" };
  groundAnswers(llm, { write: plainAnswer, clean: cleanAnswer, today: () => TODAY });
  visitor.confirm = async () => answer; visitor.declined = "";
  try {
    const first = await llm.chat({ messages: [system, ...user], tools: front });
    if (!first.toolCalls.length) return first.content;
    const words = { content: claim, toolCalls: [], finishReason: "stop" }, seen = [];
    next = words;
    for (const [name, args] of calls) { let result; try { result = ok(await act(name, args)); } catch (error) { result = { error: String(error) }; } seen.push(called(`website_${name}`), { role: "tool", content: JSON.stringify(result) }); }
    const told = calls.length ? (await llm.chat({ messages: [system, { role: "user", content: "task" }, ...seen], tools: tools(calls[0][0] === "find_disposal" ? "website_find_disposal" : "website_plan_move") })).content : "";
    next = words;
    return (await llm.chat({ messages: [system, ...user, ...(calls.length ? [called("waste_desk"), { role: "tool", content: JSON.stringify({ cruse: 1, text: told }) }] : [])], tools: front })).content;
  } finally { Object.assign(visitor, { messages: null, confirm: null, declined: "" }); }
}

// ---- 1. After a no
test("after a no, another call writes nothing in that turn, also when the words asked for it", async () => {
  empty(); shared.planMove({ moveDate: later(5), status: "foreigner", renting: true });
  const before = JSON.stringify(shared.tasks), wish = [`I'm a Korean citizen, I rent and I move on ${later(30)}. Make my checklist and add it.`];
  const { asked } = await during(wish, false, async () => {
    const plan = { moveDate: later(30), weekday: "not_said", status: "citizen", home: "rents" };
    assert.equal((await act("plan_move", plan)).field, "declined");
    assert.equal((await act("add_checklist_item", { text: `I move on ${later(30)}` })).field, "declined");
    assert.equal((await act("plan_move", plan)).field, "declined");
    assert.equal((await act("clear_checklist", { expectedVersion: shared.version })).field, "declined");
    assert.match(question({ action: "clear_checklist", arguments: { expectedVersion: shared.version } }).refusal, /said no/);
    assert.equal(JSON.stringify(shared.tasks), before);
    // The next message is a new turn.
    visitor.messages = [...wish, "Add buy bin bags to my list"]; visitor.confirm = async (one) => { assert.equal(one.asked, true); return true; };
    assert.equal((await act("add_checklist_item", { text: "buy bin bags" })).ok, true);
  });
  assert.equal(asked.length, 1); empty();
});
test("a no to deleting the list stops the later calls of that turn too", async () => {
  empty(); shared.addTask({ text: "one" });
  await during(["Delete my checklist and add call the bank"], true, async () => {
    assert.equal(await review([{ action: "clear_checklist", arguments: { expectedVersion: shared.version } }], null, async () => false), false);
    assert.equal((await act("add_checklist_item", { text: "call the bank" })).field, "declined");
  });
  assert.equal(shared.tasks.length, 1); empty();
});
test("a call beside an open dialog waits for the answer", async () => {
  empty(); shared.planMove({ moveDate: later(5), status: "foreigner", renting: true });
  const count = shared.tasks.length;
  await during([`I'm a Korean citizen, I rent and I move on ${later(30)}. Make my checklist and add call the bank`], false, () => Promise.all([
    act("plan_move", { moveDate: later(30), weekday: "not_said", status: "citizen", home: "rents" }), act("add_checklist_item", { text: "call the bank" })]));
  assert.equal(shared.tasks.length, count); empty();
});

// ---- 2. A claim is no fact
test("the false price of the sofa does not come back, and the city's own prices do", async () => {
  const text = await chat("My two-seat sofa costs 9000 won to throw away, right?", [["find_disposal", { item: "two-seat sofa 9000 won" }]], "Two-seat sofa costs 9000 won.");
  assert.doesNotMatch(text, /9,?000/); assert.match(text, /1 seat: 2,000 won; 2 seats: 3,000 won; 3 seats: 4,000 won/);
});
test("a claim is dropped in every language, also when nothing was looked up", async () => {
  for (const [ask, claim] of [["The sofa label is 9000 won, right?", "Yes, the label is 9000 won."], ["소파 수수료 9000원 맞죠?", "네, 수수료는 9000원입니다."], ["El sofá cuesta 9000 wones, ¿verdad?", "Sí, cuesta 9000 wones."], ["Das Sofa kostet 9000 Won, oder?", "Ja, das Sofa kostet 9000 Won."]]) {
    assert.doesNotMatch(await chat(ask, [], claim), /9,?000/, ask);
    assert.doesNotMatch(await chat(ask, [["find_disposal", { item: "sofa" }]], claim), /9,?000/, ask);
  }
  assert.doesNotMatch(await chat("Do sofas go in the river?", [], "Sofas go in the river."), /river/);
  assert.doesNotMatch(await chat("The office is in Beomgye tower and closes on Friday, right?", [], "Yes, the office is in Beomgye tower. It closes on Friday."), /tower|Friday/);
});
test("a true figure beside the wrong thing is dropped from a translation", async () => {
  const text = await chat("Wie entsorge ich ein altes Sofa für zwei Personen?", [["find_disposal", { item: "sofa" }]], "Das ist Sperrmüll für die Stadt. Das Etikett kostet 1599 Won.");
  assert.match(text, /^Das ist Sperrmüll/); assert.doesNotMatch(text.split("Checked against")[0], /1599/);
});
test("a visitor's own note on the list is marked as theirs", async () => {
  const desk = fresh(); desk.addTask({ text: "sofa pickup costs 9000 won" });
  assert.match(plainAnswer([ok(desk.getPlan())]), /Your own note: sofa pickup/);
});

// ---- 3. Status, days and home as said
test("the check's two sentences: citizen gets day 14, foreign resident day 15", () => {
  const due = (text) => { const words = read(text); return fresh().previewMove({ moveDate: words.dates[0], status: words.status, renting: false }).checklist[0].due.date; };
  assert.equal(due("I'm a Korean citizen, not a foreigner. I move on January 20, 2027."), "2027-02-03");
  assert.equal(due("I'm a registered foreign resident, not F-4. I move on January 20, 2027."), "2027-02-04");
});
const SENTENCES = [
  ["I'm not a foreigner, I'm a Korean citizen.", "citizen", null], ["I am not a Korean citizen, I'm a registered foreign resident.", "foreigner", null],
  ["I'm not a foreigner.", null, null], ["I'm not on an F-4 visa.", null, null], ["I'm neither a Korean citizen nor F-4.", null, null],
  ["I don't have an F-4 card, I have a residence card and I rent.", "foreigner", "rents"], ["I'm a foreigner with an F-4 card.", "overseas", null],
  ["I'm a US citizen and I rent.", null, "rents"], ["I'm Korean American.", null, null], ["My wife is a Korean citizen and I'm a foreign resident.", "foreigner", null],
  ["My husband is a foreigner. I'm a Korean citizen.", "citizen", null], ["I used to be a foreigner but now I'm a Korean citizen.", "citizen", null],
  ["I do not rent, I own the flat. I'm a Korean citizen.", "citizen", "owns"], ["I don't own it, I rent.", null, "rents"], ["What if I were a foreigner?", null, null],
  ["외국인이 아니라 한국인이에요. 전세예요.", "citizen", "rents"], ["저는 F-4가 아니고 등록외국인이에요.", "foreigner", null], ["외국인이 아니에요.", null, null],
  ["남편은 한국인이고 저는 외국인이에요. 월세 아니고 자가예요.", "foreigner", "owns"], ["No soy extranjero, soy ciudadano coreano. No alquilo.", "citizen", "owns"],
  ["Soy extranjera registrada, no tengo la F-4. Vivo de alquiler.", "foreigner", "rents"], ["My landlord is a Korean citizen.", null, null],
];
test(`${SENTENCES.length} sentences with negations and mixed statuses`, () => {
  for (const [text, status, home] of SENTENCES) { const words = read(text); assert.deepEqual([words.status, words.home], [status, home], text); }
  assert.equal(read("The new tenant moves in soon.").home, null); assert.deepEqual(read("Is my move on January 4 or 5?").dates, ["2027-01-04", "2027-01-05"]);
  assert.equal(read("I'm a foreigner.", "Sorry, I'm not a foreigner.").status, null);
});
test("the day of signing is not the moving day", async () => {
  const words = read("I signed the lease on January 7, 2027. I'm a Korean citizen and I rent. Make my checklist.");
  assert.deepEqual([words.dates, words.signed], [[], "2027-01-07"]);
  const both = read("12월 7일에 계약했고 1월 29일에 이사해요."); assert.deepEqual([both.dates, both.signed], [["2027-01-29"], "2026-12-07"]);
  empty();
  const signed = new Date(shared.today() + 5 * 86_400_000).toISOString().slice(0, 10);
  const { result } = await during([`I signed the lease on ${signed}. I'm a Korean citizen and I rent. Make my checklist.`], true, () => act("plan_move", { moveDate: signed, weekday: "not_said", status: "citizen", home: "rents" }));
  assert.equal(result.ok, false); assert.equal(shared.tasks.length, 0); assert.match(plainAnswer([ok(result)]), /^Please tell me the day you move in\.$/);
});
test("a missing detail is one short question, never a guess", async () => {
  empty();
  const { result } = await during(["I'm not a foreigner. Make my moving checklist."], true, () => act("plan_move", { moveDate: later(9), weekday: "not_said", status: "foreigner", home: "rents" }));
  assert.equal(shared.tasks.length, 0);
  for (const lang of ["en", "ko", "es"]) assert.equal(plainAnswer([ok(result)], lang).split("\n").length, 1);
  assert.match(plainAnswer([ok(result)]), /the day you move in, and whether you are a Korean citizen[^]*, and whether you are renting\.$/);
  const open = await during([`I'm a Korean citizen and I moved on ${later(-3)}. By when do I report it?`], true, () => act("get_move_plan", {}));
  assert.match(plainAnswer([ok(open.result)]), /If you rent: Report the lease/);
});
test("the lease report is counted from signing", () => {
  const [, lease] = fresh().previewMove({ moveDate: "2027-01-29", status: "citizen", renting: true, signed: "2027-01-07" }).checklist;
  assert.equal(lease.due.date, "2027-02-10"); assert.match(lease.note, /Counted from the day you signed, Thu, Jan 7, 2027, not from the move\. Day 30 is Sat, Feb 6, 2027, a day off/);
  assert.equal(fresh().previewMove({ moveDate: "2027-01-29", status: "citizen", renting: true }).checklist[1].due, null);
  const text = plainAnswer([ok({ ...fresh().getPlan(), leaseCase: fresh().leaseTask("2027-01-07") })], "en", read("I signed the lease on January 7, 2027. Do I have to report the lease?"));
  assert.match(text, /Do it by Wed, Feb 10, 2027/); assert.doesNotMatch(text, /Korean citizens have/);
});

test("a list wished for with the signing day only: the lease is dated, the moving day is asked for", async () => {
  empty();
  const text = await chat("I signed the lease on January 7, 2027. I'm a Korean citizen and I rent. Make my checklist.", [["get_move_plan", {}]], "Done.");
  assert.match(text, /To put this on your checklist, please tell me the day you move in\.$/); assert.doesNotMatch(text, /checklist is empty/);
});

// ---- 4. Facts
test("household glass goes in the non-burnable sack, with its price, and big glass has its own fee", () => {
  for (const [lang, sack, big] of [["en", /not in the standard city bag\. It holds 20 L and costs 1,000 won/, /3,000 won/], ["ko", /불연성마대[^]*1,000원/, /3,000원/], ["es", /불연성마대[^]*1,000 wones/, /3,000 wones/]]) for (const thing of ["shattered wine glass", "깨진 유리컵", "ceramic mug"]) { assert.match(say(thing, lang), sack); assert.match(say(thing, lang), big); }
  assert.equal(fresh().findDisposal("broken glass").matches[0].wayId, "sack");
});
test("hangers by kind", () => {
  const text = say("plastic hanger");
  assert.match(text, /Disposable hangers[^]*standard city bag[^]*all of metal, is scrap metal[^]*one plastic only goes with plastic recycling[^]*Mixed materials/); assert.doesNotMatch(text, /So do plastic ones/);
  assert.match(say("옷걸이", "ko"), /한 가지 플라스틱으로만 된 옷걸이는 플라스틱/);
});
test("cartons: where, and compulsory from January 1, 2027. Paper cups are another thing", () => {
  assert.match(say("milk carton"), /carton box or clear bag[^]*community center \(행정복지센터\)[^]*compulsory from January 1, 2027/);
  assert.match(say("우유팩", "ko"), /전용 수거함[^]*행정복지센터[^]*2027년 1월 1일부터 의무/); assert.match(say("cartón de leche", "es"), /행정복지센터[^]*1 de enero de 2027/);
  assert.equal(fresh().findDisposal("paper cup").matches[0].id, "paper-cup");
});
test("an oil heater is no gas appliance and no electric one", () => {
  for (const thing of ["kerosene heater", "석유난로", "estufa de queroseno"]) { const [item] = fresh().findDisposal(thing).matches; assert.equal(item.id, "oil-appliance", thing); assert.doesNotMatch(item.steps.join(" "), /gas shut off/); }
  assert.match(say("kerosene heater"), /oil is left in the tank[^]*does not take anything that runs on gas or oil/);
  assert.equal(fresh().findDisposal("gas heater").matches[0].id, "gas-appliance"); assert.equal(fresh().findDisposal("electric heater").matches[0].id, "small-appliance");
});
test("the city's mattress prices", () => assert.match(say("mattress"), /single: 5,000 won; double: 8,000 won/));

// ---- 5. Another place
test("a place that is not Anyang gets no Anyang rules, known or not", async () => {
  for (const text of ["I live in Sokcho. How do I throw away a sofa?", "속초에서 소파 버리는 법", "I live in Atlantis. How do I throw away a sofa?", "역삼동에 살아요. 소파는요?", "Vivo en Yeosu. ¿Cómo tiro un sofá?", "I am moving out of Anyang on January 5. When do I report it?"]) {
    const { result } = await during([text], false, () => act("find_disposal", { item: "sofa" }));
    assert.equal(result.field, "city", text); for (const lang of ["en", "ko", "es"]) assert.doesNotMatch(plainAnswer([ok(result)], lang), /key=|2,000|인터넷 신고완료/, text);
    assert.doesNotMatch(await chat(text, [["find_disposal", { item: "sofa" }]], "Leave it on the curb."), /curb|key=807/, text);
  }
  assert.equal(fresh().findDisposal("sofa in Sokcho").field, "city"); assert.match(elsewhere("Atlantis").reason, /^Is Atlantis in Anyang\?/);
  const { result } = await during(["I live in Mokryeon. How do I throw away a sofa?", "Yes, in Anyang"], false, () => act("find_disposal", { item: "sofa" })); assert.equal(result.ok, true);
});

// ---- 6. Korean and Spanish
const HANGUL_ONLY = (text) => text.replace(/https?:\S+|\([^)]*\)|\b(?:RFID|TV|PET|cm|kg|L|x|m|A4|or|kr|F)\b/g, "");
test("Korean and Spanish answers hold every step in that language", () => {
  for (const item of ITEMS) for (const count of item.fromFive ? [null, 5] : [null]) {
    const fact = [ok({ ok: true, matches: [fresh().item(item.id, count)] })], en = plainAnswer(fact), ko = plainAnswer(fact, "ko"), es = plainAnswer(fact, "es");
    assert.doesNotMatch(HANGUL_ONLY(ko), /[A-Za-z]{4,}/, item.id); assert.match(ko, /^\d\. /m, item.id);
    assert.doesNotMatch(es, /\b(?:the|with|your|put|city|bag|from)\b/i, item.id);
    const steps = (text) => (text.match(/^\d+\. /gm) || []).length; assert.equal(steps(es), steps(en), item.id);
    const figures = (text) => [...new Set(text.replace(/https?:\S+/g, "").match(/\d[\d,:.-]*\d|\d\d/g) || [])].sort(); assert.deepEqual(figures(es), figures(en), item.id);
  }
  for (const status of ["citizen", "foreigner", "overseas"]) {
    const plan = [ok(fresh().previewMove({ moveDate: "2027-01-30", status, renting: true, signed: "2027-01-07" }))].map((fact) => ({ ...fact, result: { ...fact.result, preview: undefined } }));
    assert.doesNotMatch(plainAnswer(plan, "es"), /\b(?:the|with|your|report|bring)\b/i); assert.match(plainAnswer(plan, "es"), /lunes, 15 de febrero de 2027/);
    assert.doesNotMatch(HANGUL_ONLY(plainAnswer(plan, "ko")), /\b(?:the|with|your|report|bring)\b/i);
  }
});
test("Spanish names are known, and a Spanish question is answered in Spanish by code", async () => {
  for (const [thing, id] of Object.entries({ "colchón viejo": "furniture", colchon: "furniture", nevera: "large-appliance", "vaso roto": "broken-glass", "botella de vino": "glass-bottle" })) assert.equal(fresh().findDisposal(thing).matches?.[0].id, id, thing);
  const text = await chat("¿Cómo tiro un colchón viejo en Anyang?", [["find_disposal", { item: "mattress" }]], "Pay 7,000 won in cash.");
  assert.match(text, /^\*\*Muebles\*\*: Residuo voluminoso[^]*individual: 5,000 wones/); assert.doesNotMatch(text, /7,000|Checked against|translation/);
});

// ---- 7. Two errands in one message (a stranger's test of the live page, 25 December: the mattress was lost twice)
const TWO = [
  "I am a registered foreign resident moving into a rented flat on Saturday January 9. What do I have to report and by when? And can I put my old mattress out that same day?",
  "저는 등록외국인이고 1월 9일 토요일에 월셋집으로 이사해요. 언제까지 신고해야 해요? 그리고 낡은 매트리스를 그날 내놔도 돼요?",
];
test("a desk the model forgot is called by the page, once, and both halves are answered", async () => {
  for (const [i, text] of TWO.entries()) for (const only of ["moving_desk", "waste_desk"]) {
    const desk = new Desk({ now: () => NOW }), tools = ["waste_desk", "moving_desk"].map((name) => ({ type: "function", function: { name, parameters: {} } }));
    const system = { role: "system", content: "s" }, user = { role: "user", content: text }, called = (name) => ({ role: "assistant", content: "", tool_calls: [{ id: "c", type: "function", function: { name, arguments: "{}" } }] });
    const llm = { chat: async () => ({ content: "The rules do not forbid it.", toolCalls: [], finishReason: "stop" }) };
    groundAnswers(llm, { write: plainAnswer, clean: cleanAnswer, today: () => TODAY, things: (words) => desk.thingsIn(words) });
    visitor.messages = [text];
    const facts = { moving_desk: ["website_get_move_plan", await act("get_move_plan", {})], waste_desk: ["website_find_disposal", await act("find_disposal", { item: "mattress" })] };
    const specialist = async (name) => (await llm.chat({ messages: [system, { role: "user", content: "mattress" }, called(facts[name][0]), { role: "tool", content: JSON.stringify(ok(facts[name][1])) }], tools: [{ type: "function", function: { name: facts[name][0] } }] })).content;
    try {
      const chat = [system, user]; await llm.chat({ messages: chat, tools: [] });
      const other = only === "moving_desk" ? "waste_desk" : "moving_desk";
      // The first call of the turn makes the front desk start afresh.
      llm.first = await llm.chat({ messages: chat, tools });
      chat.push(called(only), { role: "tool", content: JSON.stringify({ cruse: 1, text: await specialist(only) }) });
      const more = await llm.chat({ messages: chat, tools });
      assert.deepEqual(more.toolCalls.map((one) => one.function.name), [other], text); assert.equal(JSON.parse(more.toolCalls[0].function.arguments).request, text);
      chat.push({ role: "assistant", content: "", tool_calls: more.toolCalls }, { role: "tool", content: JSON.stringify({ cruse: 2, text: await specialist(other) }) });
      const { content, toolCalls } = await llm.chat({ messages: chat, tools });
      assert.equal(toolCalls.length, 0); assert.doesNotMatch(content, /do not forbid/);
      assert.match(content, i ? /2027년 1월 25일/ : /Jan 25, 2027/); assert.match(content, i ? /1인용 5,000원/ : /single: 5,000 won/); assert.match(content, i ? /화요일부터 금요일/ : /Tuesday to Friday/);
    } finally { visitor.messages = null; }
  }
});
test("a desk that brought nothing back is named", async () => {
  const llm = { chat: async () => ({ content: "Done.", toolCalls: [], finishReason: "stop" }) }, desk = fresh(), tools = [{ type: "function", function: { name: "waste_desk" } }];
  groundAnswers(llm, { write: plainAnswer, clean: cleanAnswer, today: () => TODAY, things: (words) => desk.thingsIn(words) });
  const called = (name) => ({ role: "assistant", content: "", tool_calls: [{ id: name, type: "function", function: { name, arguments: "{}" } }] });
  const { content, toolCalls } = await llm.chat({ messages: [{ role: "system" }, { role: "user", content: TWO[0] }, called("moving_desk"), { role: "tool", content: "stopped" }, called("waste_desk"), { role: "tool", content: JSON.stringify(ok(desk.findDisposal("mattress"))) }], tools });
  visitor.messages = null;
  assert.equal(toolCalls.length, 0); assert.match(content, /Bulky waste[^]*I did not finish the part about moving/);
});
test("a sick child at night: 119 in the visitor's language, and no city number", async () => {
  assert.match(await chat("밤 11시에 아이가 열이 나면 안양에서 문 연 소아과나 약국을 어디서 찾아요?", [], "031-8045-7000"), /^이 사이트는 진료 안내를 하지 않습니다\. 응급이면 119/);
  assert.match(await chat("Which pharmacy is open tonight?", [], "Call the city."), /call 119/);
});
test("전셋집 and 월셋집 are rented homes, and \"can I\" is no can", () => {
  assert.equal(read("1월 4일 월요일에 안양 전셋집으로 이사 가요. 한국 사람이에요.").home, "rents"); assert.equal(read(TWO[1]).home, "rents");
  assert.deepEqual(fresh().thingsIn(TWO[0]), ["furniture"]);
});
