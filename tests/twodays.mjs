// Signing a lease and moving in are two days. Every order in which the two can come is played: named, bare, taken back, in one sentence or
// two, before and after the status, in four languages. Then a visitor who knows both days answers what the page asks, until the list is
// saved and read again. The last days are worked out here from the official holidays, never taken from the page. At no step may another
// last day stand in an answer, a preview or the list.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Desk, desk } from "../desk.js";
import { SAY } from "../visitor.js";
import { due } from "./grade.mjs";
import { empty, goOn, play, setToday } from "./play.mjs";

const TODAY = "2026-12-26", DAY = 86_400_000, EN = "January February March April May June July August September October November December".split(" ");
const PAIRS = [["2026-12-20", "2026-12-05"], ["2026-12-03", "2026-12-20"], ["2027-01-09", "2026-12-18"], ["2026-12-15", "2026-12-15"]];
const p = (date) => date.split("-").map(Number), past = (date) => date <= TODAY;
/** How each language says a day, an event with its day, a day alone, and which day the one before was. */
const TALK = {
  ko: { day: (d) => `${p(d)[1]}월 ${p(d)[2]}일`, move: [(d) => `이사는 ${d}이에요`, (d, was) => `${d}에 ${was ? "이사했어요" : "이사해요"}`, (d) => `이사 ${d}`], sign: [(d) => `계약은 ${d}이에요`, (d) => `${d}에 계약했어요`, (d) => `임대차 ${d}`], both: [(m, s, was) => `${s}에 계약했고 ${m}에 ${was ? "이사했어요" : "이사해요"}`, (m, s) => `이사일은 ${m} 계약일은 ${s}`], bare: (d) => `${d}이요`, itSigned: "그건 계약일이에요", itMoved: "그건 이사일이에요", numbers: (m, s) => `${p(s)[2]}일은 계약일이고 ${m}에 이사했어요`, ask: ["전입신고 언제까지예요", "임대차신고 언제까지예요", "전입신고랑 임대차신고 언제까지예요"], who: ["저는 한국인이에요", "등록외국인이에요", "거소증 있어요"], lang: "ko" },
  en: { day: (d) => `${EN[p(d)[1] - 1]} ${p(d)[2]}`, move: [(d, was) => (was ? `I moved on ${d}.` : `I move on ${d}.`), (d) => `Moving date: ${d}`], sign: [(d) => `I signed the lease on ${d}.`, (d) => `Lease date: ${d}`], both: [(m, s, was) => `I signed on ${s} and ${was ? "moved" : "I move"} on ${m}.`, (m, s) => `Moving date ${m}, lease date ${s}`], bare: (d) => d, itSigned: "That is the day I signed.", itMoved: "That is the day I moved.", numbers: (m, s) => `${s} is the day I signed and I moved on ${m}.`, ask: ["When must I report my move?", "When must I report the lease?", "When must I report the lease and the move?"], who: ["I am a Korean citizen.", "I have an ARC.", "I have an F-4 card."], lang: "en" },
  zh: { day: (d) => `${p(d)[1]}月${p(d)[2]}日`, move: [(d) => `${d}搬家`, (d) => `搬家 ${d}`], sign: [(d) => `${d}签合同`, (d) => `合同 ${d}`], both: [(m, s) => `${s}签合同，${m}搬家`, (m, s) => `搬家 ${m}，合同 ${s}`], bare: (d) => d, itSigned: "那是签合同的日子", itMoved: "那是搬家的日子", numbers: (m, s) => `${s}是签合同那天，${m}搬的家`, ask: ["搬家申报到几号？", "租赁申报到几号？", "搬家和租赁申报到几号？"], who: ["我是韩国公民", "我有外国人登录证", "我有F-4居所证"], lang: "en" },
  vi: { day: (d) => `ngày ${p(d)[2]} tháng ${p(d)[1]}`, move: [(d) => `Tôi chuyển nhà ${d}`, (d) => `Chuyển nhà ${d}`], sign: [(d) => `Tôi ký hợp đồng ${d}`, (d) => `Hợp đồng ${d}`], both: [(m, s) => `Tôi ký hợp đồng ${s} và chuyển nhà ${m}`, (m, s) => `Chuyển nhà ${m}, hợp đồng ${s}`], bare: (d) => d, itSigned: "Đó là ngày ký hợp đồng", itMoved: "Đó là ngày chuyển nhà", numbers: (m, s) => `${s} là ngày ký hợp đồng, tôi chuyển nhà ${m}`, ask: ["Hạn khai báo chuyển nhà là khi nào?", "Hạn khai báo hợp đồng thuê là khi nào?", "Hạn khai báo chuyển nhà và hợp đồng là khi nào?"], who: ["Tôi là công dân Hàn Quốc", "Tôi có thẻ ARC", "Tôi có thẻ F-4"], lang: "en" },
};
/** The orders: what is said after the question. `m`, `s`: the two days as they are written, `t`: the language, `i`: which wording. */
const ORDERS = [
  (t, m, s, was, i) => [t.move[i % t.move.length](m, was), t.sign[i % t.sign.length](s)], (t, m, s, was, i) => [t.sign[i % t.sign.length](s), t.move[i % t.move.length](m, was)],
  (t, m, s, was) => [`${t.move[0](m, was)} ${t.sign[0](s)}`], (t, m, s, was) => [`${t.sign[0](s)} ${t.move[0](m, was)}`], (t, m, s, was, i) => [t.both[i % 2](m, s, was)],
  (t, m, s) => [t.bare(m)], (t, m, s) => [t.bare(s)], (t, m, s) => [t.bare(m), t.bare(s)], (t, m, s) => [t.bare(s), t.bare(m)],
  // A bare day first, and then which day it was, with or without the other one.
  (t, m, s, was) => [t.bare(s), t.itSigned, t.move[0](m, was)], (t, m, s) => [t.bare(m), t.itMoved, t.sign[0](s)], (t, m, s, was) => [t.bare(s), `${t.itSigned} ${t.move[0](m, was)}`], (t, m, s) => [t.bare(s), t.numbers(m, s)],
  (t, m, s, was, i) => [t.bare(s), t.itSigned, t.sign[i % t.sign.length](s)], (t, m, s, was) => [t.bare(s), t.sign[0](s), t.move[0](m, was)], (t, m, s, was) => [t.bare(m), t.move[0](m, was), t.sign[0](s)],
  // The other day first in place of the one that was asked for.
  (t, m, s, was, i) => [t.sign[i % t.sign.length](s)], (t, m, s, was, i) => [t.move[i % t.move.length](m, was)],
];
const daysShown = (text) => [...[...text.matchAll(/(20\d\d)년 (\d{1,2})월 (\d{1,2})일/g)].map((m) => [m[1], m[2], m[3]]), ...[...text.matchAll(/\b([A-Z][a-z]{2})[a-z]* (\d{1,2}), (20\d\d)/g)].map((m) => [m[3], EN.findIndex((one) => one.startsWith(m[1])) + 1, m[2]])].map(([y, m, d]) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
const PLAN = { ko: "체크리스트를 만들어 주세요.", en: "Make my checklist." };
const store = () => { const kept = new Map(); return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) }; };

