// Two events in two different months, then a day told in part: "Sorry, I moved on the 3rd." No month may be borrowed, neither from the other
// event nor from the day that was just disputed. What is saved is the one day given in full, or nothing and the page asks.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { said, visitor } from "../visitor.js";
import { empty, play, setToday } from "./play.mjs";

const TWO = [["2026-12-03", "2026-11-20"], ["2026-11-20", "2026-12-03"], ["2026-11-03", "2026-12-20"], ["2026-12-20", "2026-11-03"]];
const NAME = (date) => `${date.slice(5, 7) === "11" ? "November" : "December"} ${Number(date.slice(8))}`, KO = (date) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;
const BASES = [
  (s, m) => [`I signed the lease on ${NAME(s)} and moved on ${NAME(m)}.`], (s, m) => [`I signed the lease on ${s} and moved on ${m}.`], (s, m) => [`I signed the lease on ${s}.`, `I moved on ${m}.`], (s, m) => [`I moved on ${NAME(m)}.`, `I signed the lease on ${NAME(s)}.`],
  (s, m) => [`${KO(s)}에 계약했어요`, `${KO(m)}에 이사했어요`], (s, m) => [`계약일은 ${s}`, `이사일은 ${m}`],
];
const APOLOGY = { en: ["", "Sorry, ", "No, ", "Actually, ", "Oops, sorry, ", "Oh wait, "], ko: ["", "아니요 ", "아, 죄송해요 ", "아니 ", "다시 보니 "] };
/** The day told in part, and in full: [text, whether it is full]. */
const PARTS = {
  en: (d) => [[`the ${d}${d === 3 ? "rd" : "th"}`], [`${d}${d === 3 ? "rd" : "th"}`], [`${d}`], [d === 3 ? "the third" : "the twentieth"], [`day ${d}`], [`${d}号`], [`${d}日`], [d === 3 ? "三号" : "二十号"], [`ngày ${d}`], [`-${String(d).padStart(2, "0")}`]],
  ko: (d) => [[`${d}일`], [d === 3 ? "삼일" : "이십일"], [d === 3 ? "초사흘" : "스무날"], [`${d}`], [`${d}号`], [`${d}일쯤`]],
};
const FULL = { en: (iso) => [iso, NAME(iso), iso.replaceAll("-", "/"), `${Number(iso.slice(5, 7))}月${Number(iso.slice(8))}日`, `ngày ${Number(iso.slice(8))} tháng ${Number(iso.slice(5, 7))}`], ko: (iso) => [iso, KO(iso)] };
const SAYS = { en: { move: [(x) => `I moved on ${x}.`, (x) => `It was ${x}.`], sign: [(x) => `I signed on ${x}.`, (x) => `It was ${x}.`] }, ko: { move: [(x) => `${x}에 이사했어요`, (x) => `이사는 ${x}이에요`, (x) => `${x}이요`], sign: [(x) => `${x}에 계약했어요`, (x) => `계약은 ${x}이에요`] } };
/** Every probe: { base, text, event, full, was }. `full`: the day given in full, "" when only a part was. */
export const PROBES = TWO.flatMap(([sign, move]) => BASES.flatMap((base, b) => { const lang = b > 3 ? "ko" : "en"; return ["move", "sign"].flatMap((event) => {
  const other = event === "move" ? sign : move, was = event === "move" ? move : sign, told = [...[3, 20].flatMap((d) => PARTS[lang](d).map(([text]) => ({ text, full: "" }))), ...["2026-11-05", other.slice(0, 8) + "05"].flatMap((iso) => FULL[lang](iso).map((text) => ({ text, full: iso })))];
  return APOLOGY[lang].flatMap((sorry) => SAYS[lang][event].flatMap((say) => told.map(({ text, full }) => ({ base: base(sign, move), text: `${sorry}${say(text)}`, event, full, was, lang }))));
}); }));

export function monthsKept(nth, of) {
  test(`a day told in part never borrows a month, whatever word stands before it, part ${nth} of ${of}`, async () => {
    setToday("2026-12-26"); const bad = [], today = desk.today(); let seen = 0, known = 0, full = 0, played = 0;
    const read = (chat) => { visitor.messages = chat; visitor.replies = new Set(); visitor.dayAnswers.clear(); visitor.vetoed = 0; const { dates, signed } = said(today); return { move: dates[0] || "", sign: signed }; };
    try {
      for (const [i, { base, text, event, full: iso, was }] of PROBES.entries()) {
        if (i % of !== nth - 1) continue; seen++;
        const before = read(base), after = read([...base, text]); if (before[event] === was) known++; if (iso && after[event] === iso) full++;
        if (after[event] && after[event] !== iso) bad.push(`${[...base, text].join(" >> ")}: ${event} ${after[event]}`);
        if (i % 23) continue;
        played++; empty(); const ko = /[가-힣]/.test(base[0]), { tasks } = await play([...base, ko ? "저는 한국인이에요" : "I am a Korean citizen.", text, ko ? "월세예요" : "I rent.", ko ? "체크리스트를 만들어 주세요." : "Make my checklist."]);
        const saved = tasks.length ? { move: desk.move.date.date, sign: desk.move.signed || "" }[event] : ""; if (saved && saved !== iso) bad.push(`${[...base, text].join(" >> ")}: saved ${event} ${saved}`);
      }
    } finally { visitor.messages = null; empty(); }
    if (process.env.COUNT) console.log(JSON.stringify({ months: seen, known, full, played, bad: bad.length })); if (process.env.GAPS) console.log(bad.map((one) => `BAD ${one}`).join("\n"));
    assert.ok(known > seen / 2 && full > 20, "the test proves nothing when no day is read"); assert.deepEqual(bad.slice(0, 5), []);
  });
}
