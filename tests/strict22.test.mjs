// The twenty-second outside reading: his chats in Chinese, Vietnamese and mixed with another language, and what the buttons do. The sentences of doubt
// put together by a script are in denied.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { heard } from "../tongues.js";
import { T, holds } from "./denied.mjs";
import { dayButtons, pressed, run } from "./lunar.mjs";

const OTHERS = ["I have not signed the contract yet.", "I'm not a tenant there. I rent here.", "What if I'm not a tenant?", "My lease was wrong.", "계약은 아직 안 했어요", "월세 아니에요", "Todavía no he firmado el contrato.", "No soy inquilino."];
for (const [lang, t] of Object.entries(T)) test(`${lang}: nor does a sentence of doubt in English, Korean or Spanish in such a chat`, async () => { const bad = []; for (const say of OTHERS) await holds(t, say, bad); assert.deepEqual(bad, []); });
test("his chats: a birthday as the reason for a lunar day, and two contracts in two languages", async () => {
  for (const [lang, ...says] of [["zh", "我说的17号是农历因为是我生日", "我说的是农历因为那是我生日", "我说的是农历，因为那是我生日", "17号是农历因为是我生日"], ["vi", "ngày 17 là ngày âm vì là sinh nhật mẹ", "ngay 17 la ngay am vi la sinh nhat me", "ngày 17 là ngày âm, vì là sinh nhật mẹ"]]) for (const say of says) { const t = T[lang], one = await run(...t.base, t.plan, say, t.plan); assert.equal(one.question?.slot, "moveDay", say); assert.deepEqual(dayButtons(one), [], say); assert.ok(desk.current().find((task) => task.id === "plan-report").doubt, say); }
  for (const [lang, ...says] of [["zh", "我还没签劳动合同", "I have not signed the contract yet."], ["zh", "我还没签劳动合同", "계약은 아직 안 했어요"], ["zh", "我还没签劳动合同", "合同还没签"], ["vi", "hợp đồng lao động ngày mai mới có", "I have not signed the contract yet."]]) {
    const t = T[lang], one = await run(...t.base, t.plan, ...says, t.plan); assert.deepEqual(one.saved, ["2026-12-17", "2026-12-02"], says.join(" >> ")); assert.equal(one.question?.slot, "signed"); assert.equal((await pressed([...t.base, t.plan, ...says, t.plan], { sign: "2026-12-02" })).saved[1], "2026-12-02");
    assert.deepEqual((await pressed([...t.base, t.plan, ...says, t.plan], { sign: "" })).saved, ["2026-12-17", ""], says.join(" >> "));
  }
});
test("the question stands in the language of the sentence that was in doubt", async () => {
  for (const [say, lang] of [["No he firmado el contrato todavía.", "es"], ["계약은 아직 안 했어요", "ko"], ["I have not signed the contract yet.", "en"]]) assert.equal((await run("我是韩国人", "我租房", say)).question?.lang, lang, say);
});
test("the buttons decide: not renting takes the lease tasks out, another day of the move goes into the list", async () => {
  const t = T.zh, no = await pressed([...t.base, "我不租房", t.plan], { home: "owns", move: "2026-12-17", sign: "" }); assert.deepEqual([...no.saved, no.renting], ["2026-12-17", "", false]); assert.ok(!desk.tasks.some((task) => /^plan-lease/.test(task.id)));
  const day = await run(...t.base, "说错了，是12月18号搬的", t.plan); assert.deepEqual(dayButtons(day), ["I move on Thursday, December 17, 2026.", "I move on Friday, December 18, 2026."]); assert.deepEqual((await pressed([...t.base, "说错了，是12月18号搬的", t.plan], { move: "2026-12-18" })).saved, ["2026-12-18", "2026-12-02"]);
});
test("a clear statement counts, and a chat without Chinese or Vietnamese is not touched", async () => {
  for (const t of Object.values(T)) { const one = await run(...t.base, t.plan); assert.deepEqual([...one.saved, one.question], ["2026-12-17", "2026-12-02", null]); }
  for (const turns of [["I have not signed the lease yet.", "계약은 아직 안 했어요", "No soy inquilino."], ["12/4", "No"]]) assert.equal(heard(turns, Date.parse("2026-12-26")), turns);
});
