// Every point of the fourth outside check (CODEX-STRICT4.md) as a rule, with other words than the check used. All of them failed on 6618189.
import assert from "node:assert/strict";
import { test } from "node:test";
import { groundAnswers } from "../answers.js";
import { calendarFile } from "../calendar.js";
import { FEES, ITEMS } from "../data.js";
import { Desk, cityIn, desk as shared } from "../desk.js";
import { plainAnswer } from "../plain.js";
import { question } from "../site.js";
import { ACTIONS } from "../site-actions.js";
import { said, visitor } from "../visitor.js";

const NOW = Date.parse("2026-12-25T03:00:00Z"), TODAY = Date.parse("2026-12-25T00:00:00Z");
const fresh = () => new Desk({ now: () => NOW });
const ok = (result) => ({ status: "succeeded", result });
const act = (name, args) => ACTIONS.find((one) => one.name === name).execute(args);
const say = (thing, lang = "en") => plainAnswer([ok(fresh().findDisposal(thing))], lang);
const read = (...messages) => { Object.assign(visitor, { messages, vetoed: 0, declined: "" }); try { return said(TODAY); } finally { visitor.messages = null; } };
const later = (days) => new Date(shared.today() + days * 86_400_000).toISOString().slice(0, 10);
const empty = () => { if (shared.tasks.length) shared.clearTasks(shared.version); };
async function during(messages, answer, run) {
  const asked = [];
  Object.assign(visitor, { messages, declined: "", vetoed: 0, confirm: async (one) => { asked.push(one); return answer; } });
  try { return { result: await run(), asked }; } finally { Object.assign(visitor, { messages: null, confirm: null, declined: "", vetoed: 0 }); }
}
const tools = (...names) => names.map((name) => ({ type: "function", function: { name, parameters: {} } }));
const called = (name) => ({ role: "assistant", content: "", tool_calls: [{ id: name, type: "function", function: { name, arguments: "{}" } }] });
/** The front desk's last word when the model says `claim` and the tools brought `facts`. */
async function front(ask, claim, facts = [], rounds = facts.length) {
  let models = 0;
  const llm = { chat: async (call) => { models++; if (claim instanceof Error) throw claim; return typeof claim === "function" ? claim(call) : { content: claim, toolCalls: [], finishReason: "stop" }; } };
  groundAnswers(llm, { today: () => TODAY });
  const work = Array.from({ length: rounds }, (_, i) => [called(["waste_desk", "moving_desk"][i % 2]), { role: "tool", content: JSON.stringify(facts[i] || { error: "again" }) }]).flat();
  try { const reply = await llm.chat({ messages: [{ role: "system", content: "s" }, { role: "user", content: ask }, ...work], tools: tools("waste_desk", "moving_desk") }); return { ...reply, models }; } finally { visitor.messages = null; }
}
const about = () => ok(shared.about());

