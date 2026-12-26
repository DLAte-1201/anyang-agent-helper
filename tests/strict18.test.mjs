// The find of the eighteenth outside check: "My unit is 2025." moved the signing to 2025 and took the lease deadline off the list. A number is
// a year of the signing only when it stands alone or with a word of the signing, and nothing else is in the sentence.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Desk, desk } from "../desk.js";
import { SAY } from "../visitor.js";
import { empty, goOn, play, setToday } from "./play.mjs";

const T = {
  en: ["I am a Korean citizen.", "I rent.", "I signed the lease on December 4.", "I moved on December 20.", "Make my checklist."], ko: ["저는 한국인이에요", "월세예요", "12월 4일에 계약했어요", "12월 20일에 이사했어요", "체크리스트를 만들어 주세요."],
  es: ["Soy ciudadano coreano.", "Vivo de alquiler.", "Firmé el contrato el 4 de diciembre.", "Me mudé el 20 de diciembre.", "Haz mi lista."],
}; T.zh = T.en; T.vi = T.en;
const store = () => { const kept = new Map(); return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) }; };
const days = (one = desk) => [one.move?.date.date, one.move?.signed, one.current()[0]?.due?.date, one.current()[1]?.due?.date], OLD = ["2026-12-20", "2026-12-04", "2027-01-04", "2027-01-04"];
/** The sentence after a saved list, then the wish again: what a "still?" question offers is pressed, every dialog is agreed to. */
async function after(lang, word) {
  empty(); desk.storage = store(); const chat = [...T[lang]]; await play(chat); assert.deepEqual(days(), OLD); chat.push(word); let reply = await goOn(chat); const at = days(); chat.push(T[lang][4]); reply = await goOn(chat);
  for (let k = 0; k < 4 && reply.question; k++) { const { slot, options } = reply.question; chat.push(options[0] || (slot === "moveDay" ? SAY.moveDay(OLD[0], lang === "ko" || lang === "es" ? lang : "en") : SAY.signed(OLD[1], lang === "ko" || lang === "es" ? lang : "en"))); reply = await goOn(chat); }
  return [at, days(), days(new Desk({ storage: desk.storage, now: desk.now }))];
}
const NONE = {
  en: ["My unit is 2025.", "Room 2025", "I live in flat 2025.", "Floor 2025", "Building 2025", "The deposit is 2025.", "The rent is 2025 won", "My phone ends in 2025.", "2025 Main Street", "It costs 2025.", "The lease number is 2025.", "My lease is for unit 2025.", "I was born in 2025.", "I came to Korea last year.", "2025?"],
  ko: ["저는 2025호예요", "2025동이에요", "2025호", "보증금은 2025만원이에요", "전화번호 뒷자리가 2025예요", "계약한 집은 2025호예요", "2025번 버스 타요", "작년에 한국에 왔어요"],
  es: ["Piso 2025.", "Apartamento 2025", "Vivo en la calle 2025.", "El contrato es por 2025 wones.", "La fianza es 2025.", "Llegué el año pasado."],
  zh: ["我住2025号房", "房间号是2025", "押金是2025"], vi: ["Phòng 2025", "Căn hộ số 2025", "Tiền cọc là 2025"],
};
const REAL = {
  en: ["2025", "In 2025.", "last year", "It was 2025.", "The lease is from 2025.", "Not 2026 but 2025.", "I signed the lease last year."], ko: ["2025년", "작년이요", "계약은 2025년이에요", "2026년 말고 2025년이요", "2026년이 아니라 2025년에 계약했어요"],
  es: ["en 2025", "el año pasado", "Firmé el contrato en 2025.", "No 2026 sino 2025."], zh: ["2025年", "去年", "不是2026年，是2025年"], vi: ["năm 2025", "năm ngoái", "hợp đồng ký năm 2025"],
};
for (const lang of Object.keys(NONE)) test(`${lang}: a number that is no year changes nothing on the saved list`, async () => {
  setToday("2026-12-26"); try { for (const word of NONE[lang]) assert.deepEqual(await after(lang, word), [OLD, OLD, OLD], word); } finally { desk.storage = null; empty(); }
});
for (const lang of Object.keys(REAL)) test(`${lang}: the year of the signing, told as one, does`, async () => {
  setToday("2026-12-26"); try { for (const word of REAL[lang]) { const [, now, reloaded] = await after(lang, word); assert.deepEqual([now, reloaded], [["2026-12-20", "2025-12-04", "2027-01-04", undefined], ["2026-12-20", "2025-12-04", "2027-01-04", undefined]], word); } } finally { desk.storage = null; empty(); }
});
test("a unit number leaves the days of the chat alone and marks nothing", async () => {
  setToday("2026-12-26"); try { for (const [lang, word] of [["en", "My unit is 2025."], ["ko", "저는 2025호예요"], ["es", "Piso 2025."], ["en", "Room 301"], ["ko", "101동 1203호예요"]]) { empty(); const chat = [...T[lang], word]; await play(chat); assert.deepEqual(days(), OLD, word); assert.ok(!desk.current().some((task) => task.doubt), word); assert.equal((await goOn([...chat, T[lang][4]])).question, null, word); } } finally { empty(); }
});
