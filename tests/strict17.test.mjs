// The finds of the seventeenth outside check. "I have a Switch." exchanged the two days, "Both days are incorrect." was not heard, and a
// signing day without its year was counted as one of this year.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Desk, desk } from "../desk.js";
import { SAY } from "../visitor.js";
import { empty, goOn, play, setToday } from "./play.mjs";

const PLAN = { en: "Make my checklist.", ko: "체크리스트를 만들어 주세요.", es: "Haz mi lista." }, PAIR = (lang) => SAY.both("2026-12-03", "2026-12-20", lang);
const DAYS = { en: ["I signed the lease on December 3.", "I moved on December 20."], ko: ["12월 3일에 계약했어요", "12월 20일에 이사했어요"], es: ["Firmé el contrato el 3 de diciembre.", "Me mudé el 20 de diciembre."] };
const store = () => { const kept = new Map(); return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) }; };
const base = (lang) => [SAY.status[lang][0], SAY.home[lang][0], ...DAYS[lang]];
/** Goes on until there is a list: takes the only day button, says that a strange name is in Anyang, or gives the day that is meant. */
async function toList(chat, lang, [move, sign], seen = []) {
  let reply = await play(chat);
  for (let k = 0; k < 8 && !desk.move; k++) { const { slot, options = [], years } = reply.question || {}; if (slot === "moveDay" || slot === "signed") seen.push(...options); chat.push(!slot ? PLAN[lang] : slot === "town" ? SAY.town[lang][0] : slot === "status" ? SAY.status[lang][0] : slot === "home" ? SAY.home[lang][0] : years ? SAY.signed(sign, lang) : options.length === 1 ? options[0] : slot === "moveDay" ? SAY.moveDay(move, lang) : SAY.signed(sign, lang)); reply = await goOn(chat); }
  return [desk.move?.date.date, desk.move?.signed];
}

test("ten unrelated sentences and more change neither day, up to the list, and offer no exchange", async () => {
  setToday("2026-12-26");
  for (const [lang, words] of [["en", ["I have a Switch.", "They have a Switch.", "The light switch is broken.", "Both rooms have a light switch.", "The delivery date was swapped.", "The delivery date is wrong.", "Both delivery dates are wrong.", "I need a swap.", "They swapped my shift.", "The bus goes the other way round.", "I reversed the car.", "We switched the days of our yoga class.", "I exchanged gifts with them."]], ["ko", ["스위치가 있어요", "전등 스위치가 고장났어요", "배송 날짜가 바뀌었어요", "근무 날짜를 바꿨어요", "둘이 서로 옷을 바꿔 입었어요"]], ["es", ["Tengo una Switch.", "La fecha de entrega está cambiada."]]]) for (const word of words) {
    empty(); const seen = [], days = await toList([...base(lang), word, PLAN[lang]], lang, ["2026-12-20", "2026-12-03"], seen); assert.ok(!seen.includes(PAIR(lang)), word); assert.deepEqual(days, ["2026-12-20", "2026-12-03"], word);
  }
});

test("a sentence about the two days still offers the exchange, one in doubt asks the plain question", async () => {
  setToday("2026-12-26"); const ask = async (lang, word) => { empty(); return (await play([...base(lang), word, PLAN[lang]])).question; };
  for (const [lang, words] of [["en", ["I switched the two dates.", "I swapped the move and lease dates.", "I swapped the dates by accident.", "The days are the wrong way round.", "They are swapped.", "I had them backwards.", "I swapped signing and moving."]], ["ko", ["이사일과 계약일을 서로 바꿔 말했어요", "날짜 두 개를 바꿔 썼어요", "둘이 바뀌었어요"]], ["es", ["Las fechas están al revés."]]]) for (const word of words) assert.deepEqual((await ask(lang, word))?.options, [PAIR(lang)], word);
  for (const [lang, words] of [["en", ["the other way round", "vice versa"]], ["ko", ["바뀌었어요", "거꾸로예요"]]]) for (const word of words) { const question = await ask(lang, word); assert.equal(question?.slot, "moveDay", word); assert.deepEqual(question.options, [], word); }
  // The wish for a list in Spanish leaves the days alone, too.
  empty(); await play([...base("es").slice(0, 2), "Firmé el contrato el 3 de diciembre de 2026.", "Me mudé el 20 de diciembre.", PLAN.es]); assert.deepEqual([desk.move?.date.date, desk.move?.signed], ["2026-12-20", "2026-12-03"]);
  // "Them" is the days only when nothing else was spoken of.
  empty(); assert.ok(!(await play([...base("en"), "How much is a desk and a lamp?", "I swapped them.", PLAN.en])).question?.options.includes(PAIR("en")));
});

