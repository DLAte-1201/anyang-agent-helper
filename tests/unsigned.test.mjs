// "I have not signed the lease yet" says nothing against renting. It was read as "does not rent", and a renter lost the lease tasks.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { homeOf } from "../visitor.js";
import { empty, goOn, play, setToday } from "./play.mjs";

const TALK = {
  en: { who: "I am a Korean citizen.", rent: "I rent.", move: "I moved on December 20.", plan: "Make my checklist.", signed: "I signed the lease on Tuesday, December 22, 2026.",
    open: ["I have not signed the lease yet.", "I haven't signed the lease yet", "I haven’t signed the lease", "I did not sign the lease yet.", "I have not yet signed the lease.", "I still haven't signed my lease.", "We haven't signed the rental contract yet", "I never signed a lease.", "No lease signed yet", "I don't have a lease yet.", "I do not have a rental contract yet", "There is no lease yet.", "The lease is not signed yet.", "The lease has not been signed yet.", "I haven't signed yet.", "not signed yet"] },
  ko: { who: "저는 한국인이에요", rent: "월세예요", move: "12월 20일에 이사했어요", plan: "체크리스트를 만들어 주세요.", signed: "계약한 날은 2026년 12월 22일 화요일이에요.",
    open: ["아직 계약 안 했어요", "계약서에 아직 서명 안 했어요", "아직 임대차계약을 안 했어요", "계약은 아직이에요", "아직 월세 계약 전이에요", "전세 계약은 아직 안 했어요", "계약 안 했어요", "계약서에 서명을 못 했어요", "임대차 계약서 아직 없어요", "아직 계약하지 않았어요"] },
  es: { who: "Soy ciudadano coreano.", rent: "Vivo de alquiler.", move: "Me mudé el 20 de diciembre.", plan: "Haz mi lista.", signed: "Firmé el contrato el martes, 22 de diciembre de 2026.",
    open: ["Todavía no he firmado el contrato.", "Aún no firmé el contrato de alquiler.", "No he firmado el contrato de alquiler todavía.", "Todavía no firmo el contrato de alquiler", "No he firmado todavía", "El contrato de alquiler no está firmado aún.", "Todavía no tengo contrato de alquiler.", "No tengo contrato de alquiler todavía", "Aún sin contrato"] },
};
const today = () => { setToday("2026-12-26"); empty(); };
for (const [lang, t] of Object.entries(TALK)) {
  test(`${lang}: not signed yet is no word against renting`, () => { for (const text of t.open) { assert.notEqual(homeOf([text]), "owns", text); assert.equal(homeOf([t.rent, text]), "rents", text); } });
  test(`${lang}: the list keeps the lease tasks, the day of signing is asked for beside it, and its answer goes into the list`, async () => {
    for (const text of t.open) {
      today(); const chat = [t.who, t.rent, text, t.move, t.plan], reply = await play(chat); assert.equal(desk.move?.date.date, "2026-12-20", text); assert.equal(desk.move.renting, true, text); assert.equal(desk.move.signed || "", "", text);
      assert.ok(desk.tasks.some((task) => task.id === "plan-lease-report"), text); assert.equal(reply.question?.slot, "signed", text); assert.deepEqual(reply.question.options, [], text);
      await goOn([...chat, t.signed]); assert.equal(desk.move.signed, "2026-12-22", text);
    }
  });
}
test("what does say that nobody rents is read as before", () => {
  for (const text of ["I do not rent.", "No lease.", "I have no lease", "I don't have a lease", "without a lease", "I own the flat, I have not signed a lease", "No vivo de alquiler.", "sin contrato", "세를 들어 살지 않아요.", "자가예요", "임대차 신고는 필요없어요"]) assert.equal(homeOf([text]), "owns", text);
});
test("a no to something else beside a signing that was told is no lease unsigned", () => {
  for (const text of ["No I signed the lease on December 4.", "Not the 3rd I signed the lease on the 4th.", "No, I signed the lease on December 4.", "No, firmé el contrato el 4 de diciembre."]) assert.equal(homeOf([text]), homeOf([text.replace(/^No[t]?(?: the 3rd)?,? /, "")]), text);
});
