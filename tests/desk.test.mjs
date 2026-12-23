import assert from "node:assert/strict";
import { test } from "node:test";
import { ITEMS } from "../data.js";
import { Desk } from "../desk.js";
import { ACTIONS } from "../site-actions.js";
import { question } from "../site.js";
import { desk as shared } from "../desk.js";

const NOW = Date.parse("2026-12-22T03:00:00Z");
const fresh = (at = NOW) => new Desk({ now: () => at });
const best = (text) => fresh().findDisposal(text).matches?.[0].id;

test("finds what people really type, in both languages", () => {
  const cases = {
    "old sofa": "furniture", 소파: "furniture", "큰 냉장고": "large-appliance", fridge: "large-appliance", laptop: "small-appliance",
    "plastic bottles": "pet-bottle", 페트병: "pet-bottle", "milk carton": "milk-carton", "chicken bones": "bones", "beer bottle": "glass-bottle",
    "beer cans": "can", 이불: "bedding", "tea bags": "bones", "plastic bag": "plastic-bag", 건전지: "battery", "cardboard boxes": "cardboard", 유리병: "glass-bottle",
    "washing machine": "large-appliance", "spray can": "gas-can", kimchi: "food", mirror: "mirror",
  };
  for (const [text, id] of Object.entries(cases)) assert.equal(best(text), id, text);
});
test("every item can be found by its own names", () => {
  for (const item of ITEMS) for (const word of item.words) {
    const ids = fresh().findDisposal(word).matches?.map((one) => one.id) || [];
    assert.ok(ids.includes(item.id), `${item.id}: ${word}`);
  }
});
test("says so when it has no entry", () => {
  for (const text of ["uranium", "scanner", "", "   "]) assert.equal(fresh().findDisposal(text).ok, false, text);
});
test("rides: direct, with a change, both ways, and refusals", () => {
  const change = fresh().planRoute("anyang", "beomgye");
  assert.deepEqual(change.rides.map((r) => [r.line, r.direction, r.stops]), [[1, "toward Suwon", 2], [4, "toward Sadang and Seoul", 1]]);
  assert.equal(change.change.en, "Geumjeong");
  assert.equal(change.stops, 3);
  const back = fresh().planRoute("beomgye", "anyang");
  assert.deepEqual(back.rides.map((r) => [r.line, r.direction, r.stops]), [[4, "toward Oido", 1], [1, "toward Seoul", 2]]);
  assert.deepEqual(fresh().planRoute("indeogwon", "beomgye").rides.map((r) => [r.line, r.stops]), [[4, 2]]);
  assert.equal(fresh().planRoute("geumjeong", "seoksu").rides.length, 1);
  assert.equal(fresh().planRoute("anyang", "anyang").ok, false);
  assert.equal(fresh().planRoute("anyang", "gangnam").field, "to");
});
test("today is the date in Korea", () => {
  assert.equal(fresh(Date.parse("2026-12-22T14:59:00Z")).getPlan().today.date, "2026-12-22");
  assert.equal(fresh(Date.parse("2026-12-22T15:01:00Z")).getPlan().today.date, "2026-12-23");
});
test("move deadlines: 14 days for citizens, 15 for registered foreign residents", () => {
  const desk = fresh();
  const foreign = desk.planMove({ moveDate: "2027-01-01", status: "foreigner", renting: true });
  assert.deepEqual(foreign.checklist.map((task) => task.due.date), ["2027-01-16", "2027-01-16"]);
  const citizen = desk.planMove({ moveDate: "2027-01-01", status: "citizen", renting: false });
  assert.deepEqual(citizen.checklist.map((task) => task.due.label), ["Fri, Jan 15, 2027"]);
  assert.equal(desk.planMove({ moveDate: "2026-12-08", status: "citizen", renting: false }).overdue, false);
  assert.equal(desk.planMove({ moveDate: "2026-12-07", status: "citizen", renting: false }).overdue, true);
});
test("a new plan keeps the visitor's own items, and refusals change nothing", () => {
  const desk = fresh();
  desk.addTask({ text: "  buy   bin bags ", due: "2026-12-24" });
  desk.planMove({ moveDate: "2027-01-01", status: "citizen", renting: true });
  assert.deepEqual(desk.tasks.map((task) => task.id), ["plan-report", "plan-lease", "own-1"]);
  assert.equal(desk.tasks[2].text, "buy bin bags");
  const before = JSON.stringify(desk.getPlan());
  for (const bad of [{ moveDate: "2027-02-30" }, { moveDate: "2028-01-01" }, { moveDate: "next Friday" }, { status: "tourist" }, { renting: "yes" }]) {
    assert.equal(desk.planMove({ moveDate: "2027-01-01", status: "citizen", renting: true, ...bad }).ok, false);
  }
  assert.equal(desk.addTask({ text: " " }).ok, false);
  assert.equal(desk.addTask({ text: "x".repeat(121) }).ok, false);
  assert.equal(desk.addTask({ text: "ok", due: "tomorrow" }).ok, false);
  assert.equal(JSON.stringify(desk.getPlan()), before);
});
test("clearing needs the current version", () => {
  const desk = fresh();
  assert.equal(desk.clearTasks(0).ok, false);
  desk.addTask({ text: "one" });
  desk.addTask({ text: "two" });
  assert.equal(desk.clearTasks(1).ok, false);
  assert.equal(desk.clearTasks(3).ok, false);
  assert.equal(desk.tasks.length, 2);
  assert.equal(desk.clearTasks(2).removed, 2);
  assert.equal(desk.tasks.length, 0);
});
test("the assistant's plan refuses guesses and a date on the wrong weekday", () => {
  const plan = ACTIONS.find((action) => action.name === "plan_move").execute;
  const good = { moveDate: shared.getPlan().comingDays[2].date, weekday: "not_said", status: "foreigner", home: "rents" };
  const before = shared.version;
  assert.match(plan({ ...good, status: "not_said", home: "not_said" }).reason, /citizen.*renting/);
  assert.equal(plan({ ...good, home: "not_said" }).ok, false);
  const day = shared.getPlan().comingDays[2].label.slice(0, 3);
  const wrong = day === "Fri" ? "Mon" : "Fri";
  assert.match(plan({ ...good, weekday: wrong }).reason, /The next ones are \d{4}-\d\d-\d\d and \d{4}/);
  assert.equal(shared.version, before);
  assert.equal(plan({ ...good, weekday: day }).checklist.length, 2);
  assert.equal(plan({ ...good, home: "owns" }).checklist.length, 1);
  shared.clearTasks(shared.version);
});
test("the assistant can plan any date up to a year ahead, not only the days it is shown", () => {
  const plan = ACTIONS.find((action) => action.name === "plan_move");
  const last = Date.parse(shared.getPlan().comingDays.at(-1).date);
  for (const more of [2, 60, 300]) {
    const moveDate = new Date(last + more * 86_400_000).toISOString().slice(0, 10);
    assert.equal(plan.execute({ moveDate, weekday: "not_said", status: "foreigner", home: "rents" }).ok, true, moveDate);
  }
  assert.match(plan.inputSchema.properties.moveDate.description, /not a limit/);
  shared.clearTasks(shared.version);
});

