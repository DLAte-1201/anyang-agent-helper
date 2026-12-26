// The sixth outside check: its 450 messages, 325 of our own written before the repair and 121 written after it, each with
// the facts its answer has to hold (grade.mjs). Then the probes of its report one by one: persons, towns, days, a typed no,
// what is saved is what was shown.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { desk } from "../desk.js";
import { ACTIONS, clearLines } from "../site-actions.js";
import { question, review } from "../site.js";
import { languageOf, statusIn, visitor } from "../visitor.js";
import { grade } from "./grade.mjs";
import { asksBack, empty, play, setToday } from "./play.mjs";

const TODAY = "2026-12-26", say = async (messages, more) => { setToday(TODAY); empty(); return play(messages, more); };
for (const [name, file, least] of [["the 450 messages of the sixth check", "strict6-messages.txt", 340], ["325 of our own, written before the repair", "own6-messages.txt", 232], ["121 more, written after it", "after6-messages.txt", 82]]) test(`${name}: none wrong, and the everyday ones are answered`, async () => {
  const all = { right: 0, asked: 0, referred: 0, wrong: 0 }, plain = { right: 0, all: 0 }, bad = [];
  for (const line of readFileSync(new URL(file, import.meta.url), "utf8").trim().split(/\r?\n/)) {
    const [kind, want, text] = line.split("\t"), [mark, why] = grade(want, await say(text.split(" >> ")), text.includes(" >> "));
    all[mark]++; if (kind === "p") { plain.all++; if (mark === "right") plain.right++; } if (mark === "wrong") bad.push(`${text} | ${want} | ${why}`);
  }
  if (process.env.COUNT) console.log(JSON.stringify({ file, ...all, plain }));
  assert.deepEqual(bad, []); assert.ok(all.right >= least, JSON.stringify(all)); assert.ok(plain.right / plain.all > 0.8, JSON.stringify(plain));
});

