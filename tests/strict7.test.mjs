// The seventh outside check by kinds: every municipality of Korea, no errand dropped, a foreigner without a status, more ways
// to write a day, "not that but this", appliances taken apart. Then its 300 messages and 176 fresh ones of our own.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cityIn, townOf } from "../desk.js";
import { ALSO_WORDS, ONLY_WHOLE, TOWNS } from "../towns.js";
import { wantedIn } from "../reply.js";
import { grade } from "./grade.mjs";
import { asksBack, empty, play, setToday } from "./play.mjs";

const say = async (messages) => { setToday("2026-12-26"); empty(); return play(messages); };
for (const [name, file, least] of [["the 300 new messages of the seventh check", "strict7-messages.txt", 218], ["176 fresh ones, written before the repair", "fresh7-messages.txt", 130]]) test(`${name}: none wrong, and the everyday ones are answered`, async () => {
  const all = { right: 0, asked: 0, referred: 0, wrong: 0 }, plain = { right: 0, all: 0 }, bad = [];
  for (const line of readFileSync(new URL(file, import.meta.url), "utf8").trim().split(/\r?\n/)) {
    const [kind, want, text] = line.split("\t"), [mark, why] = grade(want, await say(text.split(" >> ")), text.includes(" >> "));
    all[mark]++; if (kind === "p") { plain.all++; if (mark === "right") plain.right++; } if (mark === "wrong") bad.push(`${text} | ${want} | ${why}`);
  }
  if (process.env.COUNT) console.log(JSON.stringify({ file, ...all, plain }));
  assert.deepEqual(bad, []); assert.ok(all.right >= least, JSON.stringify(all)); assert.ok(plain.right / plain.all > 0.78, JSON.stringify(plain));
});
test("every city, county and district of the official list is another town, by its full name and by its bare one", async () => {
  assert.equal(TOWNS.length, 244); assert.ok(!TOWNS.some((one) => /^(?:안양시|만안구|동안구)$/.test(one)));
  for (const full of TOWNS) {
    const stem = full.slice(0, -1);
    for (const text of [`${full} 매트리스 버리는 값`, `${full}에서 확정일자 받으면 얼마예요`, `안양 살지만 부모님 댁 ${full} 침대 버려요`]) assert.ok(townOf(text).city, text);
    if (ONLY_WHOLE.has(stem)) continue;
    const { city, ask } = townOf(`${stem} 매트리스 버리는 값`); assert.ok(ALSO_WORDS.has(stem) ? ask === stem : city, stem); assert.ok(townOf(`${stem}에서 매트리스 버리는 값`).city, stem);
  }
  for (const full of TOWNS.filter((_, i) => i % 6 === 0)) { const { content } = await say(`${full} 소파 버리는 값`); assert.match(content, /\b110\b/, full); assert.doesNotMatch(content, /\d,000|031-8045|key=/, full); }
  for (const text of ["고양이 모래 버리기", "소파 이천 원 맞죠", "동작 안 하는 냉장고 버리기", "이사 날짜 수정 부탁", "관악역에서 안양역 가는 법", "경주용 자전거 버리기", "영주권 있어요 이사 신고", "안양 만안구 의자", "동안구 의자", "안양동 의자", "서울에서 안양으로 이사 왔는데 소파"]) assert.deepEqual([cityIn(text), townOf(text)], ["", {}], text);
});
test("no errand is dropped in silence", async () => {
  for (const [text, ...all] of [["한국인 전입 미신고 과태료랑 전월세 미신고 과태료 둘다", /5만원 이하/, /2만원에서 30만원/], ["Anyang water move settlement and lease report deadline please", /2445/, /30 days/], ["등록외국인 이사 신고 기한이랑 안양 3인 소파 비용", /15일/, /4,000원/]]) { const { content } = await say(text); for (const one of all) assert.match(content, one, text); }
  for (const text of ["확정일자 비용", "How much is a fixed date stamp?", "우유팩 어떻게 버려요?", "Which papers do I bring to report my new address? I have an ARC."]) assert.doesNotMatch((await say(text)).content, /답하지 않았습니다|have not answered/, text);
});
test("a foreigner without a stated status gets the lines by status, never the criminal fine alone", async () => { for (const text of ["저 외국인 이사신고 늦으면 벌금 있어요", "외국인 주소변경 준비물 뭐예요", "I'm a foreigner and reported my move late. What's the fine?", "Soy extranjera, me mudé ayer. ¿Dónde lo declaro?"]) assert.match((await say(text)).content, /15[^]*(?:200만원|2,000,000)[^]*(?:5만원|50,000)[^]*1345/, text); });
test("a day is read however it is written, and one that does not exist or was corrected is asked", async () => {
  for (const [text, due] of [["한국인 20261216 이사 전입신고 날짜", "2026년 12월 30일"], ["한국인 이사 십이월 십오일 전입신고 마감일", "2026년 12월 29일"], ["한국인 26.12.16 이사 전입신고 기한", "2026년 12월 30일"], ["한국인 12/16 이사 전입신고 기한", "2026년 12월 30일"], ["I'm Korean. I moved on December fifteenth. Last day to report?", "Dec 29, 2026"], ["한국인 유월 삼일 이사 전입신고 기한", "2027년 6월 17일"]]) { const reply = await say(text); assert.ok(reply.content.includes(due) || asksBack(reply), text); }
  for (const text of ["등록외국인 2026.02.29 이사 주소변경 알림", "한국인 02.29.2026 이사 전입신고 마감", "I'm Korean, homeowner. I move on 2027-02-30. Make my checklist.", "한국인 어제 아님 그제 이사 전입 마감", "한국인 12월 14일 아니 15일 이사 전입신고 마감일", "I'm Korean. I moved yesterday, no wait, the day before. Last day to report?"]) { const { question, tasks, content } = await say(text); assert.equal(question?.slot, "moveDay", text); assert.equal(tasks.length, 0); assert.doesNotMatch(content, /기한은 \d|Do it by/, text); }
});
test("not that but this: the errand put aside is not answered and brings no fine", async () => {
  for (const [text, right, wrong] of [["등록외국인 이사신고 말고 임대차 미신고 과태료", /2만원에서 30만원/, /벌금에 처/], ["전월세 신고 말고 등록외국인 이사 신고 벌금만", /100만원 이하의 벌금/, /30만원까지/], ["아니 수도세는 됐고 전월세 신고기한만", /30일 안/, /2445/], ["외국인등록증 주소는 변경함 전월세신고 지연 처벌?", /2만원에서 30만원/, /벌금에 처/], ["Not the move, just the fine for the late lease report. I have an ARC.", /20,000 to 300,000/, /criminal/]]) { const { content } = await say(text); assert.match(content, right, text); assert.doesNotMatch(content, wrong, text); }
  for (const text of ["등록외국인 아니고 한국 국적입니다 전입신고 언제까지", "전입신고 했는데 과태료 나와요?", "I'm not Korean. When do I report my move?"]) assert.equal(wantedIn(text), text);
});
test("an appliance taken apart: outside the free pickup, the city's number, no more", async () => { for (const text of ["분해한 냉장고 버리는 비용 얼마예요", "How much to dispose of dismantled refrigerator?", "¿Cuánto cuesta tirar nevera desmontada?"]) { const { content } = await say(text); assert.match(content, /031-8045-7000/); assert.doesNotMatch(content, /1599-0903|\n1\. /, text); } const whole = await say("냉장고 분해 안 하고 버리면 무료예요?"); assert.ok(asksBack(whole) || /1599-0903/.test(whole.content)); });