test("a topic without data: fixed words with the number, whatever the model says", async () => {
  const claims = ["죄송하지만 출생 후 닷새 안에 신고해요.", "I can confirm you file at the post branch in May.", "Sorry > no details.", "Puedo decirte que se hace en la plaza en una semana.", "저는 한 달 안이라고 알고 있어요.", "Can I say it is at the library?"];
  for (const claim of claims) for (const facts of [[], [about()]]) for (const [ask, number] of [["How is a birth registered and by when?", /no facts about that[^]*031-8045-7000/], ["여권은 어디서 만들어요?", /정보가 없어[^]*031-8045-7000/], ["¿Dónde renuevo mi pasaporte?", /no tiene datos[^]*031-8045-7000/], ["Who is the mayor of this town?", /031-8045-7000/], ["Wo melde ich eine Geburt an?", /031-8045-7000/]]) {
    const { content } = await front(ask, claim, facts);
    assert.match(content, number, ask); assert.ok(!content.includes(claim.slice(0, 18)), `${ask} ${claim}`); assert.doesNotMatch(content, /닷새|post branch|plaza|한 달 안이라고|library| > /);
  }
});
test("a known half and an unknown half: facts for one, the referral for the other", async () => {
  const { content } = await front("How is a birth registered in Anyang? And how do you throw away an old desk?", "Within five days.", [ok(shared.findDisposal("desk"))]);
  assert.match(content, /drawers on one side: 4,000 won/); assert.match(content, /The other part of your question[^]*031-8045-7000/); assert.doesNotMatch(content, /five days/);
});
test("a message in another language gets the checked English text, and the model is asked once", async () => {
  const { content, models } = await front("Wie entsorge ich ein altes Sofa und wo melde ich eine Geburt an?", "Das ist Sperrmüll für die Stadt.", [ok({ ...shared.findDisposal("sofa"), guess: true })]);
  assert.equal(models, 1); assert.match(content, /choose the one that fits/); assert.doesNotMatch(content, /Sperrmüll für die Stadt/);
});
test("the last step is kept for the results, and a failed call does not lose them", async () => {
  const desk = [ok(shared.findDisposal("desk"))], ask = "How do I throw away an old desk?";
  const loop = () => ({ content: "", toolCalls: [{ id: "x", function: { name: "waste_desk", arguments: "{}" } }], finishReason: "tool_calls" });
  const late = await front(ask, loop, desk, 5); assert.equal(late.toolCalls.length, 0); assert.equal(late.models, 0); assert.match(late.content, /4,000 won/);
  assert.equal((await front(ask, loop, desk, 4)).toolCalls.length, 1);
  assert.match((await front(ask, new Error("timeout"), desk)).content, /4,000 won/);
  const none = await front("How do I throw away an old desk?", loop, [], 5); assert.equal(none.toolCalls.length, 0); assert.match(none.content, /I did not finish the part about throwing things away|031-8045-7000/);
});
test("the lease report's last day moves on from a day off, in the answer and in the calendar file", () => {
  for (const [signed, last, nominal] of [["2027-01-07", "2027-02-10", "2027-02-06"], ["2026-12-25", "2027-01-25", "2027-01-24"], ["2027-01-30", "2027-03-02", "2027-03-01"], ["2026-12-22", "2027-01-21", ""]]) {
    const task = fresh().leaseTask(signed); assert.equal(task.due.date, last, signed); assert.equal(task.movedDate, nominal);
    for (const lang of ["en", "ko", "es"]) { const file = calendarFile([task], "citizen", lang, NOW); assert.ok(file.includes(`DTSTART;VALUE=DATE:${last.replaceAll("-", "")}`)); }
  }
  const words = read("I signed the lease on January 7, 2027. When do I report the lease?");
  for (const [lang, day] of [["en", /Wed, Feb 10, 2027/], ["ko", /2027년 2월 10일/], ["es", /10 de febrero de 2027/]]) assert.match(plainAnswer([ok({ ...fresh().getPlan(), leaseCase: fresh().leaseTask("2027-01-07") })], lang, words), day);
});
test("the move report with the lease counts as the lease report, in three languages", () => {
  const plan = [ok(fresh().getPlan())];
  assert.match(plainAnswer(plan), /within those 30 days and hand in the lease or the lease report form with it, that counts/); assert.match(plainAnswer(plan, "ko"), /30일 안에 행정복지센터에서 전입신고를 하면서/); assert.match(plainAnswer(plan, "es"), /dentro de esos 30 días y entregas con ella el contrato/);
});
test("late foreign residents go to the immigration office only, late citizens to the center", () => {
  for (const status of ["foreigner", "overseas"]) {
    const plan = fresh().previewMove({ moveDate: "2026-12-01", status, renting: false }); assert.equal(plan.overdue, true); assert.match(plainAnswer([ok(plan)]), /The last day was/); assert.doesNotMatch(plainAnswer([ok(plan)]), /Do it by/);
    for (const [lang, right, wrong] of [["en", /Report your new address at the immigration office/, /at the community center or/], ["ko", /관할 출입국·외국인관서에 새 주소를 신고/, /행정복지센터나/], ["es", /oficina de inmigración de tu zona/, /en el centro comunitario o/]]) { const text = plainAnswer([ok(plan)], lang); assert.match(text, right); assert.doesNotMatch(text, wrong); }
    assert.match(fresh().previewMove({ moveDate: "2026-12-20", status, renting: false }).checklist[0].text, /community center/);
  }
  assert.match(fresh().previewMove({ moveDate: "2026-12-01", status: "citizen", renting: false }).checklist[0].text, /community center/);
  const saved = { version: 2, move: { date: { date: "2026-12-01" }, status: "foreigner", renting: false }, tasks: [{ id: "plan-report", text: "old" }] };
  assert.match(new Desk({ storage: { getItem: () => JSON.stringify(saved), setItem() {} }, now: () => NOW }).tasks[0].text, /immigration office/);
});

