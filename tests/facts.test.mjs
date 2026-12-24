// The facts as the official pages have them, read on 25 December 2026. One test for each point that was wrong before.
import assert from "node:assert/strict";
import { test } from "node:test";
import { HOLIDAYS, ITEMS, MOVE, SOURCES } from "../data.js";
import { Desk, cityIn, countIn } from "../desk.js";
import { groundAnswers } from "../answers.js";
import { cleanAnswer, plainAnswer } from "../plain.js";
import { question } from "../site.js";
import { ACTIONS } from "../site-actions.js";
import { desk as shared } from "../desk.js";
import { keepsList, visitor, withCount } from "../visitor.js";

const NOW = Date.parse("2026-12-24T03:00:00Z");
const fresh = () => new Desk({ now: () => NOW });
const ok = (result) => ({ status: "succeeded", result });
const say = (thing, ko = false) => plainAnswer([ok(fresh().findDisposal(thing))], ko);
const plan = (moveDate, status, renting = true) => fresh().previewMove({ moveDate, status, renting }).checklist;

test("spray and gas cans: no hole, in both languages", () => {
  for (const thing of ["insecticide spray can", "butane gas can"]) assert.match(say(thing), /Do not make a hole[^]*press the nozzle until nothing comes out[^]*031-8045-5753/);
  assert.match(say("살충제", true), /구멍을 뚫지 마세요[^]*노즐을 눌러/); assert.doesNotMatch(say("부탄가스", true), /구멍을 뚫어/);
});
test("clear PET bottles: label off, pressed, apart from other plastic, and what the two official pages say about the cap", () => {
  assert.match(say("plastic water bottle"), /Take the label off[^]*Press it flat[^]*apart from other plastic[^]*older sorting table says to take the cap off[^]*close the bottle[^]*031-8045-5753/);
  assert.match(say("페트병", true), /라벨을 떼[^]*투명 페트병 수거함/);
  assert.equal(fresh().findDisposal("shampoo bottle").matches[0].id, "plastic-container");
});
test("pesticide bottles go out on their own", () => {
  assert.match(say("pesticide bottle"), /rinse[^]*on its own\. Never mix it with drink bottles/); assert.match(say("농약병", true), /섞이지 않게 따로/);
});
test("broken glass never goes with bottles", () => {
  for (const thing of ["broken glass", "broken wine bottle", "shattered glass jar", "깨진 유리컵", "깨진 소주병"]) assert.equal(fresh().findDisposal(thing).matches[0].id, "broken-glass", thing);
  assert.match(say("broken glass"), /Never put it with glass bottles[^]*Wrap the pieces in newspaper[^]*불연성마대[^]*031-389-5291/);
  assert.equal(fresh().findDisposal("wine bottle").matches[0].id, "glass-bottle");
  assert.equal(withCount("wine bottle", ["I dropped it, now I have a broken green wine bottle"]), "broken wine bottle");
  assert.equal(withCount("fan", ["I have a broken fan"]), "fan");
});
test("metal does not go in the city bag", () => {
  for (const thing of ["metal chopsticks", "stainless steel chopsticks", "쇠젓가락"]) assert.equal(fresh().findDisposal(thing).matches[0].id, "scrap-metal", thing);
  assert.match(say("chopsticks"), /Wooden ones go in the standard city bag[^]*Metal ones are scrap metal/); for (const thing of ["wire hangers", "metal hanger", "coat hanger"]) assert.match(say(thing), /Disposable hangers[^]*city bag[^]*made to be used again, all of metal, is scrap metal/, thing);
});
test("free pickup: screens by inches, other electronics by size and weight, very small things only along", () => {
  assert.match(say("tv"), /31 inches or more: one is enough[^]*30 inches or less[^]*five or more/);
  assert.match(say("microwave"), /150 cm or more, or 12 kg or more: one is enough[^]*five or more[^]*community center/);
  assert.match(say("fridge"), /One item is enough/);
  assert.match(say("5 phones"), /under 50 cm[^]*under 1 kg[^]*do not count toward the five/); assert.doesNotMatch(say("5 phones"), /collected free at your home/);
  assert.match(say("6 printers"), /at least 50 cm[^]*at least 1 kg/);
  assert.equal(countIn("42 inch tv"), null); assert.equal(withCount("tv", ["I have a 42 inch tv"]), "tv");
});
test("free pickup: closed on public holidays and on May 1, and collection days differ", () => {
  for (const thing of ["fridge", "tv", "microwave", "fan", "5 fans"]) { assert.match(say(thing), /on public holidays and on May 1/, thing); assert.match(say(thing, true), /공휴일, 대체공휴일, 5월 1일/, thing); }
  assert.match(say("fridge"), /Collection days depend on the area/);
});
test("gas appliances are not for the electronics pickup", () => {
  for (const thing of ["gas stove", "gas boiler", "가스레인지"]) { const [item] = fresh().findDisposal(thing).matches; assert.equal(item.wayId, "bulky", thing); }
  assert.match(say("gas stove"), /1599-0903, does not take anything that runs on gas or oil/);
});
test("bulky waste: a login comes first, and the price list is linked", () => {
  assert.match(say("sofa"), /1\. Log in on the city's site[^]*key=807[^]*key=2216/); assert.match(say("소파", true), /통합로그인/);
});

test("a last day on a Saturday, Sunday or public holiday moves on", () => {
  const due = (...args) => { const [report] = plan(...args); return [report.due.date, report.movedDate]; };
  assert.deepEqual(due("2027-01-30", "citizen"), ["2027-02-15", "2027-02-13"]);
  assert.deepEqual(due("2027-02-14", "foreigner"), ["2027-03-02", "2027-03-01"]);
  assert.deepEqual(due("2027-01-24", "citizen"), ["2027-02-10", "2027-02-07"]); // Seollal and its substitute day
  assert.deepEqual(due("2027-01-08", "citizen"), ["2027-01-22", ""]);
  assert.match(plan("2027-01-30", "citizen")[0].note, /^Day 14 is Sat, Feb 13, 2027, a weekend day/);
  const text = plainAnswer([ok(fresh().planMove({ moveDate: "2027-01-30", status: "citizen", renting: false }))], true);
  assert.match(text, /2027년 2월 15일\(월\)까지[^]*2027년 2월 13일\(토\)이 쉬는 날/);
});
test("a list saved before gets the moved last day too", () => {
  const old = { version: 3, move: { date: { date: "2027-01-30", label: "" }, status: "citizen", renting: true }, tasks: [{ id: "plan-report", due: { date: "2027-02-13" }, done: true }, { id: "plan-lease" }] };
  const desk = new Desk({ storage: { getItem: () => JSON.stringify(old), setItem() {} }, now: () => NOW });
  assert.equal(desk.tasks[0].due.date, "2027-02-15"); assert.equal(desk.tasks[0].done, true); assert.equal(desk.tasks[1].id, "plan-lease-report");
});
test("the holiday list agrees with the decree and the lunar calendar", () => {
  const lunar = new Intl.DateTimeFormat("en-u-ca-dangi", { month: "numeric", day: "numeric", timeZone: "UTC" }), DAY = 86_400_000;
  const iso = (time) => new Date(time).toISOString().slice(0, 10);
  for (const year of [2027, 2028]) {
    const day = (m, d) => Date.UTC(year, m - 1, d), find = (text) => { for (let t = day(1, 1); ; t += DAY) if (lunar.format(t) === text) return t; };
    const weekend = [day(3, 1), day(5, 1), day(5, 5), find("4/8"), day(7, 17), day(8, 15), day(10, 3), day(10, 9), day(12, 25)], long = ["1/1", "8/15"].flatMap((text) => [-1, 0, 1].map((more) => find(text) + more * DAY));
    const plain = [day(1, 1), day(6, 6)], election = year === 2028 ? [Date.UTC(2028, 3, 12)] : [], all = new Set([...weekend, ...long, ...plain, ...election]);
    const off = (time) => all.has(time) || new Date(time).getUTCDay() === 0, extra = [];
    const twice = (time) => [...weekend, ...long].filter((one) => one === time).length > 1;
    for (const time of new Set([...weekend, ...long])) {
      const weekday = new Date(time).getUTCDay();
      if (!(weekday === 0 || (weekday === 6 && weekend.includes(time)) || twice(time))) continue;
      let next = time + DAY; while (off(next) || new Date(next).getUTCDay() === 6 || extra.includes(next)) next += DAY;
      extra.push(next);
    }
    const expected = [...all, ...extra].filter((time) => new Date(time).getUTCDay() !== 0).map(iso).sort();
    assert.deepEqual([...HOLIDAYS].filter((date) => date.startsWith(String(year))).sort(), expected);
  }
});

test("reporting a move: a signature or a seal, whose ID, and a simple sign-in", () => {
  const text = plainAnswer([ok(fresh().planMove({ moveDate: "2027-01-08", status: "citizen", renting: false }))]);
  assert.match(text, /husband or wife, parents or children yours is enough[^]*a signature or a seal[^]*031-8045-7000[^]*간편인증[^]*공동인증서/);
});
test("foreign residents have 15 days, Koreans with a foreign nationality 14, and both bring proof of residence", () => {
  assert.equal(plan("2027-01-04", "foreigner")[0].due.date, "2027-01-19"); assert.equal(plan("2027-01-04", "overseas")[0].due.date, "2027-01-18");
  for (const status of ["foreigner", "overseas"]) assert.match(plan("2027-01-04", status)[0].note, /a paper that shows you live there, such as the lease/);
  assert.match(plan("2027-01-04", "foreigner")[0].note, /F-4 visa\), you have 14 days, not 15/);
  assert.match(plan("2027-01-04", "overseas")[0].note, /국내거소신고증/);
});
test("the lease stamp: what it protects, from when, and what it costs", () => {
  const stamp = plan("2027-01-04", "citizen").find((task) => task.id === "plan-lease");
  assert.match(stamp.note, /600 won, plus 100 won for every 4 sheets beyond the first 4/);
  assert.match(stamp.note, /ahead of later creditors, not of earlier ones\. That starts the day after you have both moved in and reported the move, if you have the stamp by then\. It does not promise the whole deposit back/);
});
test("the lease report: who, within 30 days of signing, and that it brings the stamp", () => {
  const report = plan("2027-01-04", "citizen").find((task) => task.id === "plan-lease-report");
  assert.match(report.text, /over 60 million won or the monthly rent over 300,000 won/); assert.match(report.when, /within 30 days of signing/); assert.match(report.note, /the fixed-date stamp comes by itself/);
  assert.equal(plan("2027-01-04", "citizen", false).length, 1);
});
test("stations outside the city are named as such, and every source is a known page", () => {
  assert.match(fresh().about().helpsWith.join(), /in and next to Anyang/);
  for (const one of [...ITEMS, ...ITEMS.map((item) => item.fromFive).filter(Boolean), ...Object.values(MOVE)]) for (const id of [one.source, ...(one.also || [])]) assert.ok(SOURCES[id], id);
});

