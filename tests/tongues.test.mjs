// Chinese and Vietnamese: what must never become a day, a status or a home, and what must. The chats of zh-chats.txt and vi-chats.txt
// are played whole: none of them may end with a day that was not meant.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { heard, tongueOf } from "../tongues.js";
import { said, visitor } from "../visitor.js";
import { chatsOf, mark } from "./zhvi.mjs";
import { setToday } from "./play.mjs";

const readOf = (...turns) => { setToday("2026-12-26"); visitor.replies = null; visitor.vetoed = 0; visitor.dayAnswers.clear(); visitor.messages = heard(turns, desk.today()); const words = said(desk.today()); visitor.messages = null; return { move: words.dates[0] || "", sign: words.signed || "", status: words.status || "", home: words.home || "" }; };
/** What is left open on purpose: not one of these names a day of the visitor's own move or signing for certain. */
const NO_DAY = [
  "我12月20号前搬家", "我12月20号之前要搬家", "我12月20号以后搬家", "合同到12月20号", "合同12月20号到期", "合同12月20号结束", "合同从12月4号开始", "合同12月4号", "我朋友12月20号搬家", "我老婆12月20号搬家了", "房东12月4号签的合同", "签证12月20号到期",
  "手机合同12月4号签的", "我没有12月20号搬家", "农历12月20号搬家", "腊月二十搬家", "大概12月20号搬家", "上周搬家", "12月19号或20号搬家", "12月19、20号搬家", "上个月31号搬的家", "12月20号可能搬家", "我想12月20号之内搬家", "他12月20号搬家了", "是不是12月20号搬家", "12月20号搬家公司来",
  "tôi chuyển nhà trước ngày 20 tháng 12", "tôi chuyển nhà sau ngày 20 tháng 12", "hợp đồng hết ngày 20 tháng 12", "hợp đồng đến ngày 20 tháng 12", "hợp đồng từ ngày 4 tháng 12", "hợp đồng ngày 20 tháng 12 hết hạn", "bạn tôi chuyển nhà ngày 20 tháng 12", "chồng tôi chuyển nhà ngày 20 tháng 12", "chủ nhà ký hợp đồng ngày 4 tháng 12",
  "chị tôi chuyển nhà ngày 20 tháng 12", "chuyển nhà 12/4", "chuyển nhà ngày 20 tháng 12 âm lịch", "chuyển nhà 20/12 âm lịch", "khoảng ngày 20 tháng 12 tôi chuyển nhà", "tuần trước tôi chuyển nhà", "tôi chưa chuyển nhà ngày 20 tháng 12", "ngày 19 hoặc 20 tháng 12 tôi chuyển nhà",
  "tôi chuyển tiền ngày 20 tháng 12", "ký hợp đồng lao động ngày 4 tháng 12", "visa của tôi hết hạn ngày 20 tháng 12", "chuyển nhà 31 tháng trước", "có thể tôi chuyển nhà ngày 20 tháng 12",
];
for (const text of NO_DAY) test(`no day is taken from: ${text}`, () => { const { move, sign } = readOf(text); assert.equal(move + sign, ""); });

const DAYS = [
  ["我12月20号搬家了", "2026-12-20", ""], ["12月20日搬到安養", "2026-12-20", ""], ["搬家日期是12/4", "2026-12-04", ""], ["十二月二十号搬的家", "2026-12-20", ""], ["昨天搬家了", "2026-12-25", ""], ["前天搬家了", "2026-12-24", ""], ["2026年11月28日搬家", "2026-11-28", ""], ["2026年12月4号签的租房合同", "", "2026-12-04"],
  ["Tôi đã chuyển nhà ngày 20 tháng 12", "2026-12-20", ""], ["toi chuyen nha ngay 20 thang 12", "2026-12-20", ""], ["chuyển nhà mùng 4 tháng 12", "2026-12-04", ""], ["chuyển nhà mùng 4/12", "2026-12-04", ""], ["chuyển nhà 20/12", "2026-12-20", ""], ["hôm qua tôi chuyển nhà", "2026-12-25", ""], ["hôm kia tôi chuyển nhà", "2026-12-24", ""], ["ký hợp đồng thuê nhà ngày 4/12/2026", "", "2026-12-04"], ["tôi chuyển nhà 4/12", "2026-12-04", ""], ["chuyen nha 5-12", "2026-12-05", ""], ["ký hợp đồng thuê nhà ngày 15/12/2026", "", "2026-12-15"],
];
for (const [text, move, sign] of DAYS) test(`the day that is told: ${text}`, () => { const read = readOf(text); assert.deepEqual([read.move, read.sign], [move, sign]); });

