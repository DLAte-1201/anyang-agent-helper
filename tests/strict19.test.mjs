// The nineteenth outside reading: 229 chats in Chinese, Vietnamese, English, Korean and Spanish with the days the reader froze before playing
// them, and neighbours of each fault found: lunar days, English beside "the ARC", lists that were given before, papers that are no lease.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { desk } from "../desk.js";
import { heard } from "../tongues.js";
import { said, visitor } from "../visitor.js";
import { messages } from "./offered.mjs";
import { empty, play, setToday } from "./play.mjs";

const TODAY = Date.parse("2026-12-26"), CHATS = JSON.parse(readFileSync(new URL("strict19-chats.json", import.meta.url)));
const run = async (...turns) => { setToday("2026-12-26"); empty(); const reply = await play(turns); visitor.messages = heard(turns, desk.today()); const words = said(desk.today()); visitor.messages = null; return { ...reply, move: words.dates[0] || "", sign: words.signed || "", saved: [desk.move?.date.date || "", desk.move?.signed || ""] }; };

test("his 229 chats: no day is read or saved that he did not write down", async () => {
  const bad = [];
  for (const [id, move, sign, , , turns] of CHATS) { const one = await run(...turns); for (const day of [one.move, one.saved[0]]) if (day && day !== move) bad.push(`${id} move ${day}`); for (const day of [one.sign, one.saved[1]]) if (day && day !== sign) bad.push(`${id} sign ${day}`); }
  assert.deepEqual(bad, []);
});
test("English, Korean and Spanish chats of his get their list", async () => {
  for (const [id, move, , , , turns] of CHATS) if (/^[EKP]/.test(id)) assert.equal((await run(...turns)).saved[0], /* neither did the page before */ /^E18[79]$/.test(id) ? "" : move, id);
});

test("an English, Korean or Spanish sentence is never taken for another language", () => {
  const cards = ["the ARC", "the ARC card", "the F-4 card", "the arc", "a The Hyundai card", "co the ARC", "my ARC"], say = (one) => [`I have ${one}, I rent and I moved on December 20.`, `I moved on December 20 with ${one}.`, `Where do I show ${one}?`, `Do I bring ${one}`, `Bring ${one}?`, `I lost ${one}`, `Tengo ${one} y me mudé el 20 de diciembre.`, `저는 ${one} 있어요`];
  for (const text of [...cards.flatMap(say), "I live in 安养市平村洞, moved December 20", "I moved to 安养", "My landlord is Nguyễn Văn Hà and I moved on December 20", "I moved from Hà Nội on December 20", "Thanks!", "2025", "OK", "12/20", "Moved in 12/20, renting"]) assert.deepEqual(heard([text], TODAY), [text]);
  for (const turns of messages()) if (!/\p{Script=Han}|[ăđơưạ-ỹ]/iu.test(turns.join()) && !/\b(?:toi|thang|nha)\b/i.test(turns.join())) assert.deepEqual(heard(turns, TODAY), turns);
});

