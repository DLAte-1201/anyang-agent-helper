import assert from "node:assert/strict";
import { test } from "node:test";
import { MOVE, TOPICS } from "../data.js";
import { calendarFile } from "../calendar.js";
import { desk } from "../desk.js";
import { taskText } from "../plain.js";
import { into } from "../tongue-speak.js";
import { TASKS_ES } from "../spanish.js";
import { OWN_TEXTS, empty, play, setToday } from "./play.mjs";

const lease = { en: `${MOVE.leaseReport.when}. ${MOVE.leaseReport.bring}`, ko: taskText({ id: "plan-lease-report" }, "", "ko").text, es: TASKS_ES.leaseReport }, citizen = { en: MOVE.citizen.bring, ko: taskText({ id: "plan-report" }, "citizen", "ko").text, es: TASKS_ES.citizen };
test("the written lease goes in with the move; the report form only where none was written", () => {
  assert.match(lease.en, /hand in the lease with it[^]*form does instead of the lease only when no written lease was made/); assert.match(lease.ko, /계약서를 쓰지 않은 경우에만 임대차신고서/); assert.match(lease.es, /solo sustituye al contrato si no se hizo uno por escrito/);
  for (const text of Object.values(lease)) assert.doesNotMatch(text, /the lease or the lease report form|임대차계약서나 임대차신고서|el contrato o el formulario/);
});
test("the 30 days run from the contract date, in the rule, the fields, the list and the calendar file", () => {
  assert.match(lease.en, /30 days of the contract date \(계약일\)[^]*even if you signed later/); assert.match(lease.ko, /계약일부터 30일[^]*서명을 나중에/); assert.match(lease.es, /fecha del contrato \(계약일\)[^]*aunque hayas firmado después/);
  setToday("2026-12-27"); empty(); desk.planMove({ moveDate: "2026-12-28", status: "citizen", renting: true, signed: "2026-12-02" }); const plan = desk.getPlan(), task = plan.checklist.find((one) => one.id === "plan-lease-report");
  assert.equal(task.due.date, "2027-01-04", "January 1 is a holiday, then a weekend"); assert.match(task.note, /Counted from the contract date, Wed, Dec 2, 2026/); assert.match(calendarFile(plan.checklist, "citizen").replace(/\r\n /g, ""), /counted from the contract date\\, Wed\\, Dec 2\\, 2026/);
  assert.doesNotMatch(JSON.stringify(plan.checklist) + calendarFile(plan.checklist, "citizen"), /from the day you signed/);
});
test("a state or public body that is a party reports the lease itself, and its cancellation", () => {
  for (const [lang, test] of [["en", /state or a public body, that body reports it/], ["ko", /국가나 공공기관이면 그 기관이 신고합니다/], ["es", /Estado o un organismo público, lo declara ese organismo/]]) { assert.match(lease[lang], test); assert.match(TOPICS.leasecancel[lang], test); }
});
test("a Korean registered as living or staying abroad goes to the center", () => { for (const text of Object.values(citizen)) assert.match(text, /재외국민[^]*해외체류자/); assert.match(citizen.en, /has to go to the center/); });
test("a television of 31 inches or more is taken singly, a smaller one among five", () => { for (const lang of ["en", "ko", "es"]) assert.match(TOPICS.movewaste[lang], /31[^]*30[^]*(?:five|5개|cinco)/); });
test("Chinese and Vietnamese carry the same corrections", () => {
  for (const tongue of ["zh-Hans", "zh-Hant", "vi"]) { const text = into(MOVE.leaseReport.bring, tongue, undefined, OWN_TEXTS); assert.match(text, /书面合同|書面契約|bằng văn bản/); assert.match(text, /公共机构|公共機構|tổ chức công/); assert.match(into(MOVE.leaseReport.when, tongue, undefined, OWN_TEXTS), /계약일/); assert.match(into(MOVE.citizen.bring, tongue, undefined, OWN_TEXTS), /재외국민/); }
});
test("a sum of a million in Spanish still counts as one of Anyang", async () => {
  setToday("2026-12-26"); empty(); const { content } = await play(["Soy extranjero registrado. ¿Qué multa hay si declaro tarde la mudanza?"]); assert.match(content, /1,000,000 de wones/); assert.match(content, /^\*\*(?:Para casas y cosas en Anyang|Solo para Anyang)/);
});