const WHO = [
  ["我自己12月20号搬家", "", ""], ["房东是韩国人", "", ""], ["我还没租房", "", ""], ["我老婆是韩国人", "", ""], ["有F-4签证", "", ""], ["有F-4居所证", "overseas", ""], ["我是韩国公民，自己买的房子", "citizen", "owns"], ["登錄外國人，租屋", "foreigner", "rents"], ["不是韩国人，有登录证", "foreigner", ""],
  ["nhà tôi ở Anyang", "", ""], ["chủ nhà là người Hàn Quốc", "", ""], ["chưa thuê nhà", "", ""], ["vợ tôi là người Hàn Quốc", "", ""], ["tôi có visa F-4", "", ""], ["tôi có thẻ F-4", "overseas", ""], ["tôi là người Hàn Quốc, nhà tự mua", "citizen", "owns"], ["co the arc, thue nha", "foreigner", "rents"], ["tôi muốn mua nhà", "", ""],
];
for (const [text, status, home] of WHO) test(`who and how: ${text}`, () => { const read = readOf(text); assert.deepEqual([read.status, read.home], [status, home]); });

test("a sentence of another language is left as it was typed", () => {
  for (const text of ["I moved on December 20", "Me mudé el 20 de diciembre", "12월 20일에 이사했어요", "引っ越しは12月20日です", "Ich ziehe am 20. Dezember um", "I live near 安养站 and I moved on December 20", "J'ai déménagé le 20 décembre", "沙发怎么扔", "vứt ghế sofa ở đâu"]) assert.deepEqual(heard([text], Date.parse("2026-12-26")), [text]);
  assert.equal(tongueOf("我搬家了"), "zh"); assert.equal(tongueOf("引っ越しました"), "");
});

test("40 more, written after the first 120 had been run: 24 right, 16 asked and 0 wrong since a denial is asked about", async () => {
  const count = { right: 0, asked: 0 };
  for (const chat of chatsOf("zhvi-fresh.txt")) { const { mark: verdict, why } = await mark(chat); assert.notEqual(verdict, "wrong", `${chat.id} ${why}`); count[verdict]++; }
  assert.ok(count.right >= 24, JSON.stringify(count));
});
for (const lang of ["zh", "vi"]) test(`${lang}: 60 chats, no wrong day, status, home or list`, async () => {
  const count = { right: 0, asked: 0 };
  for (const chat of chatsOf(lang)) { const { mark: verdict, why } = await mark(chat); assert.notEqual(verdict, "wrong", `${chat.id} ${why}`); count[verdict]++; }
  assert.ok(count.right >= 33, `${lang} ${JSON.stringify(count)}`);
});

test("two reports in one question: a bare day after it is no signing day, and 4/12 alone keeps the language of the chat", () => {
  for (const [who, ask] of [["我是韩国公民", "搬家和租赁申报到几号？"], ["Tôi là người Hàn Quốc", "Hạn khai báo chuyển nhà và hợp đồng thuê là khi nào?"]]) assert.deepEqual([readOf(who, ask, "2026-12-20").sign], [""], ask);
  assert.deepEqual(heard(["Tôi chuyển nhà", "4/12"], Date.parse("2026-12-26"))[1].includes("April"), false);
  assert.deepEqual(heard(["搬家", "12/4"], Date.parse("2026-12-26"))[1], "December 4.");
});