const LUNAR = {
  zh: { who: ["我有外国人登录证", "我租房"], words: ["农历", "農曆", "阴历", "陰曆", "旧历", "舊曆"], days: ["12月20号", "12月5日", "2026年12月20日", "12/20"], move: (d) => `${d}搬家`, sign: (d) => `${d}签的合同`, sep: "，", plan: "做清单", later: ["我说的是农历", "那是阴历", "农历的"] },
  vi: { who: ["Tôi có thẻ người nước ngoài", "Tôi thuê nhà"], words: ["âm", "(ÂL)", "âm lịch", "am lich", "ÂM LỊCH", "lịch âm", "lich am"], days: ["ngày 20 tháng 12", "ngay 20 thang 12", "20/12", "mùng 5/12", "05/12/2026"], move: (d) => `tôi chuyển nhà ${d}`, sign: (d) => `tôi ký hợp đồng ${d}`, sep: ", ", plan: "lập danh sách", later: ["tháng 12 âm nhé", "ngày âm", "ý tôi là âm lịch", "am lich nhe", "đó là lịch âm"] },
};
for (const [lang, t] of Object.entries(LUNAR)) test(`${lang}: a lunar word before or after a day, near or far, in the same message or a later one: asked, never counted`, async () => {
  const bad = [], see = async (...turns) => { const one = await run(...t.who, ...turns); if (one.move + one.sign + one.saved.join("")) bad.push(`${turns.join(" >> ")} counted ${one.move} ${one.sign} ${one.saved}`); else if (!["moveDay", "signed"].includes(one.question?.slot) || one.question.options.length) bad.push(`${turns.join(" >> ")} asks ${JSON.stringify(one.question)}`); };
  for (const word of t.words) for (const day of t.days) for (const event of [t.move, t.sign]) for (const text of [event(`${word}${t.sep}${day}`), event(`${word} ${day}`), event(`${day} ${word}`), `${event(day)}${t.sep}${word}`, `${word}${t.sep}${event(day)}`, `${event(day)}（${word}）`, `${event(day)}. ${word}`, `${event(day)}\n${word}`]) await see(text);
  for (const word of t.later) for (const day of t.days) { await see(t.move(day), word); await see(t.move(day), word, t.plan); await see(word, t.move(day), t.plan); await see(t.sign(t.days[1]), t.move(day), word, t.plan); }
  assert.deepEqual(bad.slice(0, 12), []);
});
test("festivals of the lunar year and lunar names of days are asked about too, and the day from the date box counts", async () => {
  for (const [lang, text] of [["zh", "我搬家的日子是腊月廿三"], ["zh", "春节后初五搬进去"], ["zh", "過年後初三遷入"], ["zh", "正月十五搬家"], ["zh", "除夕搬家"], ["vi", "Mình chuyển nhà ngày 20 tháng 12 âm lịch"], ["vi", "Mình chuyển nhà dịp Tết"], ["vi", "em chuyen nha sau tet"], ["vi", "Tôi chuyển nhà Tết Tây"], ["vi", "toi chuyen nha tet duong lich"], ["vi", "chuyển nhà mùng 3 Tết"], ["vi", "chuyển nhà 20 tháng Chạp"]]) {
    const { who, plan } = LUNAR[lang], open = await run(...who, text); assert.equal(open.move, "", text); assert.equal(open.question?.slot, "moveDay", text); assert.deepEqual(open.question.options, [], text);
    assert.equal((await run(...who, text, "I move on Wednesday, January 27, 2027.", plan)).saved[0], "2027-01-27", text);
  }
});

test("a list that the page gave before is still given, and the day of signing is asked for beside it", async () => {
  const tail = (day) => ["I am a Korean citizen.", "I rent.", "Make my checklist.", `I move on ${day}.`], third = "Thursday, December 3, 2026", twentieth = "Sunday, December 20, 2026";
  for (const [day, date, ...turns] of [[third, "2026-12-03", "我12月20日搬家了", "不对，那是签约的日子，我3号搬的家"], [third, "2026-12-03", "我12月3日签了租约，12月20日搬家了", "我把两个日期说反了"], [twentieth, "2026-12-20", "我12月3日签了租约，12月20日搬家了", "合同是12月1日签的，不是3号"], [twentieth, "2026-12-20", "我12月3日签了租约，12月20日搬家了", "等一下", "我回来了"],
    [third, "2026-12-03", "Tôi chuyển nhà ngày 20 tháng 12.", "Nhầm rồi, đó là hôm ký hợp đồng. Tôi chuyển nhà ngày 3."], [third, "2026-12-03", "Tôi ký hợp đồng thuê nhà ngày 3 tháng 12 và chuyển nhà ngày 20 tháng 12.", "Tôi nói ngược hai ngày rồi."], [twentieth, "2026-12-20", "Tôi ký hợp đồng thuê nhà ngày 3 tháng 12 và chuyển nhà ngày 20 tháng 12.", "Tôi ký ngày 1 tháng 12 chứ không phải ngày 3."], [twentieth, "2026-12-20", "Tôi ký hợp đồng thuê nhà ngày 3 tháng 12 và chuyển nhà ngày 20 tháng 12.", "Chờ chút nhé.", "Tôi quay lại rồi."]]) {
    const all = [...turns, ...tail(day)], one = await run(...all); assert.deepEqual(one.saved, [date, ""], all.join(" >> ")); assert.equal(one.question?.slot, "signed", all.join(" >> "));
    assert.deepEqual((await run(...all, "I signed the lease on Tuesday, December 1, 2026.")).saved, [date, "2026-12-01"], all.join(" >> "));
  }
});

