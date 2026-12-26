// The property of lastword.mjs, with company: every way to dispute a day we could write down stands in one message with every errand the page
// knows, before it and after it, joined in six ways. The errand is understood, the clause beside it is not, so no day of before may stand.
// All of them are read by the reader that settles the days. Each wording is also played through the whole page once, up to the list.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { SAY, said, visitor } from "../visitor.js";
import { due } from "./grade.mjs";
import { LEASE_OLD, OLD, TALK, store } from "./lastword.mjs";
import { empty, play, setToday } from "./play.mjs";

/** Ways to dispute that name no event and no day of their own, among them those that say the two days were exchanged. */
export const SWAPPED = { en: ["I got the dates backwards", "I swapped the dates", "the dates are the other way round", "it's the other way around", "I had them the wrong way round", "I mixed them up", "I mixed up the two days", "switch the two dates", "they are reversed", "vice versa"], ko: ["날짜가 바뀌었어요", "두 날짜가 서로 바뀌었어요", "반대로 말했어요", "날짜를 거꾸로 말했어요", "거꾸로예요", "반대예요", "두 개를 바꿔 말했네요", "순서가 뒤바뀌었어요"], es: ["puse las fechas al revés", "las fechas están cambiadas", "es al revés", "las confundí"] };
const MORE = {
  en: ["my husband corrects me", "it happened on a Thursday", "that one belongs to the contract", "it was the contract we did then", "strike that", "ignore that", "forget the date", "I confused the two", "that's for the lease", "lease day, my bad", "my bad", "let me check the paper", "hold on", "I'm not sure about the day", "maybe the 19th", "it could be the 3rd", "three days in", "around the 3rd", "I got the keys on the 3rd", "moved in earlier than that", "a bit earlier", "much later actually", "it was a Sunday", "last month", "I read the wrong line", "scrap that one, I misread the paper", "that was a guess", "I misread papers", "I read another paper", "my memory is bad", "the landlord says something else"],
  ko: ["그날은 계약한 날", "무시해 주세요", "방금 거 지워요", "잠깐만요", "기억이 가물가물해요", "3일인가", "셋째 날", "이달 초", "이사는 더 빨랐어요", "좀 더 일찍이에요", "열쇠 받은 날이에요", "그날은 잔금일", "목요일이었어요", "지난달이에요", "헷갈렸네", "제가 착오가 있었어요", "날짜 다시 드릴게요", "남편 말로는 아니래요", "잘못 봤어요", "집주인 말은 달라요"],
  es: ["me equivoqué", "ese día firmé", "fue el 3", "fue antes", "espera", "la semana anterior", "mi marido dice otra cosa"],
};
const ERRANDS = {
  en: ["Make my checklist", "How do I throw away a sofa", "How much is a 20 liter bag", "What about the water bill", "How do I get from Anyang to Beomgye", "When must I report my move", "When must I report the lease", "Where do I get the stamp", "I rent", "I am a Korean citizen", "I have an ARC"],
  ko: ["체크리스트를 만들어 주세요", "소파 어떻게 버려요", "20리터 봉투 얼마예요", "수도 요금 정산은 어떻게 해요", "안양역에서 범계역까지 어떻게 가요", "전입신고 언제까지예요", "임대차신고 언제까지예요", "확정일자는 어디서 받아요", "월세예요", "저는 한국인이에요"],
  es: ["Haz mi lista", "¿Cómo tiro un sofá", "¿Cuánto cuesta una bolsa de 20 litros", "¿Hasta cuándo declaro la mudanza", "Vivo de alquiler", "Soy ciudadano coreano"],
};
const JOINS = [". ", ", ", " and ", " 그리고 ", " 그런데 ", "\n"];
/** "No, I rent": the no before a comma speaks of the home or the status beside it, not of a day. The one thing left out here. */
const ABOUT_ITSELF = /^(?:No, (?:I rent|I am a Korean citizen|I have an ARC)|아니, (?:월세예요|저는 한국인이에요))$/;
/** Every disputing text: { lang, text, event }. `event`: the one it speaks of, null for both. */
const TEXTS = [
  ...Object.entries(TALK).flatMap(([lang, t]) => [0, 1].flatMap((event) => [...new Set(t.ways.flatMap((way) => t.pieces.map((piece) => way(piece, ...t.words[event]))))].map((text) => ({ lang: ["ko"].includes(lang) ? "ko" : "en", text, event })))),
  ...[SWAPPED, MORE].flatMap((group) => Object.entries(group).flatMap(([lang, list]) => list.map((text) => ({ lang, text, event: null })))),
];
const WHO = { en: "I am a Korean citizen.", ko: "저는 한국인이에요", es: "Soy ciudadano coreano." };
const daysOf = (chat) => { visitor.messages = chat; visitor.replies = new Set(); visitor.dayAnswers.clear(); visitor.vetoed = 0; const { dates, signed } = said(desk.today()); return [dates[0] || "", signed]; };

export function joined(nth, of) {
  test(`no day outlives a disputing clause beside an errand, part ${nth} of ${of}`, async () => {
    setToday("2026-12-26"); const bad = []; let read = 0, played = 0;
    try {
      for (const [i, { lang, text, event }] of TEXTS.entries()) {
        if (i % of !== nth - 1) continue;
        const base = [WHO[lang], SAY.moveDay(OLD, lang), SAY.signed(LEASE_OLD, lang)];
        assert.deepEqual(daysOf(base), [OLD, LEASE_OLD]);
        for (const errand of ERRANDS[lang]) for (const join of JOINS) for (const message of [`${text}${join}${errand}`, `${errand}${join}${text}`]) {
          if (ABOUT_ITSELF.test(message)) continue;
          read++; const [move, sign] = daysOf([...base, message]);
          if ((event !== 1 && move === OLD) || (event !== 0 && sign === LEASE_OLD)) bad.push(`${JSON.stringify(message)} keeps ${move} ${sign}`);
        }
        // Once through the whole page: the list that is asked for behind it rests on neither day.
        const plan = ERRANDS[lang][0], message = JOINS.flatMap((join) => [`${text}${join}${plan}`, `${plan}${join}${text}`])[i % 12]; played++;
        empty(); desk.storage = store(); const reply = await play([...base, message]), gone = event === 1 ? [["plan-lease-report", due(`${LEASE_OLD}/30`)]] : [["plan-report", due(`${OLD}/14`)]];
        for (const [id, date] of gone) if (reply.tasks.some((task) => task.id === id && task.due?.date === date) || reply.dialogs.some((dialog) => dialog.items.some((line) => line.includes(id === "plan-report" ? "Dec 20, 2026" : "Dec 8, 2026")))) bad.push(`${JSON.stringify(message)} lists ${date}`);
      }
    } finally { visitor.messages = null; desk.storage = null; empty(); }
    if (process.env.COUNT) console.log(JSON.stringify({ joined: read, played, bad: bad.length })); if (process.env.GAPS) console.log(bad.map((one) => `BAD ${one}`).join("\n"));
    assert.deepEqual(bad.slice(0, 5), []);
  });
}
