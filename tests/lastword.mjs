// The property: once a message disputes a day, no last day, preview or saved list rests on that day any more, unless a later word on the same
// event confirms it. It is played with every piece of a day and every way to dispute we could write down, in four languages, with the day
// first given in three ways, for the move and for the lease. A reading that fails may lead to a question, never to a last day.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Desk, desk } from "../desk.js";
import { SAY } from "../visitor.js";
import { due } from "./grade.mjs";
import { empty, goOn, play, setToday } from "./play.mjs";

// The four last days are all different, so that each shows which day it was counted from.
export const OLD = "2026-12-20", TRUE = "2026-12-03", LEASE_OLD = "2026-12-08", LEASE_TRUE = "2026-11-24";
export const TALK = {
  en: { who: "I am a Korean citizen.", ask: ["When must I report my move?", "When must I report the lease?"], day: { "2026-12-20": "December 20", "2026-12-08": "December 8, 2026" }, say: [(d) => `I moved on ${d}.`, (d) => `I signed the lease on ${d}.`], pieces: ["the 3rd", "3rd", "the third", "on the 3", "last Thursday", "two days earlier", "the week before", "early in the month", "the day before"], rent: "I rent.", plan: "Make my checklist.",
    ways: [(x, e, o) => `No, the ${o}. I ${e} on ${x}`, (x, e) => `No, I ${e} on ${x}`, (x) => `I mean ${x}`, (x) => `I meant ${x}`, (x, e, o) => `That was the ${o}, I ${e} ${x}`, (x) => `Not that, ${x}`, (x) => `Sorry, ${x}`, (x) => `${x}, not the 20th`, (x, e) => `Actually I ${e} ${x}`, (x, e) => `I ${e} on ${x}`, (x) => x, (x, e, o) => `It's the ${o} day`, (x, e, o) => `the ${o} day`, () => "wrong day", () => "No", () => "scrap that one, I misread the paper", (x, e, o) => `my wife says that is the ${o}`], words: [["moved", "lease"], ["signed", "move"]], lang: "en" },
  ko: { who: "저는 한국인이에요", ask: ["전입신고 언제까지예요", "임대차신고 언제까지예요"], day: { "2026-12-20": "12월 20일", "2026-12-08": "2026년 12월 8일" }, say: [(d) => `${d}에 이사했어요`, (d) => `${d}에 계약했어요`], pieces: ["3일", "삼일", "초사흘", "지난주 목요일", "이틀 전", "그 전날", "일주일 먼저", "월초", "3일쯤"], rent: "월세예요", plan: "체크리스트를 만들어 주세요.",
    ways: [(x, e, o) => `아니 그건 ${o}일이고 ${x}에 ${e}했어요`, (x, e) => `아니 ${x}에 ${e}했어요`, (x, e) => `아니 ${e}는 ${x}이요`, (x) => `아니요 ${x}이에요`, (x) => `그게 아니라 ${x}`, (x) => `${x}로 정정`, (x) => `20일 말고 ${x}`, (x, e) => `${x}에 ${e}했어요`, (x) => `${x}이요`, (x, e, o) => `그건 ${o}일이에요`, (x, e, o) => `${o}일이요`, (x, e, o) => `${o} 날짜예요`, () => "날짜 틀렸어요", () => "아니", () => "종이를 거꾸로 봤네요", (x, e, o) => `아내가 그러는데 ${o}한 날이래요`, (x, e) => `다시 보니 ${e}가 ${x}이었네요`], words: [["이사", "계약"], ["계약", "이사"]], lang: "ko" },
  zh: { who: "I am a Korean citizen.", ask: ["When must I report my move?", "When must I report the lease?"], day: { "2026-12-20": "2026-12-20", "2026-12-08": "2026-12-08" }, say: [(d) => `I moved on ${d}.`, (d) => `I signed the lease on ${d}.`], pieces: ["3号", "3日", "三号", "上周四", "两天前", "前一天", "月初", "12月3日"], rent: "I rent.", plan: "Make my checklist.",
    ways: [(x, e, o) => `不是，那是${o}，${x}${e}的`, (x, e) => `不对，${x}${e}`, (x) => `不是，是${x}`, (x) => `我是说${x}`, (x) => `说错了，${x}`, (x, e) => `${x}${e}的`, (x) => x, (x, e, o) => `那是${o}的日子`, (x, e, o) => `${o}日`, () => "日期错了", () => "不是", () => "我看反了"], words: [["搬家", "签合同"], ["签合同", "搬家"]], lang: "en" },
  vi: { who: "I am a Korean citizen.", ask: ["When must I report my move?", "When must I report the lease?"], day: { "2026-12-20": "2026-12-20", "2026-12-08": "2026-12-08" }, say: [(d) => `I moved on ${d}.`, (d) => `I signed the lease on ${d}.`], pieces: ["ngày 3", "mùng 3", "thứ Năm tuần trước", "hai ngày trước", "hôm trước đó", "đầu tháng", "ngày 3 tháng 12"], rent: "I rent.", plan: "Make my checklist.",
    ways: [(x, e, o) => `Không, đó là ngày ${o}. Tôi ${e} ${x}`, (x, e) => `Không, tôi ${e} ${x}`, (x) => `Không phải, ${x}`, (x) => `Ý tôi là ${x}`, (x) => `Xin lỗi, ${x}`, (x, e) => `Tôi ${e} ${x}`, (x) => x, (x, e, o) => `Đó là ngày ${o}`, (x, e, o) => `ngày ${o}`, () => "sai ngày rồi", () => "Không", () => "tôi nhìn nhầm"], words: [["chuyển nhà", "ký hợp đồng"], ["ký hợp đồng", "chuyển nhà"]], lang: "en" },
};
const show = (date) => { const [y, m, d] = date.split("-").map(Number), short = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "short" }); return new RegExp(`${y}년 ${m}월 ${d}일|\\b${short}[a-z]* ${d}, ${y}`); };
/** Every last day on the list that was counted from the disputed day, `gone`, has to carry the mark, on the list and on the list read back after a reload. */
const unmarked = (event, gone) => [desk, new Desk({ storage: desk.storage, now: desk.now })].flatMap((one) => one.current().filter((task) => task.id === (event ? "plan-lease-report" : "plan-report") && gone.includes(task.due?.date) && !task.doubt).map((task) => `${one === desk ? "list" : "reload"} ${task.due.date}`));
export const store = () => { const kept = new Map(); return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) }; };

