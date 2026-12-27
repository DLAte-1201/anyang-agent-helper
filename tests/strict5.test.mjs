// Every point of the fifth outside check (CODEX-STRICT5.md), with its own words and with others. The careless model of
// play.mjs calls every desk and looks up the wrong thing.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { calendarFile } from "../calendar.js";
import { HOLIDAYS, HOLIDAY_SPAN } from "../data.js";
import { Desk, desk } from "../desk.js";
import { plainAnswer } from "../plain.js";
import { asksBack, empty, play, setToday } from "./play.mjs";
import { SAY } from "../visitor.js";

const say = async (messages, more) => { setToday("2026-12-25"); empty(); return play(messages, more); };
const text = async (...messages) => (await say(messages)).content;
const NOW = Date.parse("2026-12-25T03:00:00Z"), at = (date) => () => Date.parse(`${date}T03:00:00Z`);

test("a fine belongs to its report", async () => {
  for (const [ask, right, wrong] of [
    ["저는 한국인입니다. 임대차계약 신고가 늦으면 과태료가 얼마인가요?", /2만원에서 30만원/, /5만원 이하/], ["I am a registered foreigner. What is the fine for a late lease report?", /20,000 to 300,000 won/, /criminal|50,000/],
    ["I am a registered foreigner. What is the fine for reporting a birth late?", /no facts about that[^]*7000/, /1,000,000|15 days/], ["혼인신고가 늦으면 과태료가 얼마예요?", /정보가 없어/, /만원/], ["Soy coreano. ¿Qué multa hay por declarar tarde un nacimiento?", /no tiene datos/, /wones/],
  ]) { const content = await text(ask); assert.match(content, right, ask); assert.doesNotMatch(content, wrong, ask); }
  const open = await say("What is the fine for a late report?"); assert.equal(open.question.options.length, 3);
  assert.match(await text("I am a Korean citizen. What is the fine for a late report?", open.question.options[0]), /up to 50,000 won/);
  assert.match(await text("I am a Korean citizen. What is the fine for a late report?", open.question.options[1]), /20,000 to 300,000 won/);
  assert.match(await text("I am a Korean citizen. What is the fine for a late report?", open.question.options[2]), /no facts/);
});
test("each person has their own rule, and someone who is not registered has none", async () => {
  const family = await text("저는 등록외국인이고 아들은 F-4입니다. 1월 20일에 이사해요. 전입신고 언제까지?", "이사하는 날은 2027년 1월 20일 수요일이에요."); assert.match(family, /등록외국인[^\n]*마지막 날은 2027년 2월 4일[^]*F-4[^\n]*마지막 날은 2027년 2월 3일[^]*대한민국 국민[^]*1345/); assert.doesNotMatch(family, /아들/);
  assert.match(await text("저는 등록외국인이고 아들은 F-4입니다. 제 체류지 변경 신고가 늦으면 벌금이 있나요?"), /등록외국인[^]*100만원 이하의 벌금[^]*F-4/);
  const visit = await say("I have a C-3 visa. I am not registered. I move on Jan 20. I rent. Make a checklist."); assert.match(visit.content, /no registration:\*\* this site has no last day[^]*1345/); assert.equal(visit.question, null); assert.equal(visit.tasks.length, 0); assert.equal(visit.dialogs.length, 0);
});
test("the holiday list is the official one for the whole span, and no day is worked out beyond it", () => {
  const official = Object.keys(JSON.parse(readFileSync(new URL("official-holidays.json", import.meta.url), "utf8")).days).filter((date) => date >= HOLIDAY_SPAN[0] && date <= HOLIDAY_SPAN[1] && new Date(date).getUTCDay());
  assert.deepEqual([...HOLIDAYS].sort(), official.sort());
  const now = at("2026-12-25"); for (const [status, day, due] of [["citizen", "2026-09-10", "2026-09-28"], ["foreigner", "2026-09-10", "2026-09-28"], ["citizen", "2026-04-17", "2026-05-04"], ["citizen", "2026-07-03", "2026-07-20"]]) assert.equal(new Desk({ now }).previewMove({ moveDate: day, status, renting: false, past: true }).checklist[0].due.date, due, day);
  assert.equal(new Desk({ now }).leaseTask("2026-08-25").due.date, "2026-09-28");
  // Every day the page accepts, in every month of the contest and a year after it.
  for (const today of ["2026-12-25", "2027-01-18", "2027-11-30"]) { const own = new Desk({ now: at(today) }); for (let more = -365; more <= 365; more++) { const day = new Date(Date.parse(today) + more * 86_400_000).toISOString().slice(0, 10), plan = own.previewMove({ moveDate: day, status: "foreigner", renting: true, signed: day, past: true }); assert.ok(plan.ok && plan.checklist[1].due, day); } }
  assert.equal(new Desk({ now: at("2028-12-20") }).previewMove({ moveDate: "2028-12-25", status: "citizen", renting: false }).ok, false);
  // A lease from long ago gets no last day and does not keep the list of the move away.
  const old = new Desk({ now }).previewMove({ moveDate: "2027-01-08", status: "citizen", renting: true, signed: "2020-01-01" }); assert.deepEqual([old.ok, old.checklist[0].due.date, old.checklist[1].due, old.checklist[1].far], [true, "2027-01-22", null, true]);
  assert.equal(new Desk({ now }).previewMove({ moveDate: "2027-01-08", status: "citizen", renting: true, signed: "2026-02-30" }).field, "signed");
});
test("a list left open is read with today's date, also when it is loaded and exported", () => {
  let now = at("2026-12-25"); const box = new Map(), storage = { getItem: (key) => box.get(key) ?? null, setItem: (key, value) => box.set(key, value) }, own = new Desk({ storage, now: () => now() });
  own.planMove({ moveDate: "2026-12-10", status: "foreigner", renting: false }); assert.match(own.getPlan().checklist[0].text, /community center/);
  now = at("2026-12-29"); for (const one of [own, new Desk({ storage, now: () => now() })]) { const [task] = one.getPlan().checklist; assert.equal(task.late, true); assert.doesNotMatch(task.text, /community center/); assert.match(calendarFile(one.getPlan().checklist, "foreigner", "en", NOW).replace(/\r\n /g, ""), /The last day has passed/); }
  assert.match(plainAnswer([{ result: { ...own.getPlan(), rules: undefined } }]), /The last day was Mon, Dec 28, 2026/);
});
test("the visitor's own words stay with the price", async () => {
  for (const [ask, sum] of [["돌소파 버릴 때 얼마예요?", "20,000원"], ["How much to throw away a stone bed?", "20,000 won"], ["¿Cuánto cuesta tirar una silla de coche?", "3,000 wones"], ["세발자전거 버릴 때 얼마예요?", "2,000원"], ["유아용 변기 버릴 때 얼마예요?", "2,000원"]]) { const content = await text(ask); assert.ok(content.includes(sum), ask); assert.doesNotMatch(content, /cannot tell for certain|확실하지 않습니다|No puedo saber/, ask); }
  for (const [ask, both] of [["아이 변기 버리는데 얼마예요?", /어느 줄에 해당하는지 확실하지 않습니다[^]*양변기: 5,000원[^]*유아용 변기: 2,000원/], ["How much is it to throw away a child toilet?", /cannot tell for certain[^]*5,000 won[^]*2,000 won/], ["¿Cuánto cuesta tirar un inodoro infantil?", /No puedo saber[^]*5,000 wones[^]*2,000 wones/]]) assert.match(await text(ask), both, ask);
  for (const thing of ["아이 변기", "child toilet", "inodoro infantil"]) assert.equal(new Desk().findDisposal(thing).matches[0].fee.sure, false, thing);
  const two = await text("How much for a sofa and a desk?"); assert.match(two, /\*\*Sofa\*\*[^]*\*\*Desk\*\*/);
});
test("another town gets no price and no steps of Anyang", async () => {
  for (const ask of ["¿Cuánto cuesta tirar un sofá en madrid?", "How do I throw away a sofa in lisbon?"]) { const content = await text(ask); assert.match(content, /Madrid|Lisbon/, ask); assert.doesNotMatch(content, /110|\d,000|key=|031-8045/, ask); }
  for (const ask of ["How do I dispose of a sofa in Seoul before I move to Anyang?", "Can I use my old Seoul bags in Suwon?", "서울에서 소파 버리는 데 얼마예요?"]) { const content = await text(ask); assert.match(content, /110/, ask); assert.doesNotMatch(content, /\d,000|key=|031-8045/, ask); }
  const open = await say("I am moving from Seoul to Anyang on January 9. How much is it to throw away my sofa?"); assert.equal(open.question.slot, "town"); assert.doesNotMatch(open.content, /won/);
  assert.match(await text("I am moving from Seoul to Anyang on January 9. How much is it to throw away my sofa?", "Yes, in Anyang."), /2,000 won/); assert.match(await text("I am moving from Seoul to Anyang on January 9. How much is it to throw away my sofa?", "No, not in Anyang."), /110/);
});
test("two days, or a weekday that does not fit, are asked back, and the date box settles it", async () => {
  for (const [ask, lang] of [["저는 한국인이고 월세예요. 1월 7일이나 9일에 이사할 거예요. 체크리스트를 만들어 주세요.", "ko"], ["Soy ciudadano coreano, vivo de alquiler. Me mudo el 7 o el 9 de enero. Haz mi lista.", "es"], ["I am a Korean citizen, I rent and I move Wednesday January 9 2027. Make my checklist.", "en"]]) {
    const open = await say(ask); assert.equal(open.tasks.length, 0, ask); assert.equal(open.question.slot, "moveDay"); assert.deepEqual(open.question.options, []);
    const sure = await say([ask, SAY.moveDay("2027-01-09", lang)]); assert.equal(sure.tasks.find((task) => task.id === "plan-report").due.date, "2027-01-25", ask); assert.equal(sure.dialogs.length, 1);
  }
  for (const ask of ["저는 한국인이에요. 이사한 지 20일 됐어요. 언제까지 신고해요?", "Soy coreano. Me mudé hace 20 días. ¿Cuándo tengo que declararlo?"]) { const { question } = await say(ask); assert.equal(question.slot, "moveDay"); assert.deepEqual(question.options, []); }
});
test("each changed plan shows its preview with every input, and the same plan again asks nothing", async () => {
  setToday("2026-12-25"); empty(); const ask = (more) => { const [move, signed] = more.split(". "); return play([SAY.signed(signed.includes("7,") ? "2027-01-07" : "2027-01-08", "en"), `I am Korean. I rent. ${move}. Make a checklist.`]); };
  const first = await ask("I move January 9. I signed the lease on January 7, 2027."); assert.match(first.dialogs[0].items.join("\n"), /Moving day: Sat, Jan 9[^]*Contract date of the lease: Thu, Jan 7/);
  for (const more of ["I move January 10. I signed the lease on January 7, 2027.", "I move January 11. I signed the lease on January 7, 2027.", "I move January 11. I signed the lease on January 8, 2027."]) assert.equal((await ask(more)).dialogs.length, 1, more);
  const old = await play("I am Korean. I signed my lease on January 7. When do I report the lease?"); assert.equal(old.question.slot, "signed"); assert.deepEqual(old.question.options, []);
  const { version } = desk, again = await ask("I move January 11. I signed the lease on January 8, 2027."); assert.equal(again.dialogs.length, 0); assert.equal(desk.version, version);
  const no = await play("I am Korean. I own my home. I move January 12. Make a checklist.", { answer: false }); assert.equal(no.dialogs.length, 1); assert.equal(desk.move.date.date, "2027-01-11"); empty();
});
test("a wish for the list is kept whole", async () => {
  for (const [ask, note, due] of [["I move Jan 9. Add pay rent Jan 5", "pay rent Jan 5", "2027-01-05"], ["Add pay rent on Monday", "pay rent on Monday"], ["Add pay 9000 to Kim and 2000 to Lee", "pay 9000 to Kim and 2000 to Lee"], ["Add do not call movers", "do not call movers"], ["Do not add milk, add bread instead", "bread"], ["Add pay water bill to my checklist", "pay water bill"], ["No añadas leche, añade pan a mi lista", "pan"]]) { const { tasks, dialogs } = await say(ask); assert.deepEqual(tasks.map((task) => [task.text, task.due?.date]), [[note, due]], ask); assert.equal(dialogs.length, 1); }
  const none = await say("목록에 월세 내기 추가 안 해도 돼"); assert.equal(none.dialogs.length, 0); assert.match(none.content, /바꾸지 않았습니다/);
  const foreign = await say("Füge Milch kaufen zu meiner Liste hinzu"); assert.equal(foreign.tasks.length, 0);
});
test("both halves of a lease question, and the passport question by the law", async () => {
  assert.match(await text("I signed a lease on January 7. Can I file without my landlord and get a fixed date online?"), /iros\.go\.kr[^]*One of you can do it alone with the signed lease/);
  for (const [ask, right] of [["Do I need my passport to report my new address?", /Article 36[^]*bring the residence card/], ["새 주소를 신고할 때 여권이 필요해요?", /외국인등록증을 제출하여야/], ["¿Necesito el pasaporte para declarar mi nueva dirección?", /artículo 36/]]) assert.match(await text(ask), right, ask);
  assert.match(await text("국민기초생활보장 수급자인 세입자입니다. 주민센터에서 확정일자 수수료 얼마예요?"), /600원[^]*면제받을 수 있습니다/);
});
test("a question that names no thing is asked for the thing", async () => { for (const ask of ["What can residents recycle?", "Can anyone recycle here?", "Which things can go in recycling?"]) { const { content, question } = await say(ask); assert.equal(question.slot, "thing", ask); assert.doesNotMatch(content, /Press it flat/); } });
test("the calendar's title carries the condition", () => { for (const [lang, title] of [["en", /SUMMARY:Last day: report the lease \(주택임대차신고\)\\, if the deposit is over 60 million won or the monthly rent over 300\\,000 won/], ["ko", /SUMMARY:마지막 날: 주택임대차신고\(보증금 6천만원 또는 월세 30만원을 넘을 때만\)/], ["es", /SUMMARY:Último día: declarar el contrato de alquiler[^]*si el depósito pasa/]]) assert.match(calendarFile([new Desk({ now: () => NOW }).leaseTask("2027-01-07")], "citizen", lang, NOW).replace(/\r\n /g, ""), title); });
test("in another language nothing of the model is shown", async () => { const { content } = await say("Wie entsorge ich ein Sofa?"); assert.match(content, /^\*\*For homes and things in Anyang[^\n]*\n\nI read English, Korean and Spanish only/); assert.doesNotMatch(content, /post office|9,999/); });
