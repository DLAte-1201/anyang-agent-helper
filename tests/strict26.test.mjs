// The twenty-sixth outside reading. A name at the start of a sentence says nothing of the language. And in a chat with Chinese or Vietnamese a home that
// is owned is asked about, however plainly somebody seems to say it in another language: the words can be a son's.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { desk } from "../desk.js";
import { isEven, tongueOf } from "../tongues.js";
import { pressed, run } from "./lunar.mjs";

test("a name that begins an English or Spanish sentence switches nothing and offers nothing", () => {
  const all = [...readFileSync(new URL("names26.txt", import.meta.url), "utf8").trim().split(/\r?\n/).filter((line) => !line.startsWith("#")), "Viet needs a map.", "Theo needs a visa.", "Gio needs a day pass.", "theo needs a visa", "Viet wants a map", "Nha has a bed", "Hi. Theo needs a visa.", "Mua is a friend", "Dau got a new home", "Xe is late", "Khoa needs a bus", "Viet can do it", "Gio, can you come?"];
  assert.ok(all.length >= 70); assert.deepEqual(all.filter((text) => tongueOf(text) || isEven(text)), []);
});
test("a capital at the start of a Vietnamese sentence takes nothing away", () => {
  const all = ["Toi moi den Anyang", "Toi can thue nha", "Toi co the ARC", "Xin chao", "Theo luat thi phai lam gi", "Viet Nam gui tien ve the nao", "Gio nao mo cua", "Xe buyt o dau", "Em moi qua han", "Minh o tro gan ga", "Cho em hoi chut", "Dang ky tam tru o dau", "Mua the xe buyt o dau", "May gio mo cua vay", "Nha moi cua em o anyang", "Tim nha tro", "Co can hen truoc ko", "Di xe buyt the nao", "Can mang theo gi?", "Do rac luc may gio", "Toi khong biet tieng han", "Bao nhieu ngay phai khai bao"];
  assert.deepEqual(all.filter((text) => tongueOf(text) !== "vi"), []);
  const first = readFileSync(new URL("first25-openings.txt", import.meta.url), "utf8").trim().split(/\r?\n/).filter((line) => !line.startsWith("#")).map((text) => text[0].toUpperCase() + text.slice(1)); // "Làm ơn" loses its first word, since "on" is English as well.
  assert.deepEqual(first.filter((text) => tongueOf(text) !== "vi"), ["Lam on cho hoi chut"]);
});
test("the words of a son settle nothing: the home is asked, before the list and after it", async () => {
  for (const [who, move, home, plan, was] of [["Tôi là người Hàn Quốc", "Tôi chuyển nhà ngày 14 tháng 12", "Tôi thuê nhà", "Lập danh sách", "rents"], ["我是韩国人", "我12月14日搬家", "房子是我自己的", "帮我做清单", "owns"]])
    for (const say of ["These are my son's words. I own my home.", "Mi hijo dice... Alquilo.", "¿Alquilo", "I own my home.", "Alquilo."]) {
      const chat = [who, move, home, say, plan], one = await run(...chat); assert.deepEqual([one.question?.slot, one.dialogs.length, ...one.saved], ["home", 0, "", ""], chat.join(" >> "));
      const end = await pressed(chat, { home: was, move: "2026-12-14", sign: "" }); assert.equal(end.renting, was === "rents", say); assert.equal(desk.tasks.some((task) => /^plan-lease/.test(task.id)), was === "rents", say);
      const after = await run(who, move, home, plan, say, plan); assert.equal(after.saved[0], "2026-12-14"); assert.equal(desk.move.renting, was === "rents", say); assert.equal(after.question?.slot, "home", say);
    }
});
test("an opening question mark without a closing one is a question too", async () => {
  for (const [who, move, plan] of [["我是韩国人", "我12月14日搬家", "帮我做清单"], ["Tôi là người Hàn Quốc", "Tôi chuyển nhà ngày 14 tháng 12", "Lập danh sách"]]) for (const say of ["¿Soy inquilino", "¿Soy inquilina", "¿Vivo de alquiler", "¿Vivo de alquiler. Gracias."]) {
    const chat = [who, move, say, plan], one = await run(...chat); assert.deepEqual([one.question?.slot, one.dialogs.length, ...one.saved], ["home", 0, "", ""], chat.join(" >> "));
    for (const home of ["rents", "owns"]) assert.equal((await pressed(chat, { home, move: "2026-12-14", sign: "" })).renting, home === "rents", chat.join(" >> "));
  }
});