test("a date read as this year, but long past, is refused with next year's date", () => {
  const plan = ACTIONS.find((action) => action.name === "plan_move");
  const past = new Date(Date.parse(shared.getPlan().today.date) - 200 * 86_400_000).toISOString().slice(0, 10);
  const later = `${Number(past.slice(0, 4)) + 1}${past.slice(4)}`;
  const refused = plan.execute({ moveDate: past, weekday: "not_said", status: "foreigner", home: "rents" });
  assert.equal(refused.ok, false);
  assert.ok(refused.reason.includes(`moveDate ${later}`), refused.reason);
  assert.equal(shared.getPlan().checklist.length, 0);
  assert.equal(shared.nextYearIfPast("2020-01-01"), null);
  assert.equal(shared.nextYearIfPast(shared.getPlan().today.date), null);
});

test("the list survives a reload and a damaged save", () => {
  const box = new Map();
  const storage = { getItem: (key) => box.get(key) ?? null, setItem: (key, value) => box.set(key, value) };
  new Desk({ storage, now: () => NOW }).addTask({ text: "one" });
  assert.equal(new Desk({ storage, now: () => NOW }).tasks[0].text, "one");
  box.set([...box.keys()][0], "{broken");
  assert.equal(new Desk({ storage, now: () => NOW }).tasks.length, 0);
});
test("the dialog lists what will go, and a stale request opens none", () => {
  shared.addTask({ text: "one" });
  const ask = (expectedVersion) => question({ action: "clear_checklist", arguments: { expectedVersion } });
  assert.deepEqual(ask(shared.version).items, ["one"]);
  assert.ok(ask(shared.version - 1).refusal);
  assert.equal(question({ action: "other", arguments: {} }), null);
});