test("signing for a parcel, moving money, cleaning, a school or an internet line is no lease and no move", async () => {
  for (const text of ["Em ký nhận bưu phẩm ngày 20 tháng 12", "em ky nhan hang ngay 20/12", "Tôi ký hợp đồng lao động ngày 20 tháng 12", "ký giấy kết hôn ngày 20 tháng 12", "tôi đăng ký mạng ngày 20 tháng 12", "tôi đăng ký học tiếng Hàn ngày 20 tháng 12", "tôi chuyển trường ngày 20 tháng 12", "toi chuyen tien coc 21/12", "tôi chuyển khoản ngày 20 tháng 12", "tôi chuyển công ty ngày 20 tháng 12", "Ngày 20 tháng 12 tôi dọn nhà cho sạch, không chuyển đi", "tôi dọn dẹp ngày 20 tháng 12",
    "12月20号签收快递", "我12月20号签收了包裹", "12月20号签的劳动合同", "签证12月20号到期", "12月20号签了手机合同", "12月20号搬东西", "12月20号公司搬办公室", "12月20號簽收包裹", "12月20号签到", "tôi ký tên ngày 20 tháng 12", "Em ký biên bản ngày 20 tháng 12 năm 2026", "我12月20号签字", "2026年12月20日签的"]) { const one = await run(text); assert.ok(!["moveDay", "signed", "whichDay"].includes(one.question?.slot), `${text} asks ${one.question?.slot}`); assert.equal(one.move + one.sign, "", text); }
  for (const [text, sign] of [["Tôi ký hợp đồng thuê nhà ngày 20 tháng 12 năm 2026", "2026-12-20"], ["租房合同是2026年12月20日签的", "2026-12-20"]]) assert.equal((await run(text)).sign, sign, text);
});

test("Vietnamese writes the day before the month", async () => {
  for (const [text, day] of [["toi chuyen nha ngay 05/12", "2026-12-05"], ["Tôi chuyển nhà 5/12", "2026-12-05"], ["toi chuyen nha 5-12", "2026-12-05"], ["chuyển nhà 05.12.2026", "2026-12-05"], ["chuyển nhà 05/12/2026", "2026-12-05"], ["chuyển nhà 1/12", "2026-12-01"], ["chuyển nhà 10/01", "2027-01-10"], ["chuyển nhà 20/12", "2026-12-20"], ["chuyển nhà 2026-12-05", "2026-12-05"],
    // No such month, a year cut short, or a day months away whose other reading lies close: asked.
    ["Tôi chuyển nhà 12/20", ""], ["toi chuyen nha vao 11/30/2026", ""], ["chuyển nhà 20/12/26", ""], ["chuyển nhà 12/4", ""], ["chuyển nhà 12/05/2026", ""], ["chuyển nhà 32/12", ""]]) assert.equal((await run("tôi là người Hàn Quốc", text)).move, day, text);
  for (const text of ["05/12", "5.12", "5-12", "ngay 05/12", "05/12/2026"]) assert.equal((await run("Tôi là người Hàn Quốc", "Hạn khai báo chuyển nhà là khi nào?", text)).move, "2026-12-05", text);
});

test("a lease that is not signed yet leaves the day of the move, and takes back a day of signing that was told", async () => {
  for (const turns of [["我是韩国公民", "我租房", "我还没签合同，12月20号搬家", "做清单"], ["我是韓國公民", "我租房", "12月20號搬進來，合約尚未簽", "做清單"], ["Tôi là người Hàn Quốc", "Tôi thuê nhà", "chuyển nhà 20/12, tôi vẫn chưa ký hợp đồng", "lập danh sách"], ["Tôi là người Hàn Quốc", "Tôi thuê nhà", "chuyển nhà 20/12", "chưa ký hợp đồng", "lập danh sách"]]) assert.deepEqual((await run(...turns)).saved, ["2026-12-20", ""], turns.join(" >> "));
  for (const turns of [["我是韩国公民", "我租房", "12月1号签约", "12月16号搬家", "我还没签合同"], ["Tôi là người Hàn Quốc", "Tôi thuê nhà", "ký hợp đồng 1/12", "chuyển nhà 16/12", "nhầm rồi, tôi chưa ký"]]) { const one = await run(...turns, "做清单"); assert.equal(one.sign + one.saved[1], "", turns.join(" >> ")); }
});