// ---- What the visitor said counts.
async function turn(messages, action, args, answer = false) {
  const asked = [];
  Object.assign(visitor, { messages, declined: "", confirm: async (one) => { asked.push(one); return answer; } });
  try { return { result: await ACTIONS.find((one) => one.name === action).execute(args), asked, clear: question({ action: "clear_checklist", arguments: { expectedVersion: shared.version } }) }; } finally { Object.assign(visitor, { messages: null, confirm: null }); }
}
const later = (days) => new Date(shared.today() + days * 86_400_000).toISOString().slice(0, 10);
const args = (days) => ({ moveDate: later(days), weekday: "not_said", status: "citizen", home: "rents" });

test("do not change my checklist: nothing changes it, not even a yes", async () => {
  shared.planMove({ moveDate: later(5), status: "foreigner", renting: true }); shared.addTask({ text: "own" });
  const before = JSON.stringify(shared.getPlan().checklist), about = `I'm a Korean citizen, I rent and I move on ${later(20)}.`;
  for (const words of ["Do not change my checklist.", "Please don't touch the list. Just plan it here.", "Tell me the deadline without changing my checklist.", "Leave my checklist alone. Plan my move.", "체크리스트는 바꾸지 말고 알려 주세요.", "목록에 넣지 마세요.", "No cambies mi lista."]) {
    for (const messages of [[`${about} ${words}`], [words, about], [words, "ok", "and", "so", "then", about]]) {
      const { result, asked, clear } = await turn(messages, "plan_move", args(20), true);
      assert.equal(result.field, "kept", words); assert.equal(asked.length, 0); assert.match(clear.refusal, /not to change/);
      assert.equal((await turn(messages, "add_checklist_item", { text: "Korean citizen" }, true)).result.field, "kept");
      assert.equal((await turn(messages, "clear_checklist", { expectedVersion: shared.version }, true)).result.field, "kept");
    }
  }
  assert.equal(JSON.stringify(shared.getPlan().checklist), before);
  assert.match(plainAnswer([ok((await turn([`${about} Do not change my checklist.`], "plan_move", args(20))).result)]), /^I left your checklist as it was\.[^]*Do it by/);
  assert.equal(keepsList(["Do not change my checklist.", "Now make my checklist, please."]), false);
  for (const fine of ["Make my checklist.", "I don't know how to make a checklist. Make one for me.", "What is on my checklist?"]) assert.equal(keepsList([fine]), false, fine);
});
test("replacing moving tasks is confirmed, also when the visitor asked for a plan, and own items stay", async () => {
  shared.planMove({ moveDate: later(5), status: "foreigner", renting: true });
  const wish = [`I'm a Korean citizen, I rent and I move on ${later(20)}. Make my checklist.`], before = JSON.stringify(shared.tasks);
  const no = await turn(wish, "plan_move", args(20));
  assert.equal(no.asked.length, 1); assert.match(no.asked[0].title, /Replace/); assert.ok(no.asked[0].items.some((text) => text.startsWith("Goes: "))); assert.equal(JSON.stringify(shared.tasks), before);
  assert.equal((await turn(wish, "plan_move", args(20), true)).result.ok, true); assert.ok(shared.tasks.some((task) => task.text === "own"));
  // The same plan again changes nothing, so there is nothing to ask, and a tick stays.
  shared.setDone("plan-report", true);
  assert.equal((await turn(wish, "plan_move", args(20))).asked.length, 0); assert.equal(shared.tasks[0].done, true);
  shared.clearTasks(shared.version);
});
test("asking what is on the list is no request to change it", async () => {
  const { asked, result } = await turn([`I'm a Korean citizen, I rent and I move on ${later(20)}. What is on my list?`], "plan_move", args(20));
  assert.equal(asked.length, 1); assert.equal(result.field, "declined");
});
test("a question about another city gets no Anyang rules", async () => {
  for (const text of ["I live in Busan. How do I throw away a sofa?", "부산에서 소파는 어떻게 버려요?", "I am moving to Suwon. When do I report it?", "ソウルでソファを捨てたい"]) {
    assert.ok(cityIn(text), text);
    for (const [action, input] of [["find_disposal", { item: "sofa" }], ["get_move_plan", {}], ["plan_move", args(5)]]) {
      const { result } = await turn([text], action, input);
      assert.equal(result.field, "city"); assert.doesNotMatch(plainAnswer([ok(result)]), /key=|14 days|label/); assert.match(plainAnswer([ok(result)]), /110/);
    }
  }
  assert.equal((await turn(["I live in Busan.", "And a mattress?"], "find_disposal", { item: "mattress" })).result.field, "city");
  for (const text of ["I moved here from Seoul. How do I throw away a sofa?", "I live in Anyang, not Busan. A sofa?", "부산에서 이사 왔어요. 소파는요?", "고양이 모래"]) assert.equal(cityIn(text), "", text);
  assert.equal(fresh().findDisposal("sofa in Busan").field, "city");
});
test("German and Japanese words: the lookup says which languages it knows", () => {
  for (const thing of ["geladeira", "ソファ", "Kühlschrank"]) assert.match(fresh().findDisposal(thing).reason, /knows English, Korean and Spanish names/);
});
test("a name in a third language is asked for again in English, and only the second lookup counts", async () => {
  const first = await turn(["Wie entsorge ich einen alten Kühlschrank?"], "find_disposal", { item: "Kühlschrank" }), second = await turn(["Wie entsorge ich einen alten Kühlschrank?"], "find_disposal", { item: "fridge" });
  assert.equal(first.result.retry, true); assert.match(first.result.reason, /again now with the English name/); assert.equal(second.result.matches[0].id, "large-appliance");
  assert.doesNotMatch(plainAnswer([ok(first.result)]), /Call this again/);
  assert.equal((await turn(["How do I throw away wall paint?"], "find_disposal", { item: "wall paint" })).result.retry, undefined);
  const call = { role: "assistant", content: "", tool_calls: [{ id: "c", type: "function", function: { name: "x", arguments: "{}" } }] }, tool = (value) => ({ role: "tool", content: JSON.stringify(value) });
  const llm = { chat: async () => ({ content: "Kühlschrank = large-appliance", toolCalls: [], finishReason: "stop" }) };
  groundAnswers(llm, { write: plainAnswer, clean: cleanAnswer });
  const { content } = await llm.chat({ messages: [{ role: "system" }, { role: "user", content: "Kühlschrank" }, call, tool(ok(first.result)), call, tool(ok(second.result))], tools: [{ type: "function", function: { name: "website_find_disposal" } }] });
  assert.match(content, /One item is enough/); assert.doesNotMatch(content, /no entry/);
});
test("one no is enough: a second try for the same message opens no second dialog", async () => {
  const messages = [`I'm a Korean citizen, I rent and I move on ${later(20)}. When do I report it?`]; let asked = 0;
  Object.assign(visitor, { messages, declined: "", confirm: async () => { asked++; return false; } });
  const act = () => ACTIONS.find((one) => one.name === "plan_move").execute(args(20));
  assert.match((await act()).reason, /Do not try again/); await act(); assert.equal(asked, 1);
  visitor.messages = [...messages, "And now?"]; await act(); assert.equal(asked, 2);
  Object.assign(visitor, { messages: null, confirm: null, declined: "" });
});
