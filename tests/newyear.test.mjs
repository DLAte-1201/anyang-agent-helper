// The city collects no household waste from December 31, 2026 to January 2, 2027 (notice 466167). The line leaves by itself on January 4.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { wasteNotice } from "../plain.js";
import { into } from "../tongue-speak.js";
import { OWN_TEXTS, empty, play, setToday } from "./play.mjs";

const LINE = { en: /December 31, 2026, to Saturday, January 2, 2027.*Sunday, January 3, after sunset/, ko: /12월 31일\(목\)부터 2027년 1월 2일\(토\).*1월 3일\(일\) 해가 진 뒤/, es: /31 de diciembre de 2026.*2 de enero de 2027.*3 de enero, después de la puesta de sol/ };
const says = { en: "How do I throw away a sofa?", ko: "소파 어떻게 버려요", es: "¿Cómo tiro un sofá?" }, on = async (day, text) => { setToday(day); empty(); return (await play([text])).content; };
test("the line stands from December 27 to January 3 and is gone on January 4, on the page and in the chat", async () => {
  for (const [lang, line] of Object.entries(LINE)) {
    for (const day of ["2026-12-27", "2026-12-31", "2027-01-02", "2027-01-03"]) { setToday(day); assert.match(wasteNotice(desk.today(), lang).text, line, day); const text = await on(day, says[lang]); assert.match(text, line, `${day} ${lang}`); assert.equal(text.split("nttNo=466167").length, 2, "its page once"); }
    for (const day of ["2026-12-26", "2027-01-04", "2027-12-31"]) { setToday(day); assert.equal(wasteNotice(desk.today(), lang), null, day); assert.doesNotMatch(await on(day, says[lang]), /466167/, day); }
  }
});
test("it turns with the Korean day", () => { desk.now = () => Date.parse("2027-01-03T14:59:00Z"); assert.ok(wasteNotice(desk.today(), "en")); desk.now = () => Date.parse("2027-01-03T15:00:00Z"); assert.equal(wasteNotice(desk.today(), "en"), null); });
test("a question for the days of collection gets it, a question about moving or the subway does not", async () => {
  for (const text of ["When do I put out the trash?", "쓰레기 언제 내놔요", "¿Cuándo saco la basura?", "Wie entsorge ich ein Sofa?", "이사 쓰레기 한꺼번에 버려도 돼요"]) assert.match(await on("2026-12-30", text), /466167/, text);
  for (const text of ["I am a Korean citizen and I moved on December 20. When must I report my move?", "이사 전입신고 언제까지예요"]) assert.doesNotMatch(await on("2026-12-30", text), /466167/, text);
});
test("Chinese and Vietnamese readers have it in their language, with every day", () => {
  setToday("2026-12-30"); const { text } = wasteNotice(desk.today(), "en");
  for (const [tongue, days] of [["zh-Hans", /2026年12月31日.*2027年1月2日.*1月3日/], ["zh-Hant", /2026年12月31日.*2027年1月2日.*1月3日/], ["vi", /31 tháng 12 năm 2026.*2 tháng 1 năm 2027.*3 tháng 1/]]) { const own = into(text, tongue, undefined, OWN_TEXTS); assert.match(own, days); assert.doesNotMatch(own, /household|waste/); }
});