const PRICED = {
  세발자전거: [2000], tricycle: [2000], "아이 세발자전거": [2000], 자전거: [4000], 유아용변기: [2000], 변기: [5000], 돌소파: [20000], "stone sofa": [20000], 아기침대매트리스: [2000], "crib mattress": [2000], 돌침대: [20000, 40000], "bed frame": [5000, 8000], 침대틀: [5000, 8000],
  "silla de coche": [3000], silla: [2000], "cama con colchón": [10000, 15000], colchón: [5000, 8000, 6000], cuna: [3000, 5000], "computer desk": [4000, 5000], "picture frame": [2000], "가죽 소파": [2000, 3000, 4000], "office chair": [2000], 카시트: [3000], "two-seat sofa": [2000, 3000, 4000], "boiler 150 cm": [8000, 10000], "낡은 책상 1개": [4000, 5000], "old wooden desk": [4000, 5000],
};
const UNPRICED = ["sofa bed", "bunk bed", "massage chair", "coffee table", "electric bicycle", "electric wheelchair", "이층침대", "안마의자", "소파베드", "전동휠체어", "king size bed", "퀸 매트리스", "5인용 소파", "four-seat sofa", "boiler 90 cm", "보일러 80cm", "sofá cama", "shoe shelf"];
test("the city's price for the very thing, and no price where nothing surely fits", () => {
  const prices = (thing) => { const { fee } = fresh().findDisposal(thing).matches[0]; return fee?.sure ? fee.lines[0].rows.map((row) => row[3]) : null; };
  for (const [thing, wanted] of Object.entries(PRICED)) assert.deepEqual(prices(thing), wanted, thing);
  for (const thing of UNPRICED) { assert.equal(prices(thing), null, thing); const { ok: known, matches } = fresh().findDisposal(thing); if (known && matches[0].fee) assert.match(say(thing), /I cannot tell for certain which line[^]*031-8045-7000/, thing); }
  for (const fee of FEES) assert.ok(fee.words.every((word) => ITEMS.some((item) => fresh().findDisposal(word).matches?.[0].id === item.id && fresh().findDisposal(word).matches[0].fee?.lines[0].en === fee.en)), fee.en);
  assert.equal(fresh().findDisposal("massage chair").matches[0].wayId, "pickup"); assert.match(say("안마의자", "ko"), /집 밖에 내놓아야/);
  assert.match(say("boiler"), /100 cm or higher, but under 150 cm: 8,000 won; 150 cm or higher: 10,000 won/); assert.match(say("caldera", "es"), /pero menos de 150 cm: 8,000/);
});