export function twoDays(nth, of) {
  test(`moving and signing in every order, part ${nth} of ${of}`, async () => {
    setToday(TODAY); let n = -1, played = 0, steps = 0, leaseDays = 0; const wrong = [], stuck = [];
    for (const t of Object.values(TALK)) for (const [move, sign] of PAIRS) for (const iso of [false, true]) for (const [k, order] of ORDERS.entries()) for (const a of [0, 1, 2]) for (const first of [true, false]) {
      // Asked for one day alone, nobody answers with the other one and leaves it at that. With a correction behind it that is played.
      if ((a === 0 && [6, 8].includes(k)) || (a === 1 && [5, 7].includes(k))) continue;
      n++; if (n % of !== nth - 1) continue;
      const who = (n + k) % 3, days = who === 1 ? 15 : 14, [m, s] = [move, sign].map((date) => (iso ? date : t.day(date))), said = order(t, m, s, past(move), n);
      const chat = first ? [t.who[who], t.ask[a], ...said] : [t.ask[a], ...said, t.who[who]], lang = t.lang;
      // Days that may stand in an answer: the two events, the day each count ends on and the working day after it.
      const plus = (date, more) => new Date(Date.parse(date) + more * DAY).toISOString().slice(0, 10), ends = [due(`${move}/14`), due(`${move}/15`), due(`${sign}/30`)], may = new Set([move, sign, plus(move, 14), plus(move, 15), plus(sign, 30), ...ends]);
      const told = () => chat.join(" >> "), look = (text, spot) => { for (const day of daysShown(text)) if (!may.has(day)) wrong.push(`${told()} | ${spot}: ${day}`); };
      // The last day of one event under the name of the other is as wrong as any.
      const name = (text) => { for (const line of text.split("\n")) if (/임대차신고|lease report|Report the lease/i.test(line) && !/전입신고를 하세요|Report your/.test(line)) { const last = /기한은 (20\d\d)년 (\d+)월 (\d+)일/.exec(line); if (last && daysShown(`${last[1]}년 ${last[2]}월 ${last[3]}일`)[0] !== ends[2]) wrong.push(`${told()} | lease line: ${line.slice(0, 120)}`); } };
      empty(); desk.storage = store(); let reply = await play(chat); played++; look(reply.content, "answer"); name(reply.content);
      for (const dialog of reply.dialogs) look(dialog.items.join("\n"), "preview");
      let saved = false, wished = false;
      for (let step = 0; step < 9 && !saved; step++) {
        const { question } = reply, slot = question?.slot;
        const next = slot === "moveDay" ? SAY.moveDay(move, lang) : slot === "signed" ? SAY.signed(sign, lang) : slot === "status" ? SAY.status[lang][who] : slot === "home" ? SAY.home[lang][0]
          : slot === "whichDay" ? question.options[[sign, move].findIndex((date, i) => (i ? SAY.signed(sign, lang) : SAY.moveDay(move, lang)) === question.options[i]) >= 0 ? (question.options[0] === SAY.moveDay(move, lang) ? 0 : 1) : 0] : wished ? "" : PLAN[lang];
        if (!next) break;
        if (next === PLAN[lang]) wished = true;
        chat.push(next); steps++; reply = await goOn(chat); look(reply.content, "answer"); name(reply.content);
        for (const dialog of reply.dialogs) { const text = dialog.items.join("\n"); look(text, "preview"); }
        saved = reply.tasks.some((task) => task.id === "plan-report");
      }
      if (!saved) { stuck.push(told()); continue; }
      // Read again from the page's storage, as after a reload.
      const again = new Desk({ storage: desk.storage, now: desk.now }), report = again.tasks.find((task) => task.id === "plan-report"), lease = again.tasks.find((task) => task.id === "plan-lease-report");
      if (report.due.date !== due(`${move}/${days}`)) wrong.push(`${told()} | saved move ${report.due.date}`);
      if (lease?.due?.date && lease.due.date !== ends[2]) wrong.push(`${told()} | saved lease ${lease.due.date}`);
      if (lease?.due?.date) leaseDays++;
    }
    desk.storage = null; empty();
    if (process.env.COUNT) console.log(JSON.stringify({ twodays: played, steps, leaseDays, wrong: wrong.length, stuck: stuck.length }));
    if (process.env.GAPS) console.log([...wrong.map((one) => `WRONG ${one}`), ...stuck.map((one) => `STUCK ${one}`)].join("\n"));
    assert.deepEqual(wrong.slice(0, 5), []); assert.deepEqual(stuck.slice(0, 5), []);
  });
}