test("both days said to be wrong opens both questions, in the same chat and over a saved list", async () => {
  setToday("2026-12-26");
  try {
    for (const [lang, word] of [["en", "Both days are incorrect."], ["en", "I got both dates wrong."], ["en", "The two dates are not right."], ["ko", "두 날짜 다 틀렸어요"], ["es", "Las dos fechas son un error, no son esas fechas."]]) for (const fresh of [false, true]) {
      empty(); desk.storage = store(); let chat = [...base(lang).slice(0, 2), SAY.moveDay("2026-12-20", lang), SAY.signed("2026-12-03", lang), PLAN[lang]];
      await play(chat); assert.equal(desk.current().length, 3, word); if (fresh) chat = []; chat.push(word); let { question } = fresh ? await play(chat, { answer: false }) : await goOn(chat, { answer: false });
      assert.deepEqual([question?.slot, question?.options], ["moveDay", []], `${word} ${fresh}`); assert.deepEqual(new Desk({ storage: desk.storage, now: desk.now }).current().filter((task) => task.doubt).length, 2, word);
      chat.push(SAY.moveDay("2026-12-10", lang)); ({ question } = await goOn(chat, { answer: false })); assert.deepEqual([question?.slot, question?.options], ["signed", []], `${word} ${fresh} second`);
    }
  } finally { desk.storage = null; empty(); }
});

test("a signing day without its year is asked for before it is counted, and one press or word settles it", async () => {
  setToday("2026-12-26"); const start = (day) => ["I am a Korean citizen.", "I rent.", `I signed the lease on ${day}.`, "I moved on December 20.", PLAN.en];
  for (const [day, md] of [["November 21", "11-21"], ["December 25", "12-25"], ["December 26", "12-26"], ["December 3", "12-03"]]) {
    empty(); const chat = start(day), { question, content } = await play(chat); assert.deepEqual([question.slot, question.options], ["signed", [SAY.signed(`2026-${md}`, "en"), SAY.signed(`2025-${md}`, "en")]], day); assert.match(content, /In which year did you sign the lease\?/); assert.equal(desk.move, null);
    for (const [said, year] of [[question.options[0], 2026], [question.options[1], 2025], ["2025", 2025], ["last year", 2025], ["In 2026.", 2026], [`${day}, 2025`, 2025]]) { empty(); await play(chat); await goOn([...chat, said]); if (!desk.move) await goOn([...chat, said, PLAN.en]); assert.deepEqual([desk.move?.date.date, desk.move?.signed], ["2026-12-20", `${year}-${md}`], `${day} ${said}`); }
  }
  const ko = ["저는 한국인이에요", "월세예요", "11월 21일에 계약했어요", "12월 20일에 이사했어요", PLAN.ko]; empty(); assert.deepEqual((await play(ko)).question.options, [SAY.signed("2026-11-21", "ko"), SAY.signed("2025-11-21", "ko")]); await goOn([...ko, "작년이요"]); assert.equal(desk.move?.signed, "2025-11-21");
  // The year is told, by a number, a word or the weekday, or the day is still to come: nothing to ask.
  for (const day of ["November 21, 2026", "2026-11-21", "Saturday, November 21"]) { empty(); await play(start(day)); assert.equal(desk.move?.signed, "2026-11-21", day); }
  empty(); await play([...start("December 3").slice(0, 2), "I sign the lease on January 5.", "I move on January 9.", PLAN.en]); assert.equal(desk.move?.signed, "2027-01-05");
  // Another day behind the question is no year, and one who passes over it gets the list without that last day.
  empty(); await play(start("December 3")); await goOn([...start("December 3"), "January 9"]); assert.notEqual(desk.move?.signed, "2027-01-09");
  empty(); await play(start("December 3")); await goOn([...start("December 3"), PLAN.en]); assert.deepEqual([desk.move?.date.date, desk.move?.signed], ["2026-12-20", undefined]);
  // Asked for the lease report alone: no last day before the year is known.
  empty(); assert.doesNotMatch((await play(["I signed the lease on November 21. When must I report the lease?"])).content, /Do it by|last day was/);
});
