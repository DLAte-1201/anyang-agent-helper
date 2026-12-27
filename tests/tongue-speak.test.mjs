// The texts for Chinese and Vietnamese readers: put in by key, every day with its own number, and a pressed button means its English sentence.
// Made-up texts stand for the translations here, so that these checks do not change with a word.
import assert from "node:assert/strict";
import { test } from "node:test";
import { TEXTS } from "../tongue-texts.js";
import { buttonIn, buttonOf, chineseOf, into } from "../tongue-speak.js";
import { OWN_TEXTS, empty, play, setToday } from "./play.mjs";
import { heard } from "../tongues.js";
import { chatsOf } from "./zhvi.mjs";

const MADE = Object.fromEntries(Object.entries(OWN_TEXTS).map(([key, [english]]) => { const slots = (english.match(/\{[^}]+\}/g) || []).map((slot) => `${slot.slice(1, -1).replace(/ /g, "_")}=${slot}`).join(" "); return [key, [english, `【${key} ${slots}】`, `〖${key} ${slots}〗`, `<${key} ${slots}>`]]; }));
test("each text keeps its places: what the page fills in stands in every translation, once, and Korean names and numbers too", () => {
  const sorted = (text, test) => (text.match(test) || []).sort().join();
  for (const [key, [english, ...others]] of Object.entries(OWN_TEXTS)) for (const text of others) if (text && key !== "K.newyear" /* its months are words in English; newyear.test.mjs reads its days */) for (const what of [/[가-힣]+(?:[·\s][가-힣]+)*/g, /\{[^}]+\}/g, /\d+(?:,\d{3})*(?:-\d+)*/g, /\b(?:www\.)?[a-z]+(?:\.[a-z]+)+\b/g]) if (!(["D.leaseReport.task", "J.read"].includes(key) && what.source.startsWith("\\d"))) assert.equal(sorted(text.replace(/\{[^}]+\}/g, (slot) => (what.source.startsWith("\\{") ? slot : "")), what), sorted(english.replace(/\{[^}]+\}/g, (slot) => (what.source.startsWith("\\{") ? slot : "")), what), key);
});
test("the last day and the day it was counted from never change places", () => {
  const line = "Report your new address. Do it by Mon, Jan 4, 2027, counted from your moving day, Sun, Dec 20, 2026.";
  assert.equal(into(line, "zh-Hans", undefined, MADE), "Report your new address. 【E.by last_day=2027年1月4日（星期一） day=2026年12月20日（星期日）】");
  assert.equal(into(line, "vi", undefined, MADE), "Report your new address. <E.by last_day=thứ hai, ngày 4 tháng 1 năm 2027 day=chủ nhật, ngày 20 tháng 12 năm 2026>");
  assert.equal(into("The last day was Mon, Dec 21, 2026, counted from your moving day, Fri, Dec 4, 2026", "vi", undefined, MADE), "<K.was last_day=thứ hai, ngày 21 tháng 12 năm 2026 day=thứ sáu, ngày 4 tháng 12 năm 2026>");
  assert.equal(into(line, "en"), line); assert.equal(into(line, ""), line);
});
test("the window before saving: who, home, days", () => {
  assert.equal(into("You are a registered foreign resident, renting", "zh-Hant", undefined, MADE), "〖H.who status=〖H.foreigner 〗 home=〖H.renting 〗〗");
  assert.equal(into("Please tell me the day you move in, and whether you are renting.", "vi", undefined, MADE), "<A.ask what=<A.ask.moveDay ><A.ask.and ><A.ask.home >>");
});
test("a pressed button is read as the English sentence", () => {
  const english = "I move on Sunday, December 20, 2026. I signed the lease on Friday, December 4, 2026.", button = buttonIn(english, "zh-Hans", MADE);
  assert.notEqual(button, english); assert.equal(buttonOf(button), english); assert.equal(buttonOf("我搬家了"), "");
});
test("traditional letters by the browser or by what was typed", () => {
  assert.equal(chineseOf(false, ["zh-TW", "en"]), "zh-Hant"); assert.equal(chineseOf(false, ["zh-HK"]), "zh-Hant"); assert.equal(chineseOf(false, ["zh-CN"]), "zh-Hans"); assert.equal(chineseOf(false, ["en", "zh-Hant-TW"]), "zh-Hant"); assert.equal(chineseOf(true, ["zh-CN"]), "zh-Hant"); assert.equal(chineseOf(false, []), "zh-Hans");
});
test("every answer and window of the 160 chats says the same days in the reader's language as in English", async () => {
  const days = (text) => [...text.matchAll(/([A-Z][a-z]{2})[a-z]* (\d{1,2}), (20\d\d)|(20\d\d)年(\d+)月(\d+)日|ngày (\d+) tháng (\d+) năm (20\d\d)/g)].map((m) => (m[1] ? [m[3], "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(m[1]) / 3 + 1, m[2]] : m[4] ? m.slice(4, 7) : [m[9], m[8], m[7]]).map(Number).join("-")).sort();
  for (const [name, tongues] of [["zh", ["zh-Hans", "zh-Hant"]], ["vi", ["vi"]], ["zhvi-fresh.txt", ["zh-Hans", "vi"]]]) for (const chat of chatsOf(name)) {
    empty(); setToday("2026-12-26"); const { content, dialogs } = await play(chat.turns);
    for (const text of [content, ...dialogs.map((one) => one.items.join("\n"))]) for (const tongue of tongues) for (const texts of [MADE, OWN_TEXTS]) assert.deepEqual(days(into(text, tongue, undefined, texts)), days(text), `${chat.id} ${tongue}`);
  }
});
test("a button's sentence with its day is read back without any memory of the page, and with another weekday it is not", () => {
  const none = structuredClone(TEXTS); for (const key in OWN_TEXTS) TEXTS[key] = [...OWN_TEXTS[key]];
  try {
    for (const tongue of ["zh-Hans", "zh-Hant", "vi"]) for (let time = Date.UTC(2026, 9, 1); time < Date.UTC(2027, 11, 31); time += 86_400_000 * 5) {
      const day = new Date(time).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }), move = `I move on ${day}.`, sign = `I signed the lease on ${day}.`;
      for (const english of [move, sign, `${move} ${sign}`]) { const own = into(english, tongue, "B", OWN_TEXTS); assert.notEqual(own, english); assert.equal(buttonOf(own), english, own); }
    }
    assert.equal(buttonOf(into("I move on Sunday, December 20, 2026.", "zh-Hans", "B", OWN_TEXTS).replace("星期日", "星期一")), ""); assert.equal(buttonOf(into("I move on Sunday, December 20, 2026.", "vi", "B", OWN_TEXTS).replace("chủ nhật", "thứ hai")), "");
  } finally { for (const key in none) TEXTS[key] = none[key]; }
});
test("the page's own sentences on status and home are understood when they are typed as well, and the example of the page asks for the day", () => {
  const T = OWN_TEXTS, read = (text) => heard([text], Date.parse("2026-12-26"))[0];
  for (const at of [1, 2, 3]) {
    const end = at === 3 ? "." : "。", join = (...keys) => keys.map((key) => T[key][at]).map((one) => (/[.。]$/.test(one) ? one : one + end)).join(at === 3 ? " " : "");
    assert.equal(read(join("B.status.2", "B.home.1", "J.make")), "I am a registered foreign resident. I rent. Make my checklist.");
    assert.equal(read(join("B.status.1", "B.home.2", "J.make")), "I am a Korean citizen. Make my checklist."); assert.match(read(join("B.status.3", "J.make")), /^I have an F-4 card\. Make my checklist\.$/);
  }
});

test("the window that replaces a list: a task inside a line is put into the reader's language whole, with its days", () => {
  const tasks = ["Report your new address at the community center, the district office (구청) or city hall of the new address, or at its immigration office, by Mon, Jan 4, 2027, counted from your moving day, Sun, Dec 20, 2026", "Report the lease (주택임대차신고) if the deposit is over 60 million won or the monthly rent over 300,000 won, by Mon, Jan 4, 2027, counted from the day you signed, Fri, Dec 4, 2026", "Get the fixed-date stamp (확정일자) on your lease"];
  for (const tongue of ["zh-Hans", "zh-Hant", "vi"]) for (const task of tasks) for (const lead of ["Goes", "Comes"]) { const text = into(`${lead}: ${task}`, tongue, undefined, OWN_TEXTS), alone = into(task, tongue, undefined, OWN_TEXTS); assert.ok(text.endsWith(alone), text); assert.doesNotMatch(text, /undefined|[\ue000-\uf8ff]|Goes|Comes|Report|Get /); }
});
