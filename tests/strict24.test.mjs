// The twenty-fourth outside reading. In a chat with Chinese or Vietnamese in it a message with a question mark never settles whether the home is rented.
// And the first words of a newcomer, typed in Vietnamese without marks as on a telephone, are answered in Vietnamese.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { desk } from "../desk.js";
import { tongueOf } from "../tongues.js";
import { visitor } from "../visitor.js";
import { messages } from "./offered.mjs";
import { pressed, run } from "./lunar.mjs";
import { empty, play, setToday } from "./play.mjs";

const ASKED = ["¿Alquilo? Gracias.", "¿Alquilo?", "Alquilo? Gracias.", "¿Alquilo? Thanks.", "¿Alquilo? ¡Gracias!", "¿Vivo de alquiler? Gracias.", "¿Soy inquilino? Gracias.", "¿Estoy alquilando? Gracias.", "세를 들어 살아요, 맞죠? 감사해요.", "세를 들어 살아요? 감사합니다.", "월세예요, 그렇죠?", "I rent? Thanks.", "I rent, don't I? Thanks", "I'm renting, okay?", "I am a tenant? ok", "I rent. When must I report my move?", "我租房？谢谢", "我租房，对不对？谢谢", "我租房。几号前申报？", "Tôi thuê nhà? Cảm ơn", "toi thue nha dung khong? cam on"];
const LEAD = [["我是韩国人", "我12月14日搬家", "帮我做清单"], ["Tôi là người Hàn Quốc", "Tôi chuyển nhà ngày 14 tháng 12", "Lập danh sách"], ["toi la nguoi han quoc", "toi chuyen nha 14/12", "lap danh sach"]];
test("a message with a question mark anywhere in it does not settle the renting: no list, no word of a lease, and the button asks", async () => {
  for (const [who, move, plan] of LEAD) for (const say of ASKED) {
    const chat = [who, move, say, plan], one = await run(...chat); assert.deepEqual([one.question?.slot, one.dialogs.length, ...one.saved], ["home", 0, "", ""], chat.join(" >> ")); assert.doesNotMatch(one.content, /\blease\b|contrato|임대차/, chat.join(" >> "));
    for (const home of ["rents", "owns"]) { const end = await pressed(chat, { home, move: "2026-12-14", sign: "" }); assert.deepEqual([end.saved[0], end.renting], ["2026-12-14", home === "rents"], `${chat.join(" >> ")} ${home}`); }
  }
});
test("nor does it change a list that is saved as not rented", async () => {
  for (const say of ASKED) { await pressed(["我是韩国人", "房子是我自己的", "我12月14日搬家", "帮我做清单", say, "帮我做清单"].slice(0, 4), { home: "owns", move: "2026-12-14" }); assert.equal(desk.move.renting, false); const one = await run("我是韩国人", "房子是我自己的", "我12月14日搬家", "帮我做清单", say, "帮我做清单"); assert.equal(desk.move.renting, false, say); assert.equal(one.question?.slot, "home", say); }
});

/** The sentences of the report, then 60 typed as on a telephone. */
const REPORT = ["xin chao", "Xin chào", "chao ban", "minh moi den Anyang", "moi den Anyang", "tim nha tro", "dang ky tam tru", "bao doi dia chi the nao?", "em moi sang han", "lan dau den Anyang", "minh moi nhan chia khoa", "moi qua han", "cach bo ghe sofa o day?", "moi den day, di tau the nao?", "chao anh chi, em moi qua", "minh can bao voi ai?", "toi moi den Anyang"];
const PHONE = ["chao ad", "xin chao moi nguoi", "chao admin cho em hoi", "alo cho hoi voi", "ad oi cho em hoi", "mn oi cho minh hoi", "cho e hoi chut", "minh hoi ti dc ko", "em moi qua han quoc", "em moi sang dc 2 ngay", "moi sang han can lam gi", "e vua qua han", "minh vua den anyang hom qua", "moi chuyen den anyang", "vua chuyen nha xong", "toi moi chuyen toi day", "minh sap chuyen nha", "em tim phong tro", "tim phong o anyang", "minh dang tim nha", "can thue phong", "thue nha can giay to gi", "thue phong xong lam gi", "ky hop dong xong lam gi", "hop dong thue nha bao o dau",
  "dang ky dia chi o dau", "dang ky dia chi moi", "dk tam tru o dau", "doi dia chi o dau", "doi dia chi the ntn", "khai bao dia chi", "khai bao chuyen nha the nao", "bao chuyen nha o dau z", "di dau de bao dia chi", "lam the arc o dau", "the nguoi nuoc ngoai lam o dau", "khi nao phai khai bao", "bao nhieu ngay phai khai bao", "phai lam gi khi moi den", "lam sao de dang ky", "em can lam gi truoc", "cho minh hoi cach vut rac", "vut rac o dau", "bo ghe cu o dau", "rac do an bo dau", "mua tui rac o dau", "di tau den seoul the nao", "minh ko biet tieng han", "co ai noi tieng viet ko", "noi tieng viet dc ko", "giup minh voi", "giup em voi a", "em la du hoc sinh moi qua", "minh la nguoi viet", "vo chong em moi den", "nha minh moi chuyen den anyang", "toi muon hoi ve nha", "toi can giup do", "minh nhan nha hom nay", "em nhan phong roi"];
test("a newcomer's first words in Vietnamese without marks are known, and answered in Vietnamese", async () => {
  assert.equal(PHONE.length, 60); const missed = [...REPORT, ...PHONE].filter((say) => tongueOf(say) !== "vi"); assert.deepEqual(missed, []);
  for (const say of REPORT) { setToday("2026-12-26"); empty(); await play([say]); assert.equal(visitor.tongue, "vi", say); }
});
test("no first message in English, Korean or Spanish is taken for Vietnamese", () => {
  const chats = JSON.parse(readFileSync(new URL("strict19-chats.json", import.meta.url))).map((one) => one.at(-1)), firsts = new Set([...messages(), ...chats].map(([first]) => first).filter((text) => !/\p{Script=Han}|[ăđơưạ-ỹ]|\b(?:toi|nha|ngay|thang|thue|nguoi|bao)\b/iu.test(text)));
  assert.ok(firsts.size > 2000); assert.deepEqual([...firsts].filter((text) => tongueOf(text)), []);
  for (const text of ["No, the day before", "Hi", "Chao", "Ciao", "Can I bring the can?", "¿Va la moto?", "Can do", "Tim and Lan", "Hola, me voy a mudar", "No co-op, the bin?", "Hà Nội", "Đà Nẵng"]) assert.equal(tongueOf(text), "", text);
});