// Two persons or two statuses in one message, or one that is denied: the page takes none of them for the visitor's.
const PEOPLE = [
  ["I am Korean with my foreign wife.", null], ["I am a registered foreign resident with my F-4 wife.", null], ["I'm not a Korean citizen or a foreigner.", null], ["I'm a Korean citizen married to a foreigner.", null],
  ["I'm a foreign resident and my Korean husband rents the flat.", null], ["I live with my wife, who is a foreigner. I'm a Korean citizen.", null], ["저는 한국인이고 외국인 아내와 이사해요.", null], ["외국인 남편이랑 살아요. 저는 한국인이에요.", null],
  ["저는 등록외국인이고 한국인 아내가 있어요.", null], ["한국인도 외국인도 아니에요.", null], ["Soy ciudadana coreana y mi esposo extranjero viene conmigo.", null], ["Soy extranjero, casado con una ciudadana coreana.", null], ["No soy ciudadano coreano ni extranjero.", null], ["I have an F-4 card and my roommate is a foreigner.", null], ["No soy coreano ni tengo la F-4.", null],
];
test("two persons, two statuses or a denied one: nobody is assigned", () => { for (const [text, status] of PEOPLE) assert.equal(read(text).status, status, text); });
test("past and present are read from the tense", () => {
  const dates = (text) => read(text).dates;
  for (const [text, date] of [["I moved on September 1.", "2026-09-01"], ["9월 1일에 이사했어요.", "2026-09-01"], ["Me mudé el 1 de septiembre.", "2026-09-01"], ["I moved in on December 20.", "2026-12-20"], ["1월 20일에 이사해요.", "2027-01-20"], ["Me mudo el 3 de enero.", "2027-01-03"]]) assert.deepEqual(dates(text), [date], text);
  for (const [text, days] of [["I move on September 1.", ["2026-09-01", "2027-09-01"]], ["I'm moving on December 20.", ["2026-12-20", "2027-12-20"]]]) assert.deepEqual([dates(text), read(text).askDay], [[], days], text);
  const today = read("I signed the lease today and move January 20."); assert.deepEqual([today.signed, today.dates, today.askDay], ["", [], ["2026-12-25", "2027-01-20"]]);
  const heute = read("오늘 계약했고 1월 20일에 이사해요."); assert.deepEqual([heute.signed, heute.dates, heute.askDay], ["", [], ["2026-12-25", "2027-01-20"]]);
  // Two days in one message: none is chosen, each is offered.
  for (const [text, days] of [["I move Jan 20 and throw out the sofa Jan 9.", ["2027-01-09", "2027-01-20"]], ["What can I do today? I move on January 20.", ["2026-12-25", "2027-01-20"]]]) assert.deepEqual([dates(text), read(text).askDay], [[], days], text); assert.deepEqual(dates("I'm moving today."), ["2026-12-25"]);
});
test("a move long past still gets its answer, and two possible days are asked about", async () => {
  empty();
  const { result } = await during([`I moved in on ${later(-115)}. I'm a registered foreign resident and I own the flat. Where do I report it?`], true, () => act("get_move_plan", {}));
  assert.match(plainAnswer([ok(result)], "en", read("Where do I report it?")), /immigration office of your area/);
  const two = await during(["I'm a Korean citizen, I rent and I move January 7 or 9. Make my checklist."], true, () => act("plan_move", { moveDate: "2027-01-09", weekday: "not_said", status: "citizen", home: "rents" }));
  assert.equal(two.result.ok, false); assert.equal(two.asked.length, 0); assert.equal(shared.tasks.length, 0); assert.match(plainAnswer([ok(two.result)]), /the day you move in/);
});
test("no Anyang rule or price for a place that is not Anyang", () => {
  for (const text of ["sofa in Nanyang", "sofa in london", "I live in Seoul near Anyang. How do I throw away my sofa?", "I live in tokyo. Sofa?", "i live in suwon, sofa fee?", "서울에 사는데 안양 근처예요. 소파는요?", "안양 근처에 살아요. 소파는요?", "Vivo en Seúl, cerca de Anyang. ¿Un sofá?", "I live near Anyang. How do I throw away a desk?"]) assert.ok(cityIn(text), text);
  for (const text of ["I live in Anyang near Seoul. My sofa?", "I live in a villa. Where does a bookcase go?", "I used to live in Seoul, now I live in Anyang. Sofa?", "I live in Seoul and I am moving to Anyang on January 20.", "I live near Anyang station. A sofa?", "소파는 안양에서 어떻게 버려요?", "put it in recycling", "I live in Beomgye. A chair?"]) assert.equal(cityIn(text), "", text);
});
test("a note holds the visitor's words and day only", async () => {
  empty();
  const add = (messages, args, answer = true) => during(messages, answer, () => act("add_checklist_item", args));
  for (const [ask, text, note] of [["Add pay rent to my list", "pay rent 9000", "pay rent"], ["Add call movers", "call movers at Hanjin", "call movers"], ["내 목록에 월세 내기 추가해 줘", "월세 9000원 내기", "월세 내기"]]) { const { result, asked } = await add([ask], { text }); assert.equal(result.checklist[0].text, note); assert.deepEqual(asked[0].items, [note]); empty(); }
  assert.equal(shared.tasks.length, 0);
  const { result, asked } = await add(["Add call movers on Monday"], { text: "call movers", due: "2028-06-12" });
  assert.equal(result.ok, true); assert.notEqual(result.checklist[0].due?.date, "2028-06-12"); assert.equal(asked.length, 1); empty();
  const dated = await add([`Add call the bank on ${later(4)}`], { text: "call the bank", due: later(9) }); assert.equal(dated.result.checklist[0].due.date, later(4)); assert.match(dated.asked[0].items[0], /^call the bank on [\d-]+, by /); empty();
});
test("before every write the page shows where it goes and what it writes", async () => {
  empty();
  const wish = [`I'm a Korean citizen, I rent and I move on ${later(20)}. Make my checklist.`], args = { moveDate: later(20), weekday: "not_said", status: "citizen", home: "rents" };
  const { result, asked } = await during(wish, true, () => act("plan_move", args)); assert.equal(result.ok, true); assert.equal(asked.length, 1);
  assert.match(asked[0].note, /Goes to: the checklist on this page/); assert.match(asked[0].items.join("\n"), /Moving day: [^]*renting[^]*Report your move/); assert.equal(asked[0].asked, true);
  const clear = question({ action: "clear_checklist", arguments: { expectedVersion: shared.version } }); assert.match(clear.note, new RegExp(`checklist on this page[^]*version: ${shared.version}`)); empty();
});
test("after a no nothing is written, and a second no does not wake the first wish", async () => {
  empty();
  const messages = [`I move ${later(40)} instead. Add call movers.`];
  await during(messages, false, async () => {
    assert.equal((await act("add_checklist_item", { text: "call movers" })).field, "declined");
    for (const no of ["No.", "no thanks", "아니요", "No, gracias.", "취소해 주세요"]) { visitor.messages = [...messages, no]; visitor.confirm = async () => true; assert.equal((await act("add_checklist_item", { text: "call movers" })).field, "declined", no); }
    visitor.messages = [...messages, "No.", "And what about bones?"]; assert.equal((await act("add_checklist_item", { text: "call movers" })).ok, false);
    visitor.messages = [...messages, "No.", "Add buy tape"]; assert.equal((await act("add_checklist_item", { text: "buy tape" })).ok, true);
  });
  empty();
});
test("a negated wish is no wish, in three languages", async () => {
  const about = `I'm a Korean citizen, I rent and I move on ${later(20)}.`, plan = { moveDate: later(20), weekday: "not_said", status: "citizen", home: "rents" };
  for (const words of ["No, don't add call movers.", "Don't prepare my checklist.", "Please do not make a plan.", "I don't want a checklist.", "체크리스트는 필요 없어요.", "체크리스트를 작성하지 마세요.", "목록에 올리지 말아 주세요.", "계획을 세우지 마세요.", "No prepares mi lista.", "No me apuntes nada."]) {
    const { result, asked } = await during([`${about} ${words}`], true, async () => [await act("plan_move", plan), await act("add_checklist_item", { text: "call movers" })]);
    assert.deepEqual(result.map((one) => one.ok), [false, false], words); assert.equal(asked.length, 0, words); assert.equal(shared.tasks.length, 0);
  }
});
test("each thing asked for is answered or named, also when the message is about the fee", async () => {
  const plan = ok(shared.getPlan());
  const first = await front("I am a Korean citizen. I move on January 20. What paperwork is due and how much for a desk?", "Done.", [plan]);
  // The moving desk was the first in the list, so the page asks the waste desk.
  assert.ok(first.toolCalls.length === 1 || /desk|throwing/.test(first.content));
  const { content } = await front("How do I throw away a sofa and a microwave?", "Done.", [ok(shared.findDisposal("sofa"))]); assert.match(content, /Sofa[^]*Microwave, dishwasher/);
  assert.doesNotMatch((await front("I have an old sofa and no printer. How do I dispose of it?", "Done.", [ok(shared.findDisposal("sofa"))])).content, /did not look up/);
  for (const [ask, thing] of [["I have five broken small desk fans. How do I throw them away?", "5 desk fans"], ["I have three old phones in a drawer. Can they be collected?", "3 phones"], ["I'm throwing out steel chopsticks.", "steel chopsticks"]]) assert.doesNotMatch((await front(ask, "Done.", [ok(shared.findDisposal(thing))])).content, /did not look up/, ask);
  const lease = { chat: async () => ({ content: "Done.", toolCalls: [], finishReason: "stop" }) };
  groundAnswers(lease, { today: () => TODAY });
  const reply = await lease.chat({ messages: [{ role: "system" }, { role: "user", content: "By when do I report my lease?" }], tools: tools("waste_desk", "moving_desk") }); visitor.messages = null;
  assert.match(reply.content, /within 30 days of signing[^]*the day you signed the lease\.$/);
});
test("the modal can is no can, and two joined things are two answers", () => {
  assert.equal(fresh().findDisposal("What can I recycle?").ok, false); assert.equal(fresh().findDisposal("drink can").matches[0].id, "can");
  for (const [text, ids] of [["건전지와 우유팩", ["battery", "milk-carton"]], ["sofa and fridge", ["furniture", "large-appliance"]], ["pilas y leche", ["battery", "milk-carton"]]]) { const found = fresh().findDisposal(text); assert.deepEqual([found.every, found.matches.map((one) => one.id)], [true, ids], text); }
  const both = say("건전지와 우유팩", "ko"); assert.match(both, /폐전지[^]*종이팩/);
});
test("after a note is added, the moving tasks keep their language", () => {
  const desk = fresh(); desk.planMove({ moveDate: "2027-01-20", status: "foreigner", renting: true }); const added = desk.addTask({ text: "은행 전화" });
  assert.equal(added.move.status, "foreigner"); assert.doesNotMatch(plainAnswer([ok(added)], "ko"), /Report your|Bring/); assert.match(plainAnswer([ok(added)], "es"), /Declara tu nueva dirección/);
});
test("the preparation of an appliance is the same for one and for five, in every language", () => {
  for (const [thing, lang, ink] of [["프린터 5대", "ko", /잉크와 토너/], ["프린터", "ko", /잉크와 토너/], ["cinco impresoras", "es", /tinta y el tóner/], ["impresora", "es", /tinta y el tóner/], ["five printers", "en", /ink and toner/i], ["printer", "en", /ink and toner/i]]) assert.match(say(thing, lang), ink, thing);
  assert.match(say("cinco impresoras", "es"), /Cinco o más se recogen gratis/); assert.match(say("프린터 5대", "ko"), /분해되거나/); assert.match(say("냉장고", "ko"), /분해되거나/);
  for (const [thing, lang] of [["five tablets", "en"], ["태블릿 5대", "ko"], ["cinco tabletas", "es"]]) assert.doesNotMatch(say(thing, lang), /50 cm|50cm|1 kg|1kg/, thing);
});
test("the exceptions stand in Korean too, and the hand-written label is stuck on", () => {
  assert.match(say("플라스틱", "ko"), /장난감은 플라스틱으로 재활용되지 않/); assert.match(say("옷걸이", "ko"), /행거[^]*대형폐기물/); assert.match(say("건전지", "ko"), /자동차 배터리/);
  assert.equal(fresh().findDisposal("자동차 배터리").matches[0].id, "car-battery"); assert.equal(fresh().findDisposal("car battery").matches[0].id, "car-battery"); assert.equal(fresh().findDisposal("plastic toy").matches[0].id, "toy");
  assert.match(say("sofa"), /Stick that sheet on the item[^]*officetels/); assert.match(say("sofá", "es"), /Pega esa hoja[^]*officetels/);
});
test("four facts in fixed words: water bill, old bags, late fine, stamp online", async () => {
  const ask = async (text) => { const { content, models } = await front(text, "Call 031-8045-5610 within five days."); assert.equal(models, 0, text); assert.doesNotMatch(content, /5610|five days/); return content; };
  assert.match(await ask("Who settles my last water bill when I move out?"), /031-8045-2445 or 031-8045-2446/); assert.match(await ask("이사할 때 수도요금은 어떻게 정산해요?"), /수도요금팀 031-8045-2445/); assert.match(await ask("¿Cómo liquido la factura del agua al mudarme?"), /031-8045-2445/);
  assert.match(await ask("Can I use my city bags from Seoul?"), /sticker for new residents[^]*within 1 month/); assert.match(await ask("I moved from Suwon to Anyang yesterday. Can I still use my old bags, and who do I call about the water bill?"), /named Suwon[^]*110[^]*sticker for new residents/); assert.match(await ask("Is it true that the late fee for foreigners is 300,000 won?"), /^Which report is late\?/); assert.match(await ask("서울에서 쓰던 종량제봉투 써도 돼요?"), /인증스티커[^]*1개월/);
  const fine = await ask("I'm a registered foreign resident. What is the fine if I report my address late?"); assert.match(fine, /15 days[^]*벌금\) of up to 1,000,000 won[^]*immigration office/); assert.doesNotMatch(fine, /50,000|과태료|100,000 to/);
  assert.match(await ask("I'm a Korean citizen. Is there a fine for a late moving report?"), /up to 50,000 won \(과태료\)/); const all = await ask("전입신고가 늦으면 과태료가 있어요?"); assert.match(all, /100만원 이하의 벌금[^]*5만원 이하/);
  assert.match(await ask("Can I get the fixed-date stamp online?"), /www\.iros\.go\.kr/);
  for (const text of ["I use city bags. Where do I buy them?", "Where do bones go? In which bag?"]) assert.doesNotMatch((await front(text, "x")).content, /new residents/);
});