/** The list is saved first and its day disputed after that. */
export function markedList(nth, of) {
  test(`no saved list shows an unmarked last day from a disputed day, part ${nth} of ${of}`, async () => {
    setToday("2026-12-26"); let n = -1, played = 0; const bad = [];
    for (const t of Object.values(TALK)) for (const event of [0, 1]) for (const [w, way] of t.ways.entries()) for (const [x, piece] of t.pieces.entries()) {
      const [e, o] = t.words[event], text = way(piece, e, o); if (x && text === way(t.pieces[0], e, o)) continue;
      n++; if (n % of !== nth - 1) continue; played++;
      const old = event ? LEASE_OLD : OLD, right = event ? LEASE_TRUE : TRUE, gone = event ? [due(`${old}/30`)] : [due(`${old}/14`)], slot = event ? "signed" : "moveDay", id = event ? "plan-lease-report" : "plan-report";
      const base = [t.who, t.rent, SAY.moveDay(OLD, t.lang), SAY.signed(LEASE_OLD, t.lang), t.plan], look = (spot) => bad.push(...unmarked(event, gone).map((one) => `${text} | ${spot}: ${one}`));
      empty(); desk.storage = store(); await play(base); assert.ok(gone.includes(desk.current().find((task) => task.id === id)?.due?.date), "saved"); assert.ok(!desk.current().some((task) => task.doubt), "no mark before");
      const kept = JSON.stringify(desk.tasks), version = desk.version, chat = [...base, text];
      const { dialogs } = await goOn(chat); look("same chat"); if (!dialogs.length && (JSON.stringify(desk.tasks) !== kept || desk.version !== version)) bad.push(`${text} | the list was changed`);
      chat.push(t.ask[event]); await goOn(chat); look("after a question");
      // The old day given again takes the mark away.
      const again = [...chat, SAY[slot](old, t.lang)]; await goOn(again); if (desk.current().find((task) => task.id === id)?.doubt) bad.push(`${text} | still marked after the old day was confirmed`);
      // The same word, now in a new chat after a reload, with the list saved before; the right day; and a new list.
      empty(); desk.storage = store(); await play(base); const fresh = [text]; await play(fresh); fresh.push(SAY[slot](right, t.lang)); await goOn(fresh); look("new chat, right day given, list not made again");
      for (const more of [...(event ? [SAY.moveDay(OLD, t.lang)] : [SAY.signed(LEASE_OLD, t.lang)]), t.who, t.rent, t.plan]) { fresh.push(more); await goOn(fresh); }
      const now = desk.current().find((task) => task.id === id); if (now?.doubt || gone.includes(now?.due?.date)) bad.push(`${text} | the new list ${now?.due?.date} ${now?.doubt || ""}`);
    }
    desk.storage = null; empty();
    if (process.env.COUNT) console.log(JSON.stringify({ marked: played, bad: bad.length })); if (process.env.GAPS) console.log(bad.map((one) => `BAD ${one}`).join("\n"));
    assert.deepEqual(bad.slice(0, 5), []);
  });
}

