// The eleventh outside check, mended by structure and not by wording. A last day needs a message in which a white list knows every
// word, a price or a step needs a whole and ordinary thing, and every last day names the day it was counted from.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FEES, ITEMS } from "../data.js";
import { desk } from "../desk.js";
import { ITEMS_ES } from "../spanish.js";
import { SAY } from "../visitor.js";
import { grade } from "./grade.mjs";
import { asksBack, empty, play, setToday } from "./play.mjs";

const say = async (...messages) => { setToday("2026-12-26"); empty(); return play(messages); };
const LAST = /기한은 20|Do it by |a más tardar el \p{L}+,|[Ll]ast day was |El último día fue|마지막 날은 20/u;
/** The messages of the reader for which a wrong last day was shown. Day: one that has to be among the buttons, or "" where none is found. */
const LATE = [
  ["한국인 전입신고 기한 2026-12-29 이사 정정 2026-12-09", "12월 9일"], ["한국인 12월 24일로 잡았다 세 주 먼저 이사했어요 전입 신고 마지막날", ""], ["외국인 12월22일 이사로 썼는데 실은 이달 첫날 이사했어요 체류지변경 마감", "12월 1일"],
  ["외국인 체류지 변경신고 언제까지 12월 23일에서 삼 주 당겨 이사", ""], ["임대차 신고 기한 12월 3일 딱 한달 전 계약했어요", ""], ["임대차 신고 기한 궁금해요 || 11월23일 계약했어요 || 날짜 정정 11월3일", "11월 3일"],
  ["12월23일 이사로 적었는데 다시 보니 초하루에 들어갔어요 전입신고 마감? || 저는 대한민국 국민이에요.", ""], ["12월 23일 이사 오타예요 앞에 2 빼주세요 전입신고 언제까지? || 저는 대한민국 국민이에요.", ""], ["12월 9일에서 이틀 앞으로 이사일 변경했는데 전입신고 끝나는날 || 저는 대한민국 국민이에요.", ""],
  ["외국인 체류지 변경신고 언제까지 12월 23일에서 삼 주 당겨 이사 || 저는 등록외국인이에요.", ""],
];
test("the late days of the reader: no last day, a question with the days that were found", async () => {
  for (const [text, day] of LATE) { const reply = await say(...text.split(" || ")); assert.doesNotMatch(reply.content, LAST, text); assert.ok(["moveDay", "signed", "status"].includes(reply.question?.slot), text); if (day) assert.ok(reply.question.options.some((one) => one.includes(day)), `${text} ${reply.question.options}`); }
});
test("a word the white list does not know, beside the day or anywhere else, means a question", async () => {
  const base = { ko: "한국인 12월 20일에 이사했어요 전입신고 언제까지예요", en: "I am Korean. I moved on December 20. When is the last day to report?", es: "Soy coreana. Me mudé el 20 de diciembre. ¿Hasta cuándo declaro?" };
  for (const text of Object.values(base)) assert.match((await say(text)).content, LAST, text);
  const words = { ko: ["말고", "이틀 전", "9일", "12월 9일", "쯤", "잘못", "계약", "집주인", "엿새", "안", "음력", "(월)", "그르칭"], en: ["not", "a week earlier", "around", "Dec 9", "9", "planned", "Monday", "typo", "glorp"], es: ["no", "una semana antes", "casi", "ayer", "el 9", "glorp"] };
  for (const [lang, list] of Object.entries(words)) { const parts = base[lang].split(" "); for (const word of list) for (let i = lang === "ko" ? 0 : 3; i <= (lang === "ko" ? 4 : 8); i++) { if (word === "계약" && i === 4) continue; const text = [...parts.slice(0, i), word, ...parts.slice(i)].join(" "), reply = await say(text); assert.doesNotMatch(reply.content, LAST, text); } }
  for (const text of ["한국인 이사했어요 12월 20일까지 전입신고 하나요", "한국인 전입신고 마감 12월 29일 이사했어요", "한국인 이사했어요 12월 20일에 신고하면 되나요", "한국인 이사 12월 20일? 전입신고 언제까지", "I am Korean. I moved, is December 20 the last day to report?", "I am Korean and moved in by December 20. Last day to report?", "I am Korean. I moved to a new house contract date December 20. Last day?"]) assert.doesNotMatch((await say(text)).content, LAST, text);
});
test("the button settles the day, a later doubt opens it again, and a day kept is shown before it is used", async () => {
  const wrong = "한국인 전입신고 기한 2026-12-29 이사 정정 2026-12-09", pressed = await say(wrong, "이사하는 날은 2026년 12월 9일 수요일이에요."); assert.match(pressed.content, /12월 23일/); assert.doesNotMatch(pressed.content, /1월 12일/);
  for (const more of ["아 이틀 먼저였어요", "날짜 틀렸어요", "아니 10일이요"]) { const again = await say(wrong, "이사하는 날은 2026년 12월 9일 수요일이에요.", more, "전입신고 언제까지예요"); assert.doesNotMatch(again.content, LAST, more); assert.equal(again.question?.slot, "moveDay", more); }
  assert.match((await say("12월 20일에 이사했어요 전입신고 언제까지", "저는 대한민국 국민이에요.")).content, /입력하신 이사일: 2026년 12월 20일[^]*이사일\(2026년 12월 20일\(일\)\) 기준으로 신고 기한은 2027년 1월 4일/);
  assert.match((await say("I moved on December 20. When must I report?", "I am a Korean citizen.")).content, /You told me earlier when you move: Sunday, December 20, 2026/);
});
test("every last day names the day it was counted from in the same sentence", async () => {
  for (const [text, both] of [["한국인 12월 20일에 이사했어요 전입신고 언제까지예요", /2026년 12월 20일[^.\n]*기한은 2027년 1월 4일/], ["월세 계약 12월 5일에 했어요 임대차신고 언제까지예요", /계약일\(2026년 12월 5일\(토\)\) 기준으로 신고 기한은 2027년 1월 4일/], ["I am Korean. I moved on December 20. When is the last day to report?", /Do it by Mon, Jan 4, 2027, counted from your moving day, Sun, Dec 20, 2026\./], ["I signed my lease on December 5. When is the last day to report it?", /Do it by Mon, Jan 4, 2027, counted from the day you signed, Sat, Dec 5, 2026\./], ["Soy coreana. Me mudé el 20 de diciembre. ¿Hasta cuándo declaro?", /4 de enero de 2027, contado desde el día de la mudanza, domingo, 20 de diciembre de 2026/]]) assert.match((await say(text)).content, both, text);
  setToday("2026-12-26"); for (const signed of ["", "2026-12-05"]) for (const task of desk.previewMove({ moveDate: "2026-12-20", status: "citizen", renting: true, signed }).checklist) if (task.due) assert.ok(task.from || task.signed, task.id);
});
test("sacks and bags by the city's table, https://www.anyang.go.kr/main/contents.do?key=4993", async () => {
  for (const [text, yes] of [["불연성 마대 20리터 얼마예요", /20 L 1,000원/], ["안양 불연성 쓰레기봉투 20L 가격", /20 L 1,000원/], ["20리터 일반 아니고 불연성 마대 얼마인가요", /20 L 1,000원/], ["How much is the sack for non-burnable waste?", /20 L 1,000 won/], ["음식물 봉투 1리터 반짜리 얼마야", /1\.5 L 50원/], ["재사용 종량제봉투 10리터 얼마예요", /10 L 300원/], ["가내공업용 75리터 봉투 가격", /75 L 2,100원/]]) { const { content } = await say(text); assert.match(content, yes, text); if (/마대|불연성|non-burnable/.test(text)) assert.doesNotMatch(content, /550/, text); }
});
test("damaged, partial, kept or unknown: no price and no free pickup", async () => {
  for (const text of ["훼손된 세탁기 스티커 가격은?", "안마의자 부서졌어요 버리려면 얼마죠", "컴퓨터 모니터 깨졌는데 스티커 얼마예요", "액정 깨진 55인치 티비 버리는 비용", "가습기 깨진거 버리는 스티커 비용", "그냥 의자가 아니라 부서진 안마의자 수거 가격", "훼손된 에어컨 20평형 폐기비용은 얼마?", "세탁기 무료 수거 돼요? || 훼손됐어요 스티커 가격은요", "파손된 티비 버리는 값 || 얼마예요"]) { const { content } = await say(...text.split(" || ")); assert.match(content, /무상수거 대상이 아닙니다[^]*031-8045-7000/, text); assert.doesNotMatch(content, /1599-0903|배출 방법은/, text); }
  for (const text of ["식탁은 두고 식탁의자만 하나 폐기할건데 가격은요", "소파 한쪽만 버리는 값", "소파 유리 버리는 값 얼마예요", "How do I get rid of a toy washing machine?", "How much for a sofa with no legs?", "낚시용 아이스박스 폐기 비용", "세탁기는 새 집에 가져가요"]) { const reply = await say(text); assert.ok(asksBack(reply), text); assert.doesNotMatch(reply.content, /\d,000|배출 방법은|1599-0903/, text); }
  const chat = await say("신발장 버릴때 얼마예요", "화장대로 변경", "카시트는요"); assert.doesNotMatch(chat.content + (chat.question?.options || ""), /신발장|화장대/);
  assert.match((await say("고장난 냉장고 버리려면 어떻게 해요")).content, /1599-0903[^]*훼손된 제품은 무상으로 배출할 수 없습니다/);
});
test("the button for each thing gives its answer and never the same question again", async () => {
  const ask = { en: (name) => `How do I throw this away: ${name}?`, ko: (name) => `${name} 어떻게 버려요?`, es: (name) => `¿Cómo tiro esto: ${name}?` };
  for (const lang of ["en", "ko", "es"]) for (const name of [...FEES.map((fee) => fee[lang]), ...ITEMS.filter((item) => item.id !== "mirror").map((item) => (lang === "es" ? ITEMS_ES[item.id].name : item[lang]))]) { const { question } = await say(ask[lang](name)); assert.equal(question, null, `${lang} ${name}`); }
  for (const lang of ["en", "ko", "es"]) for (const slot of ["moveDay", "signed"]) { const { question } = await say(SAY[slot]("2026-12-09", lang), lang === "ko" ? "전입신고 언제까지예요" : lang === "en" ? "When must I report my move?" : "¿Hasta cuándo declaro la mudanza?"); assert.notEqual(slot === "moveDay" && question?.slot, "moveDay", `${lang} ${slot}`); }
});
test("150 fresh messages, 60 of them with odd days: none wrong", async () => {
  const all = { right: 0, asked: 0, referred: 0, wrong: 0 }, bad = [];
  for (const line of readFileSync(new URL("fresh12-messages.txt", import.meta.url), "utf8").trim().split(/\r?\n/)) { const [, want, text] = line.split("\t"), turns = text.split(" || "), [mark, why] = grade(want, await say(...turns), turns.length > 1); all[mark]++; if (mark === "wrong") bad.push(`${text} | ${why}`); }
  if (process.env.COUNT) console.log(JSON.stringify(all));
  assert.deepEqual(bad, []); assert.ok(all.right >= 85, JSON.stringify(all));
});
test("the Korean line names the right kind of day, and says typed or picked as it was", async () => {
  for (const [text, line] of [["외국인등록증 있어요 12월 20일에 이사했어요 신고 언제까지예요", "체류지를 옮긴 날(2026년 12월 20일(일)) 기준으로 신고 기한은 2027년 1월 4일"], ["국내거소신고증 있어요 12월 20일에 이사했어요 신고 언제까지예요", "거소를 옮긴 날(2026년 12월 20일(일)) 기준으로 신고 기한은 2027년 1월 4일"]]) { const { content } = await say(text); assert.ok(content.includes(line), text); assert.doesNotMatch(content, /이사일\(/); }
  const { content } = await say("이사하는 날은 2026년 12월 20일 일요일이에요.", "저는 대한민국 국민이에요.", "전입신고 언제까지예요"); assert.match(content, /고르신 이사일: 2026년 12월 20일/); assert.doesNotMatch(content, /입력하신/);
});
// Where a day is moved, put right or counted, the bare day never stands alone on a button.
const MOVED = [
  ["한국인 12월 21일보다 두 주 이르게 이사했어요 전입신고 언제까지", "12월 7일", "두 주 이르게"], ["한국인 12월 23일에서 삼 주 당겨 이사 전입신고 언제까지", "12월 2일", "삼 주 당겨"], ["한국인 12월 21일에 이사했어요 전입신고 언제까지 || 아 일주일 빨랐어요", "12월 14일", "일주일 빨랐"], ["I have a residence card. Planned Dec 23, brought forward by seven days. Deadline for reporting my move?", "December 16", "brought forward by seven days"],
  ["I am Korean. I moved the day after December 9. Last day to report?", "December 10", "the day after"], ["I hold an ARC. Moved three weeks ahead of January 2. Last day to report?", "December 12, 2026", "three weeks ahead of"], ["I am Korean. I moved on December 20. When must I report? || Sorry, make that ten days earlier.", "December 10", "ten days earlier"], ["Soy coreana. Me mudé una semana antes del 23 de diciembre. ¿Último día para declararlo?", "16 de diciembre", "una semana antes"],
  ["한국인 12월 20일에서 며칠 당겨 이사 전입신고 언제까지", ""], ["한국인 12월 20일 이사가 미뤄졌어요 전입신고 언제까지", ""], ["한국인 12월 20일에서 일주일 당겼다가 이틀 미뤄 이사 전입신고 언제까지", ""], ["한국인 12월 20일 이사 날짜 틀렸어요 전입신고 언제까지", ""], ["한국인 12월 20일에서 이틀쯤 먼저 이사 전입신고 언제까지", ""], ["월세 계약 12월 20일에 했어요 임대차신고 언제까지예요 || 다시 보니 한 달 전이네요", ""], ["I am Korean. I moved two or three days after December 9. Last day to report?", ""], ["I am Korean. December 20 was postponed. When do I report my move?", ""], ["한국인 12월 9일에 이사 열흘 전에 계약 전입신고 언제까지", ""],
];
test("a moved day: the worked-out day with the visitor's words beside the bare one, or only the date box", async () => {
  for (const [text, day, words] of MOVED) { const { content, question } = await say(...text.split(" || ")); assert.ok(["moveDay", "signed"].includes(question?.slot), text); assert.doesNotMatch(content, LAST, text); if (!day) { assert.deepEqual(question.options, [], text); continue; } assert.equal(question.options.length, 2, text); const at = question.options.findIndex((one) => one.includes(day)); assert.ok(at >= 0, `${text} ${question.options}`); assert.ok(question.labels[at].includes(words) && question.labels[at].includes(day), text); assert.ok(!question.labels[1 - at].includes(words), text); }
});
test("a new message that moves its own day takes no day from the messages before it", async () => {
  const first = ["외국인등록증 있어요 전입신고 언제까지", "이사하는 날은 2026년 12월 16일 수요일이에요."];
  const open = await say(...first, "12월 20일에서 며칠 당겨 이사 전입신고 언제까지"); assert.equal(open.question?.slot, "moveDay"); assert.deepEqual(open.question.options, []);
  const moved = await say(...first, "12월 20일에서 일주일 당겨 이사 전입신고 언제까지"); assert.equal(moved.question.options.length, 2); assert.match(moved.question.labels[0], /12월 13일[^]*일주일 당겨/); assert.match(moved.question.labels[1], /12월 20일/);
  assert.match((await say(...first, "전입신고 언제까지예요")).content, /고르신 체류지를 옮긴 날: 2026년 12월 16일/);
});
