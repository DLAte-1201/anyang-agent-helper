import assert from "node:assert/strict";
import { test } from "node:test";
import { empty, play, setToday } from "./play.mjs";

const answer = async (texts, more = {}) => { setToday("2026-12-27"); empty(); return (await play(texts, { answer: false, ...more })).content; };
const CHATS = {
  ko: { who: "저는 등록외국인이에요", home: "월세예요", sign: "2026년 12월 22일에 계약했어요", move: "2027년 1월 29일에 이사해요", days: [/2027년 2월 15일\(월\)/, /2027년 1월 21일\(목\)/] },
  en: { who: "I am a registered foreign resident.", home: "I rent.", sign: "I signed the lease on December 22, 2026.", move: "I move in on January 29, 2027.", days: [/Mon, Feb 15, 2027/, /Thu, Jan 21, 2027/] },
  es: { who: "Soy residente extranjero registrado.", home: "Vivo de alquiler.", sign: "Firmé el contrato el 22 de diciembre de 2026.", move: "Me mudo el 29 de enero de 2027.", days: [/lunes, 15 de febrero de 2027/, /jueves, 21 de enero de 2027/] },
};
test("the signing day and then the moving day, each told alone, bring both last days", async () => {
  for (const [lang, { who, home, sign, move, days }] of Object.entries(CHATS)) for (const chat of [[who, home, sign, move], [who, sign, move]]) { const text = await answer(chat); for (const day of days) assert.match(text, day, `${lang} ${chat.length}`); }
});
test("a signing day told alone in Korean is about the lease report, as in English and Spanish", async () => {
  for (const { who, home, sign, days } of Object.values(CHATS)) { const text = await answer([who, home, sign]); assert.match(text, days[1]); assert.doesNotMatch(text, days[0]); }
});
test("a contract for another thing brings no lease report", async () => {
  for (const text of ["2026년 12월 22일에 휴대폰 계약했어요", "12월 22일에 인터넷 계약했어요", "헬스장 12월 22일에 계약했어요"]) assert.doesNotMatch(await answer([text]), /임대차신고|주택임대차/, text);
});
test("a question for the lease report alone stays one, also when the moving day is told after it", async () => {
  const text = await answer(["I signed the lease on December 22, 2026. When is the lease report due?", "I move in on January 29, 2027."]); assert.match(text, /Thu, Jan 21, 2027/); assert.doesNotMatch(text, /Feb 15, 2027/);
});
test("words that cannot be read for certain bring a route only when they speak of a ride", async () => {
  const desks = ["website_plan_route"];
  for (const text of ["toi moi den Anyang", "Tôi mới đến Anyang", "我刚到安养", "Ich bin neu in Anyang"]) assert.doesNotMatch(await answer([text], { desks }), /Take Line/, text);
  for (const text of ["坐地铁怎么去安养", "坐捷運到安養怎麼走", "Đi tàu điện ngầm đến Anyang thế nào?", "di tau dien den Anyang", "Wie fahre ich von Seoksu nach Gwanak?", "Mit der U-Bahn nach Anyang bitte"]) assert.match(await answer([text], { desks }), /Take Line/, text);
});