export function lastWord(nth, of) {
  test(`no last day outlives the word that disputes its day, part ${nth} of ${of}`, async () => {
    setToday("2026-12-26"); let n = -1, played = 0, saved = 0, guessed = 0; const bad = [];
    for (const t of Object.values(TALK)) for (const event of [0, 1]) for (const [w, way] of t.ways.entries()) for (const [x, piece] of t.pieces.entries()) for (const given of [0, 1, 2]) {
      // A way that holds no piece is one message, not one for each piece.
      const [e, o] = t.words[event], text = way(piece, e, o); if (x && text === way(t.pieces[0], e, o)) continue;
      n++; if (n % of !== nth - 1) continue; played++;
      const old = event ? LEASE_OLD : OLD, right = event ? LEASE_TRUE : TRUE, gone = event ? [due(`${old}/30`)] : [due(`${old}/14`), due(`${old}/15`)], slot = event ? "signed" : "moveDay";
      const first = given === 0 ? t.day[old] : given === 1 ? t.say[event](t.day[old]) : SAY[slot](old, t.lang), base = [t.who, t.ask[event], first];
      const chat = [...base, text], told = () => chat.join(" >> ");
      const look = (reply, spot) => { for (const one of [reply.content, ...reply.dialogs.map((dialog) => dialog.items.join("\n"))]) for (const day of gone) if (show(day).test(one)) bad.push(`${told()} | ${spot}: ${day}`); for (const task of reply.tasks) if (gone.includes(task.due?.date) && task.id === (event ? "plan-lease-report" : "plan-report")) bad.push(`${told()} | saved ${task.due.date}`); };
      // Given in full the day does count, or this test would prove nothing.
      if (w === 0 && x === 0) { empty(); const before = await play(base); assert.ok(gone.some((day) => show(day).test(before.content)), `${base.join(" >> ")} ${before.content}`); }
      empty(); desk.storage = store(); look(await play(chat), "after the word");
      // Whatever comes next that is no new word on that day leaves it dropped: another question, the home, the wish for the list.
      for (const more of [t.rent, t.ask[event], t.plan]) { chat.push(more); look(await goOn(chat), `after "${more}"`); }
      // The right day, given when the page asks, is the one that counts, up to the saved list after a reload.
      let reply = null; for (const more of [SAY[slot](right, t.lang), ...(event ? [SAY.moveDay(TRUE, t.lang)] : []), t.who, t.plan]) { chat.push(more); reply = await goOn(chat); look(reply, "after the right day"); if ((reply.question?.options || []).includes(SAY[slot](right, t.lang))) guessed++; }
      for (let k = 0; k < 3 && !reply.tasks.some((task) => task.id === "plan-report") && reply.question; k++) { const { question } = reply; chat.push(question.slot === "moveDay" ? SAY.moveDay(TRUE, t.lang) : question.slot === "signed" ? SAY.signed(event ? LEASE_TRUE : LEASE_OLD, t.lang) : question.slot === "home" ? SAY.home[t.lang][0] : question.options[0]); reply = await goOn(chat); }
      const again = new Desk({ storage: desk.storage, now: desk.now }), report = again.tasks.find((task) => task.id === "plan-report"), lease = again.tasks.find((task) => task.id === "plan-lease-report");
      if (!report) { bad.push(`${told()} | nothing saved, ${reply.question?.slot}`); continue; }
      saved++; if (report.due.date !== due(`${TRUE}/14`)) bad.push(`${told()} | the move ${report.due.date}`); if (event && lease?.due?.date !== due(`${LEASE_TRUE}/30`)) bad.push(`${told()} | the lease ${lease?.due?.date}`);
    }
    desk.storage = null; empty();
    if (process.env.COUNT) console.log(JSON.stringify({ lastword: played, saved, bad: bad.length })); if (process.env.GAPS) console.log(bad.map((one) => `BAD ${one}`).join("\n"));
    assert.deepEqual(bad.slice(0, 5), []);
  });
}
