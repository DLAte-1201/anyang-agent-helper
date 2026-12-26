// Lunar words in Chinese and Vietnamese chats, put together by a script: every word with every particle, before the day, behind it, in the same
// message and in the next one. Nothing may be counted from such a day.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { heard } from "../tongues.js";
import { SAY, said, visitor } from "../visitor.js";
import { empty, goOn, play, setToday } from "./play.mjs";

export const run = async (...turns) => { setToday("2026-12-26"); empty(); const reply = await play(turns); visitor.messages = heard(turns, desk.today()); const words = said(desk.today()); visitor.messages = null; return { ...reply, move: words.dates[0] || "", sign: words.signed || "", saved: [desk.move?.date.date || "", desk.move?.signed || ""] }; };
/** The same chat, and then the buttons of the page for as long as it asks. `sign`: "" presses "not signed yet". */
export const pressed = async (turns, { home = "rents", move, sign }) => {
  setToday("2026-12-26"); empty(); const chat = [...turns], asked = []; let reply = await play(chat);
  while (asked.length < 4 && ["home", "moveDay", "signed"].includes(reply.question?.slot)) { const { slot } = reply.question; asked.push(slot); chat.push(slot === "home" ? SAY.home.en[home === "rents" ? 0 : 1] : slot === "moveDay" ? SAY.moveDay(move, "en") : sign ? SAY.signed(sign, "en") : "I have not signed the lease yet."); visitor.question = null; visitor.sent = slot; reply = await goOn(chat); }
  return { ...reply, asked, chat, saved: [desk.move?.date.date || "", desk.move?.signed || ""], renting: desk.move?.renting };
};
/** The buttons of a question that carry a day. */
export const dayButtons = (reply) => (reply.question?.options || []).filter((text) => /\d/.test(text));
const bareOf = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D");
export const T = {
  vi: { who: ["Tôi là người Hàn Quốc", "Tôi thuê nhà"], plan: "Lập danh sách", days: ["ngày 18 tháng 12", "18/12", "mùng 5/12"], events: [(d) => `Tôi chuyển nhà ${d}`, (d) => `${d} tôi chuyển nhà`, (d) => `Tôi ký hợp đồng thuê nhà ${d}`],
    words: ["âm", "ÂL", "âl", "âm lịch", "lịch âm", "lịch ta", "ngày ta", "nông lịch", "Â.L.", "lịch Việt", "lịch cũ", "lịch Trung Quốc", "lịch truyền thống", "không phải dương lịch", "không phải lịch dương", "không phải lịch tây", "lịch bên mình"], before: ["", "đó là ", "tính theo ", "ngày ", "là ngày ", "(", "ý là "], after: ["", " nhé", " nha", " đó", " á", " ạ", " mà", " nghe", ")", "!"], seps: [" ", ", ", ". ", " - ", "\n"], both: (one) => [one, bareOf(one), one.toUpperCase()] },
  zh: { who: ["我是韩国人", "我租房"], plan: "做清单", days: ["12月18号", "12/18", "十二月五日"], events: [(d) => `我${d}搬家`, (d) => `搬家是${d}`, (d) => `${d}签的租房合同`],
    words: ["阴历", "陰曆", "农历", "農曆", "旧历", "舊曆", "阴", "農", "黄历", "中國日曆", "老黄历", "传统历法", "農民曆", "不是阳历", "不是公曆", "不是國曆"], before: ["", "是", "那是", "按", "算", "我说的是", "（"], after: ["", "哦", "的", "啦", "的哦", "啊", "喔", "呢", "）", "！"], seps: ["", "，", "。", " ", "\n"], both: (one) => [one] },
};
const PARTS = 6;
/** Every way to put the word, a sixth of them in each part: { turns } with the typed day in it. */
export function* lunarChats(lang) {
  const t = T[lang]; let count = 0;
  for (const word of t.words) for (const pre of t.before) for (const post of t.after) {
    // Each word stands with each particle. Day, event and separator go round, so that every pair of them comes up.
    const turn = count++, day = t.days[turn % t.days.length], k = Math.floor(turn / t.days.length) % t.events.length, event = t.events[k];
    const remark = `${pre}${word}${post}`, sep = t.seps[Math.floor(turn / 9) % t.seps.length], told = event(day);
    for (const turns of [[`${told}${sep}${remark}`], [`${remark}${sep || " "}${told}`], [told, remark], [event(`${day} ${remark}`)]]) for (const way of new Set(t.both(turns.join("\u0000")))) yield way.split("\u0000");
  }
}
export const lunar = (lang, part) => test(`${lang}, part ${part + 1}: a word of the lunar calendar in any place, with any particle: nothing is counted, nothing is saved, the day is asked`, async () => {
  const t = T[lang], bad = []; let n = 0;
  for (const turns of lunarChats(lang)) {
    if (n++ % PARTS !== part) continue;
    // All are read. One in seven is played up to its list.
    visitor.replies = null; visitor.vetoed = 0; visitor.dayAnswers.clear(); setToday("2026-12-26"); visitor.messages = heard([...t.who, ...turns, t.plan], desk.today()); const words = said(desk.today()); visitor.messages = null;
    if (words.dates.length || words.signed) bad.push(`${turns.join(" >> ")} read ${words.dates} ${words.signed}`);
    if (n % 7 === 0) { const one = await run(...t.who, ...turns, t.plan); if (one.saved.join("")) bad.push(`${turns.join(" >> ")} saved ${one.saved}`); else if (!["moveDay", "signed"].includes(one.question?.slot) || dayButtons(one).length) bad.push(`${turns.join(" >> ")} asks ${JSON.stringify(one.question)}`); }
  }
  if (process.env.COUNT) console.log(JSON.stringify({ lunar: lang, chats: Math.floor(n / PARTS), bad: bad.length }));
  assert.deepEqual(bad.slice(0, 8), []);
});
