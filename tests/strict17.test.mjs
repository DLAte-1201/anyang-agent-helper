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

const chat = (day, move = "I moved on December 20.") => ["I am a Korean citizen.", "I rent.", `I signed the lease on ${day}.`, move, PLAN.en], signed = () => [desk.move?.date.date, desk.move?.signed];
test("a signing day without its year is this year's when it stands near the move, and the page says so before it saves", async () => {
  setToday("2026-12-26");
  // 120 days before the move and 30 after it are the limits. The three first ones are the days of the outside check.
  for (const [day, date, move] of [["November 21", "2026-11-21"], ["December 25", "2026-12-25"], ["December 26", "2026-12-26"], ["December 3", "2026-12-03"], ["August 22", "2026-08-22"], ["December 20", "2026-12-20", "I moved on November 20."], ["December 20", "2026-12-20", "I move on January 9."]]) {
    empty(); const { dialogs, content, question } = await play(chat(day, move)); assert.equal(question, null, day); assert.equal(desk.move?.signed, date, day);
    assert.match(dialogs[0].items.join("\n"), /Contract date of the lease: \w+, \w+ \d+, 2026, this year taken because you named none/, day); assert.match(content, /so I took 2026\. If it was 2025, tell me/, day);
  }
  // The visitor who meant last year says it in a word, and the next list has it.
  for (const word of ["It was 2025.", "2025", "last year", "That was last year."]) { empty(); const all = [...chat("November 21"), word, PLAN.en]; await play(all); assert.deepEqual(signed(), ["2026-12-20", "2025-11-21"], word); }
  for (const [lang, all, note] of [["ko", ["저는 한국인이에요", "월세예요", "11월 21일에 계약했어요", "12월 20일에 이사했어요", PLAN.ko], /2026년으로 계산했습니다\. 2025년이면/], ["es", ["Soy ciudadano coreano.", "Vivo de alquiler.", "Firmé el contrato el 21 de noviembre.", "Me mudé el 20 de diciembre.", PLAN.es], /he tomado 2026\. Si fue en 2025/]]) { empty(); assert.match((await play(all)).content, note, lang); await goOn([...all, lang === "ko" ? "작년이요" : "el año pasado"]); await goOn([...all, lang === "ko" ? "작년이요" : "el año pasado", PLAN[lang]]); assert.equal(desk.move?.signed, "2025-11-21", lang); }
});

test("a year told anywhere for the signing wins, and without a fitting move the year is asked for", async () => {
  setToday("2026-12-26");
  for (const [all, date] of [[["I signed the lease in 2025.", "I signed the lease on November 21."], "2025-11-21"], [["I signed the lease on November 21.", "That was last year."], "2025-11-21"], [["The lease is from 2025.", "I signed on December 3."], "2025-12-03"], [["I signed on November 21, 2025."], "2025-11-21"], [["I signed the lease on Saturday, November 21."], "2026-11-21"]]) { empty(); const { content } = await play([...chat("x").slice(0, 2), ...all, "I moved on December 20.", PLAN.en]); assert.deepEqual(signed(), ["2026-12-20", date], all.join()); assert.doesNotMatch(content, /so I took/); }
  // Further away than that, or a move of another year: one press or word settles it.
  for (const [day, md, move, moved] of [["August 21", "08-21", undefined, "2026-12-20"], ["December 21", "12-21", "I moved on November 20.", "2026-11-20"], ["December 3", "12-03", "I moved on 2025-12-28.", "2025-12-28"]]) for (const [said, year] of [[0, 2026], [1, 2025], ["2025", 2025], ["In 2026.", 2026], [`${day}, 2025`, 2025]]) {
    empty(); const all = chat(day, move), { question, content } = await play(all); assert.deepEqual([question?.slot, question?.options], ["signed", [SAY.signed(`2026-${md}`, "en"), SAY.signed(`2025-${md}`, "en")]], day); assert.match(content, /In which year did you sign the lease\?/); assert.equal(desk.move, null);
    const word = question.options[said] || said; await goOn([...all, word]); if (!desk.move) await goOn([...all, word, PLAN.en]); assert.deepEqual(signed(), [moved, `${year}-${md}`], `${day} ${word}`);
  }
  // No moving day is known: no last day before the year is. With one beside it there is nothing to ask.
  empty(); const alone = await play(["I signed the lease on November 21. When must I report the lease?"]); assert.equal(alone.question?.slot, "signed"); assert.doesNotMatch(alone.content, /Do it by|last day was/);
  // Another day behind the question is no year, and one who passes over it gets the list without that last day.
  empty(); await play(chat("August 21")); await goOn([...chat("August 21"), "January 9"]); assert.notEqual(desk.move?.signed, "2027-01-09");
  empty(); await play(chat("August 21")); await goOn([...chat("August 21"), PLAN.en]); assert.deepEqual(signed(), ["2026-12-20", undefined]);
});