const HEAD = /Who reports a move|이사 신고는 누가|Quién declara la mudanza/;
test("more than one person or status, or an uncertain one: nobody is assigned, and the rules stand by status", async () => {
  for (const [text, days] of [["저는 등록외국인 남편은 F4 거소증이에요 저만 이사하면 며칠?"], ["남편만 한국인 저는 비자가 아직 안나왔어요 제가 이사 신고 언제까지"], ["전 외국인등록증 애는 국내거소증 같이 1월20일 이사하면 각각 기한?", ["2027년 2월 4일", "2027년 2월 3일"]], ["Registered foreigner here. Wife F-4. Fine for my late address change?"], ["Tengo tarjeta F4 y mi mujer es extranjera registrada. Nos mudamos el 20 de enero, ¿plazos?", ["4 de febrero de 2027", "3 de febrero de 2027"]], ["I'm not Korean. How long to report my move?"], ["국내거소증도 외국인등록증도 없어요 주소 변경 며칠"]]) {
    const reply = await say(text), { content, tasks, dialogs } = reply, at = content.search(HEAD), part = content.slice(at).split("\n\n").slice(0, 2).join("\n");
    assert.ok(at >= 0, text); assert.equal(part.split("\n").filter((line) => line.startsWith("- ")).length, 4); assert.match(part, /15[^]*14[^]*14[^]*1345/); assert.match(part, /100만원|1,000,000/); assert.match(part, /5만원|50,000/);
    assert.doesNotMatch(part, /\b(?:you|your|husband|wife|tu|tus|mujer)\b|남편|아내|저는|당신/i, text); for (const day of days || []) assert.ok(part.includes(day) || asksBack(reply), `${text}: ${day}`); if (!days) assert.doesNotMatch(part, /20\d\d/);
    assert.deepEqual([tasks.length, dialogs.length], [0, 0]);
  }
  // The day told in a second message is no reason to choose one of them.
  const later = await say(["저는 등록외국인 남편은 F4 거소증이에요 저만 이사하면 며칠?", "12월 12일에 이사했어요"]); assert.match(later.content, /등록외국인[^\n]*12월 28일[^]*F-4[^\n]*12월 28일/); assert.match(later.content, HEAD);
  // One person who says one status plainly keeps their own answer.
  for (const [text, kind] of [["I'm a Korean citizen.", "citizen"], ["저는 등록외국인인데 1월 9일 이사해요", "foreigner"], ["I'm a foreigner with an F-4 card", "overseas"], ["Soy extranjera registrada", "foreigner"], ["한국인전입신고기한좀", "citizen"], ["My status is registered foreigner", "foreigner"]]) assert.equal(statusIn(text).kind, kind, text);
  for (const text of ["Minho is Korean and I have an ARC", "처제가 F-4고 저는 등록외국인", "my ARC expired", "거소신고 안했어요", "I was a registered foreigner", "만약 등록외국인이라면", "One of us is Korean", "집주인은 한국인이에요"]) assert.ok(statusIn(text).mixed, text);
  // For the list the button settles whose it is.
  const open = await say("My wife is F-4 and I'm a registered foreigner. We rent and move January 9. Make my checklist."); assert.equal(open.question.slot, "moveDay"); assert.equal(open.tasks.length, 0);
  const wish = ["My wife is F-4 and I'm a registered foreigner. We rent and move January 9. Make my checklist.", open.question.options[0]], who = await say(wish); assert.equal(who.question.slot, "status"); assert.equal(who.tasks.length, 0);
  const list = await say([...wish, who.question.options[1]]); assert.equal(list.dialogs.length, 1); assert.equal(list.tasks[0].due.date, "2027-01-25");
});
test("the date box speaks the language of the answer, and English with \"no\" and \"me\" is English", async () => {
  for (const [text, lang] of [["I'm Korean, homeowner. I move tomorrow or the day after. Make my checklist.", "en"], ["저 한국인 자가예요 내일이나 모레 이사하는데 목록 만들어주세요", "ko"], ["Soy coreana y propietaria. Me mudo hoy o mañana. Haz mi lista.", "es"]]) assert.equal((await say(text)).question.lang, lang, text);
  for (const text of ["Is there no fee for me?", "No, tell me when I report my move", "no lease for me, what do I report"]) assert.equal(languageOf(text), "en", text);
});
test("the lease fine is no fine of the move because a card's name holds 거소", async () => { const { content } = await say("F-4 거소증입니다 전월세신고 미신고 벌금은"); assert.match(content, /2만원에서 30만원/); assert.doesNotMatch(content, /거소이전|14일/); });
test("the town comes before every local fact, in three languages and with words after it", async () => {
  for (const text of ["부산시 수도요금 이사정산 전화 부탁", "대전서 이사 나갈때 수도세 정산 어떻게", "Moving out of Seoul. Where do I settle the water bill?", "How do I settle water in Jeju before moving to Anyang?", "¿Cuánto cuesta el sello de fecha en Seúl?", "성남 확정일자 수수료 얼마", "Can I use my Anyang bags in Suwon?", "광명에서 대형폐기물 스티커 어디서 사요", "precio de tirar sofá en Busan porfa", "What do I need to report my address in Daegu? I have an ARC."]) { const { content } = await say(text); assert.match(content, /\b110\b/, text); assert.doesNotMatch(content, /031-8045|\d,000|600|key=/, text); }
  for (const text of ["precio de tirar sofá en madrid porfa", "도쿄에서 소파 버리는데 얼마예요", "Who settles my water bill in London when I move?", "fee for a couch in Berlin pls", "How much is the fixed-date stamp in Tokyo?"]) { const { content, question } = await say(text); assert.doesNotMatch(content, /\b110\b|031-|\d,000|600/, text); assert.equal(question, null); }
  for (const [text, right] of [["안양에서 수원으로 이사 가요 수도요금 정산 어떻게 해요?", /2445/], ["중국에서 온 등록외국인인데 이사 신고 며칠?", /15일/], ["I came from London last year. How much to throw away a chair?", /2,000 won/], ["부산에서 이사 왔는데 부산 쓰레기봉투 안양에서 써도 되나요?", /5448/]]) assert.match((await say(text)).content, right, text);
  const open = await say("I'm moving to Suwon. Who settles my water bill?"); assert.equal(open.question.slot, "town"); assert.doesNotMatch(open.content, /2445/); assert.match((await say(["I'm moving to Suwon. Who settles my water bill?", "Yes, in Anyang."])).content, /2445/);
});
test("two possible days are asked about before a day is worked out or saved", async () => {
  for (const [text, days] of [["저 한국인 자가예요 내일이나 모레 이사하는데 목록 만들어주세요", ["12월 27일", "12월 28일"]], ["I'm Korean, homeowner. I move tomorrow or the day after. Make my checklist.", ["December 27", "December 28"]], ["Soy coreana y propietaria. Me mudo entre el 31 de enero y el 2 de febrero. Haz mi lista.", ["31 de enero", "2 de febrero"]]]) { const { question, tasks, dialogs } = await say(text); assert.equal(question.slot, "moveDay", text); assert.deepEqual([tasks.length, dialogs.length], [0, 0]); days.forEach((day, i) => assert.ok(question.options[i].includes(day), text)); }
  for (const [text, note, due] of [["1월9일 이사, 월세 내기 1월5일로 목록에 추가", "월세 내기 1월5일", "2027-01-05"], ["Add call the bank on January 5 or 6 to my list", "call the bank on January 5 or 6", undefined], ["세탁은 넣지 말고 청소만 목록에 넣어주세요", "청소", undefined], ["No añadas pan, solo añade leche", "leche", undefined], ["Only add buy tape to my list, not buy boxes", "buy tape", undefined]]) assert.deepEqual((await say(text)).tasks.map((task) => [task.text, task.due?.date]), [[note, due]], text);
});
test("a no typed in words is the no button, with other words around it too", async () => {
  for (const [wish, no] of [["저는 한국인입니다. 자가입니다. 목록 만들어줘", "아니 됐어 이사 내일인데 하지마"], ["I'm Korean, I own my home. Make my checklist.", "No, stop, I move tomorrow but don't"], ["I'm Korean, I own my home. Make my checklist.", "No, I move tomorrow"], ["Soy coreano y propietario. Haz mi lista.", "No, déjalo, me mudo mañana"], ["한국인 자가예요 목록 만들어줘", "싫어 내일 이사야"]]) {
    const { tasks, dialogs, question } = await say([wish, no]); assert.deepEqual([tasks.length, dialogs.length, question], [0, 0, null], no);
    const after = await say([wish, no, "I move on January 9, 2027."]); assert.deepEqual([after.tasks.length, after.dialogs.length], [0, 0], `${no}: the old wish woke up`);
  }
  // A no to "do you rent?" is an answer, and a correction of a day or a status takes nothing back.
  const home = await say(["I'm a Korean citizen. I move January 12, 2027. Make my checklist.", "No, I own it."]); assert.equal(home.tasks[0]?.due.date, "2027-01-26"); assert.equal(home.dialogs.length, 1);
  assert.match((await say(["I moved December 14, I'm Korean. When must I report?", "no I'm not Korean, I have an ARC"])).content, /Dec 29, 2026/);
  assert.equal((await say("Don't add buy lamps, just add buy curtains")).tasks[0].text, "buy curtains");
});
const act = (name, args) => ACTIONS.find((one) => one.name === name).execute(args);
/** Runs with the visitor's words and a dialog in which midnight passes the first time it is open. */
async function overnight(messages, from, to, run) {
  const shown = []; setToday(from); Object.assign(visitor, { messages, declined: "", vetoed: 0, replies: null, question: null, confirm: async (one) => { shown.push(one.items.join("\n")); if (shown.length === 1) setToday(to); return true; } });
  try { return { result: await run(visitor.confirm), shown }; } finally { Object.assign(visitor, { messages: null, confirm: null }); }
}
test("what is saved is what was shown: when the day turns over the preview comes again", async () => {
  empty(); const plan = await overnight(["I am a registered foreigner. I moved on Dec 11. I rent. Make a checklist."], "2026-12-28", "2026-12-29", () => act("plan_move", { moveDate: "2026-12-11", weekday: "not_said", status: "foreigner", home: "rents" }));
  assert.equal(plan.shown.length, 2); assert.match(plan.shown[0], /community center or city office/); assert.match(plan.shown[1], /immigration office of your area[^\n]*last day was/); assert.ok(plan.shown[1].includes(desk.current()[0].text));
  const again = await overnight(["Add call the bank tomorrow"], "2026-12-28", "2026-12-29", () => act("add_checklist_item", { text: "call the bank" })); assert.equal(again.shown.length, 2); assert.ok(again.shown[1].includes(desk.current().at(-1).due.label));
  const calm = await overnight(["Add buy tape"], "2026-12-29", "2026-12-29", () => act("add_checklist_item", { text: "buy tape" })); assert.equal(calm.shown.length, 1); empty();
  setToday("2026-12-28"); desk.planMove({ moveDate: "2026-12-11", status: "foreigner", renting: true, signed: "2026-12-10" });
  const clear = await overnight(["Delete my checklist"], "2026-12-28", "2026-12-29", (show) => review([{ action: "clear_checklist", arguments: { expectedVersion: desk.version } }], null, show)); assert.equal(clear.result, true); assert.equal(clear.shown.length, 2); assert.match(clear.shown[0], /community center/); assert.match(clear.shown[1], /immigration office[^]*last day was/); empty();
});
test("the preview for clearing shows days, office and what the list was made from", () => {
  setToday(TODAY); empty(); desk.planMove({ moveDate: "2027-01-09", status: "citizen", renting: true, signed: "2027-01-07" }); desk.addTask({ text: "pay rent", due: "2027-01-05" });
  const text = question({ action: "clear_checklist", arguments: { expectedVersion: desk.version } }).items.join("\n"); assert.equal(text, clearLines(desk.checkClear(desk.version)).join("\n"));
  for (const part of ["Moving day: Sat, Jan 9, 2027", "Korean citizen, renting", "Lease signed on: Thu, Jan 7, 2027", "community center", "by Mon, Jan 25, 2027", "by Wed, Feb 10, 2027", "pay rent, by Tue, Jan 5, 2027"]) assert.ok(text.includes(part), part); empty();
});
test("the waiver stands beside the stamp fee wherever the fee is named", async () => { for (const text of ["수급자예요 주민센터 확정일자 비용 면제되나요", "확정일자 받으러 가요 전월세 신고도 해야 하나요?", "Do I have to report my lease?", "¿Tengo que declarar mi contrato de alquiler?", "임대차 신고 어디에 해요?"]) { const { content } = await say(text); if (/600/.test(content)) assert.match(content, /면제|waived|exentas/, text); } assert.match((await say("기초수급자인데 확정일자 받으러 갈 때 돈 필요해요")).content, /600원[^]*면제/); });
test("both errands of a message are answered", async () => { for (const [text, ...all] of [["전입후 남은 타시 봉투랑 수도세 정산 방법요", /2445/, /5448/], ["Where to get old bag stickers and a fixed date?", /5448/, /600 won/], ["¿Cómo pago el agua y cuánto por tirar una silla?", /2445/, /2,000 wones/], ["F4거소증 주소 변경 늦으면 처벌?", /과태료/, /14일/, /출입국/]]) { const { content } = await say(text); for (const one of all) assert.match(content, one, text); } });
test("where the city's table and its ordinance differ, both stand there or the city is named", async () => {
  // Ordinance 3885, annex 1: 화장대(거울제외) 3,000, 거울 2,000, 옷걸이 묶음(목제, 철제) 2,000, 회의용 책상 6인 이하 4,000 and 6인 이상 5,000.
  for (const text of ["How much to throw away a vanity with mirror?", "거울 달린 화장대 버리면 얼마예요?", "¿Cuánto cuesta tirar un tocador con espejo?"]) { const reply = await say(text), { content } = reply; if (asksBack(reply)) continue; assert.match(content, /3,000/, text); assert.match(content, /2,000/, text); }
  assert.match((await say("화장대 버리는 비용")).content, /3,000원[^]*거울을 뺀[^]*2,000원[^]*7000/); assert.match((await say("행거 버리는 비용")).content, /묶음[^]*7000/); assert.match((await say("How much for a conference table for six?")).content, /4,000[^]*5,000[^]*ordinance names both/);
});
