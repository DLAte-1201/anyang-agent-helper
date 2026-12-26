// What a reader who had not seen the page's code found with 918 messages of its own on 26 December 2026. One line for each kind of
// fault: the message, what has to stand in the answer, and what must not.
import assert from "node:assert/strict";
import { test } from "node:test";
import { asksBack, empty, play, setToday } from "./play.mjs";

const ASKS = "ASKS";
// The rules side by side by status, with the fourth case and its number.
const TABLE = /(?:Who reports a move|이사 신고는 누가)[^]*1345/;
const CASES = {
  "the moving day is not the balance day, the key day or the day a visa ends": [
    ["계약은 12월 5일에 했고 잔금은 12월 30일 이사는 1월 2일 한국인입니다 전입신고 언제까지?", /2027년 1월 18일/, /1월 13일/], ["잔금 12월 28일이고 이사 1월 5일이에요 한국인입니다 신고는 언제까지?", /2027년 1월 19일/, /1월 11일/], ["열쇠는 12월 20일에 받았고 실제 이사는 12월 24일 한국인 전입신고 언제까지", /2027년 1월 7일/, /1월 4일/],
    ["짐은 12월 18일에 옮기고 저는 12월 21일부터 살아요 한국인 전입신고 언제까지", ASKS, /1월 4일까지/], ["가계약은 12월 1일 본계약은 12월 5일 이사는 1월 4일 한국인 임대차신고 언제까지", ASKS, /12월 31일/], ["한국인이고 비자 만료 12월 30일 이사 12월 20일 전입신고 기한", TABLE, /1월 13일/],
    ["I'm not moving on January 5 but on January 8, Korean citizen, last day?", ASKS, /Jan 19/], ["I am Korean, moved last year December 14, last day", ASKS, /Dec 28/], ["I moved in October 3rd week, I'm Korean, deadline", ASKS, /Oct 19/],
  ],
  "a card that is not there yet, or no more": [["외국인등록 신청중인데 12월 18일 이사했어요 언제까지 신고해요", /^(?![^]*1월)[^]*아직 끝나지 않은[^]*1345/], ["F-4비자인데 거소신고 아직 안했어요 12월 15일 이사", TABLE], ["my ARC is expired, moved December 14", /^(?![^]*Jan)[^]*1345/], ["외국인등록 아직 안했는데 전입신고 해야돼요?", /1345/], ["late moving report fine for a tourist", TABLE]],
  "the fine of another matter": ["driver license address change fine", "car address change after moving fine", "강아지 등록 주소변경 과태료", "사업자등록 주소이전 늦으면 과태료", "business address change fine", "multa por no cambiar la dirección del coche", "fine for moving furniture without permission", "fine for a late lease payment", "fine for breaking my lease early", "postage stamp cost", "visa stamp price"].map((text) => [text, /7000|ASKS/, /50,000|5만원|1,000,000|300,000|30만원|600 won/]),
  "two towns, and leaving Anyang": [["소파는 산본에서 버릴거고 침대는 안양에서 버릴건데 얼마에요", ASKS, /\d,000/], ["I live in Anyang but the sofa is in Suwon, how much", /Suwon[^]*110/, /\d,000/], ["안양에서 군포로 12월 14일에 이사했어요 한국인 전입신고 언제까지 어디서", /110/, /12월 28일|행정복지센터/]],
  "names side by side, cloth and other kinds": [["sofa in Anyang and bed in Gunpo price", ASKS, /\d,000/], ["의자는 수원 집에서 버릴거고 책상은 안양 집에서 버려요 얼마", /110/, /\d,000/], ["피아노 의자 얼마", ASKS, /수수료표 \(/], ["소파 쿠션 버리기", ASKS, /소파: 1인용/], ["fabric wardrobe price", /cannot tell/], ["mattress for dog price", ASKS, /\d,000/]],
  "a later word that changes the thing": [["how much is a bed || only the frame", /cannot tell/, /picture frame: 2,000 won\./], ["sofa fee || made of stone", /cannot tell[^]*20,000/], ["변기 버리는데 || 유아용", /확실하지 않습니다[^]*2,000원/], ["how do i throw a mattress || how much", /single: 5,000 won/]],
  "a part, a cover or another word that holds the name": ["toilet seat only", "변기 뚜껑만 버릴건데", "매트리스 커버 버리기", "mattress topper price", "sofa legs only", "desk lamp disposal", "piano stool price", "bicycle helmet fee", "어항 받침대 버리기", "I'm on SOFA status in Anyang, need to report?", "flower pot disposal", "toilet paper recycling", "tv stand price"].map((text) => [text, ASKS, /\d,000|1599|Recycle it/]),
  "each person of the family": [["저는 한국인이고 아내는 F-6인데 12월 13일에 이사했어요 각각 언제까지 신고해요", /등록외국인[^\n]*12월 28일[^]*대한민국 국민[^\n]*12월 28일/, /아내/], ["I'm a registered foreigner, my wife is Korean, my son is F-4, moved December 13, all deadlines", /F-4[^\n]*Dec 28[^]*Korean citizen/, /wife|\bson\b/], ["저는 외국인이에요. 조카는 F-4예요. 12월 14일에 이사했어요. 언제까지 신고해요?", /등록외국인[^\n]*12월 29일[^]*F-4[^\n]*12월 28일/, /조카/]],
};
for (const [name, list] of Object.entries(CASES)) test(name, async () => {
  setToday("2026-12-26");
  for (const [text, right, wrong] of list) {
    empty(); const reply = await play(text.split(" || ")), { content, question } = reply, all = question ? `${content} ASKS` : content;
    if (right === ASKS) assert.ok(question, `${text}: ${content.slice(0, 200)}`); else if (!asksBack(reply)) assert.match(all, right, text);
    if (wrong) assert.doesNotMatch(content.replace(/https?:\S+/g, ""), wrong, text);
  }
});
test("notes: a question is no note, a word taken back asks, a day after a day is not that day", async () => {
  setToday("2026-12-26");
  for (const text of ["should I add my wife to the lease?", "can i add my kid to the move report", "I need to add my wife to the lease", "add buy milk to my list no wait buy bread", "add buy tape to my list, not today but on January 4", "add nothing to my list"]) { empty(); const { tasks, dialogs } = await play(text); assert.deepEqual([tasks.length, dialogs.length], [0, 0], text); }
  for (const [text, note, due] of [["목록에 추가: 1월 3일부터 1월 9일까지 여행", "1월 3일부터 1월 9일까지 여행"], ["할일에 1월 3일 봉투 사기 추가", "1월 3일 봉투 사기", "2027-01-03"], ["add throw away sofa on friday to list", "throw away sofa on friday"], ["add call the bank after January 8 to my list", "call the bank after January 8"], ["add pay the bill by January 8 to my list", "pay the bill by January 8", "2027-01-08"]]) { empty(); const { tasks } = await play(text); assert.deepEqual(tasks.map((task) => [task.text, task.due?.date]), [[note, due]], text); }
  empty(); const { content } = await play(["add buy stamps to my list", "what's on my list"]); assert.match(content, /buy stamps/); empty();
});
// The day stands beside a thing or a word the white list does not hold ("leave my checklist as it is", "not an apartment block").
const DAY_OR_THING = { "move-and-sofa": "thing", "bookcase-house": "thing", "citizen-plan-mattress": "moveDay", "nochange-sunday": "moveDay" };
test("the thirty errands of the bench are answered. Only those that leave the day of signing or the registration open end with a question", async () => {
  setToday("2026-12-26"); const { readFileSync } = await import("node:fs");
  let list; try { list = JSON.parse(readFileSync(new URL("../../bench/all30-v4.json", import.meta.url), "utf8")); } catch { return; } // the bench lies beside the work copy only
  for (const { id, prompt, items, ride, add } of list) { empty(); const { content, question, tasks } = await play(prompt); assert.equal(question?.slot, { "lease-report": "signed", "ko-foreign-plan": "status", "f4-plan-holiday": "status", ...DAY_OR_THING }[id], `${id}: ${content.slice(0, 120)}`); assert.doesNotMatch(content, /^(?:I have not looked|그것에 대해서는|This site has no)/, id); if (add) assert.equal(tasks.length, 1); if (items.length > 1) assert.ok((content.match(/^\*\*/gm) || []).length >= items.length, id); if (ride) assert.match(content, /Line 1/); }
  empty();
});
test("a correction belongs to the question before it", async () => {
  setToday("2026-12-26"); empty(); const two = await play(["I'm Korean. I moved on December 12. When must I report?", "Sorry, I mean December 14"]); assert.equal(two.question?.slot, "moveDay"); assert.ok(two.question.options.some((one) => /December 14/.test(one))); assert.doesNotMatch(two.content, /Do it by/);
  assert.match((await play(["I moved December 14, I'm Korean. When must I report?", "no I'm not Korean, I have an ARC"])).content, /Dec 29, 2026/);
});
