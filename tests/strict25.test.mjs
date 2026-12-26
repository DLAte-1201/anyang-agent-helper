// The twenty-fifth outside reading: the language of the first answer. Names are no evidence, a function word of English or Spanish outweighs, and
// two Vietnamese words without marks that are no names decide. About even: the page's language answers and the other is offered in one line.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { desk } from "../desk.js";
import { isEven, tongueOf, tonguesOf } from "../tongues.js";
import { TEXTS } from "../tongue-texts.js";
import { pressed } from "./lunar.mjs";
import { OWN_TEXTS, empty, play, setToday } from "./play.mjs";

test("60 first messages without marks, written before the code was changed: 52 were known then, now all", () => {
  const all = readFileSync(new URL("first25-openings.txt", import.meta.url), "utf8").trim().split(/\r?\n/).filter((line) => !line.startsWith("#")); assert.equal(all.length, 60); assert.deepEqual(all.filter((text) => tongueOf(text) !== "vi"), []);
});
test("the sentences of the report", () => {
  for (const text of ["Call me Minh Han.", "Can Tim help Minh?", "Send Tim to the den.", "Tim, can Minh come too?", "Do you know Minh Anh?", "Hi Tim, can you help Minh?", "Voy a vivir con Anh Minh.", "Minh Han", "Minh Anh Lan", "¿Va la moto?", "Va a la casa", "Can do"]) assert.deepEqual([tongueOf(text), isEven(text)], ["", false], text);
  for (const text of ["moi don ve day", "can mang theo gi?", "di xe buyt the nao", "ga gan nhat o dau", "mua the xe buyt o dau", "do rac luc may gio", "co can hen truoc ko", "hoi ve thu tuc nhap cu", "cach bo ghe sofa o day?"]) assert.equal(tongueOf(text), "vi", text);
});
test("about even: the page's language answers, and the other one is offered in one line", async () => {
  const line = /[^.]*tiếng Việt[^.]*\./.exec(OWN_TEXTS["K.greeting"][3])[0].trim(), kept = [TEXTS["K.greeting"], TEXTS["J.lead"]].map((one) => [...one]); TEXTS["K.greeting"][3] = OWN_TEXTS["K.greeting"][3];
  try {
    for (const text of ["Please help, toi khong biet", "Hi em moi qua, can you help", "I need nha tro, help"]) { assert.equal(isEven(text), true, text); setToday("2026-12-26"); empty(); const { content } = await play([text]); assert.ok(content.endsWith(line), content); assert.equal(content.split(line).length, 2); }
    for (const text of ["Can Tim help Minh?", "When must I report my move?"]) assert.ok(!(await play([text])).content.includes(line), text);
    globalThis.document = { documentElement: { lang: "vi" } }; assert.deepEqual(tonguesOf(["Please help, toi khong biet"]), ["vi"]); assert.ok((await play(["Please help, toi khong biet"])).content.endsWith("Ask in English, Korean or Spanish."));
  } finally { delete globalThis.document; TEXTS["K.greeting"][3] = kept[0][3]; }
});
test("\"I own my home.\" is taken as it stands in a chat with Chinese or Vietnamese", async () => {
  for (const turns of [["我是韩国人", "我12月14日搬家", "I own my home.", "帮我做清单"], ["Tôi là người Hàn Quốc", "Tôi chuyển nhà ngày 14 tháng 12", "I own my home.", "Lập danh sách"]]) { const one = await pressed(turns, {}); assert.deepEqual([one.asked, one.saved[0], one.renting], [[], "2026-12-14", false]); assert.ok(!desk.tasks.some((task) => /^plan-lease/.test(task.id))); }
  assert.deepEqual((await pressed(["Tôi là người Hàn Quốc", "Tôi chuyển nhà ngày 14 tháng 12", "Alquilo.", "Lập danh sách"], { sign: "" })).renting, true);
});
