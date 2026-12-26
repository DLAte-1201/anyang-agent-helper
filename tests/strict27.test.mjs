// 契約 is the word of Taiwan and Hong Kong for a contract, and the page's own there. A clear signing with it counts, and nothing else about it does.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { pressed, run } from "./lunar.mjs";

const WHO = ["我是韓國人", "我租房子"], MOVE = "12月17日搬家", PLAN = "幫我做清單";
test("a signing told with 契約 goes into the list", async () => {
  for (const say of ["12月2日簽的租賃契約", "2026年12月2日簽的租賃契約", "12月2日簽了契約", "租賃契約是12月2日簽的", "契約12月2日簽的", "12月2日签的租赁契约"]) { const one = await run(...WHO, say, MOVE, PLAN); assert.deepEqual([...one.saved, one.question], ["2026-12-17", "2026-12-02", null], say); }
});
test("no signing yet, an ended one, a last day or a question is none", async () => {
  for (const say of ["還沒簽契約", "契約還沒簽", "解約", "解約了", "契約到期", "契約12月2日到期", "契約到期日是12月2日", "契約12月2日開始", "12月2日簽的契約？", "契約是12月2日簽的嗎", "契約12月2日簽的嗎？謝謝", "契約怎麼簽？", "契約要準備什麼"]) {
    const one = await run(...WHO, MOVE, say); assert.equal(one.sign, "", say); assert.equal((await run(...WHO, MOVE, say, PLAN)).saved[1], "", say);
    await run(...WHO, "12月2日簽的租賃契約", MOVE, PLAN, say, PLAN); assert.deepEqual([desk.move.date.date, desk.move.signed, desk.move.renting], ["2026-12-17", "2026-12-02", true], say);
  }
  assert.deepEqual((await pressed([...WHO, MOVE, "契約還沒簽", PLAN], { move: "2026-12-17", sign: "" })).saved, ["2026-12-17", ""]);
});
