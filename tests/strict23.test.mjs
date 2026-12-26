// The twenty-third outside reading. The language is decided by the sentence and not by a letter: a name, a dish, an address or a single word in an
// English, Korean or Spanish chat leaves that chat on the code of the live page. And a question mark makes a question of the clause before it, whatever follows.
import assert from "node:assert/strict";
import { test } from "node:test";
import { hasTongue, tongueOf } from "../tongues.js";
import { pressed, run } from "./lunar.mjs";

const EN = ["My name is Thắng.", "My surname is 金.", "I eat phở.", "My name is Đỗ Thị Mới", "My landlord is 李在明.", "I'm Nguyễn Văn Là", "I like bún chả and bánh mì", "We ate 麻婆豆腐 yesterday", "The shop is called 狗不理包子", "My address is 安養市 萬安區 安養路 12號", "I live on Đường Lê Lợi", "Call me Ngọc Ánh", "phở bò", "Nguyễn Thị Ánh", "李在明", "狗不理包子", "租房", "Thuê", "I am Nha Trang", "Quán Cơm Nhà", "Hi, Phạm Thị Nhà here", "你好"];
const KO = ["安養市 萬安區", "제 이름은 Thắng이에요", "성은 金이에요", "金在明", "phở 좋아해요", "東安區 冠陽洞", "京畿道 安養市 東安區 1234", "Đặng Văn Lâm", "麻辣燙", "Bánh xèo", "제 친구는 李在明이에요"];
const ES = ["Soy Bùi Thị Có", "Me llamo Đạt.", "Mi apellido es 金.", "Como phở.", "Soy Đỗ Văn Minh", "Me llamo Thang", "Vivo en 安養市 萬安區", "Mi casero es 李在明", "Me gusta el bánh mì", "Mi amigo se llama Ngọc", "Trần Thị Hà", "牛肉麵", "Hủ tiếu"];
const TALK = { en: ["I am a Korean citizen.", "I rent.", "I signed the lease on December 3.", "I moved on December 14.", "Make my checklist."], ko: ["저는 한국인이에요.", "월세예요.", "12월 3일에 계약했어요.", "12월 14일에 이사했어요.", "체크리스트를 만들어 주세요."], es: ["Soy ciudadano coreano.", "Vivo de alquiler.", "Firmé el contrato el 3 de diciembre.", "Me mudé el 14 de diciembre.", "Haz mi lista."] };
test("46 names, dishes, addresses and single words in English, Korean and Spanish chats switch nothing, wherever they stand", () => {
  assert.equal(EN.length + KO.length + ES.length, 46);
  for (const [lang, says] of [["en", EN], ["ko", KO], ["es", ES]]) for (const say of says) for (let at = 1; at <= TALK[lang].length; at++) assert.equal(hasTongue([...TALK[lang].slice(0, at), say, ...TALK[lang].slice(at)]), false, say);
  // A sentence with its own words around the name does so as the first one too.
  for (const say of [...EN.slice(0, 12), "제 이름은 Thắng이에요", ...ES.slice(0, 9)]) assert.equal(tongueOf(say), "", say);
});
const FIRST = { zh: ["安養市 萬安區", "租房", "我是韩国人", "我租房", "12月17号搬家", "做清单", "我有登录证", "什么时候申报", "搬家后怎么办", "請問遷入申報到幾號", "我是登錄外國人", "12月2号签的租房合同", "合同还没签", "我要搬到安养", "沙发怎么扔", "我12月20日搬家了", "帮我列清单", "你好，我刚搬来", "我有ARC卡，12月20号搬家", "昨天搬家了"],
  vi: ["Tôi là người Hàn Quốc", "Tôi thuê nhà", "toi thue nha", "Tôi chuyển nhà ngày 17 tháng 12", "toi chuyen nha 17/12", "Lập danh sách", "lap danh sach", "Khi nào phải khai báo?", "Tôi có thẻ ARC", "co the arc", "ký hợp đồng ngày 4 tháng 12", "ky hop dong 4/12", "Mình muốn chuyển đến Anyang", "Vứt ghế sofa ở đâu", "Tôi chưa ký hợp đồng", "hôm qua tôi chuyển nhà", "nguoi nuoc ngoai, thue nha", "Xin chào, tôi mới chuyển đến", "Tôi là công dân Hàn Quốc", "nhà tự mua"] };
test("40 plain first sentences are still known as Chinese or Vietnamese, and whole sentences also after another language", () => {
  for (const [tongue, says] of Object.entries(FIRST)) { assert.equal(says.length, 20); for (const say of says) assert.equal(tongueOf(say), tongue, say); }
  for (const say of ["我租房", "我还没签租约", "合同还没签", "我12月14日搬家", "tôi thuê nhà", "toi chua ky hop dong", "Tôi chuyển nhà ngày 14 tháng 12"]) assert.equal(hasTongue([...TALK.en, say]), true, say);
});
test("a visitor who opened the page in Chinese or Vietnamese stays there", () => {
  const { document } = globalThis;
  for (const [lang, say, mine] of [["zh-Hans", "租房", "zh"], ["zh-Hant", "安養市 萬安區", "zh"], ["vi", "phở", "vi"]]) { globalThis.document = { documentElement: { lang } }; try { assert.equal(hasTongue(["Hello there", "My name is Kim", say]), true, mine); } finally { if (document) globalThis.document = document; else delete globalThis.document; } }
});
const WHO = { zh: ["我是韩国人", "我租房"], vi: ["Tôi là người Hàn Quốc", "Tôi thuê nhà"] };
test("a question mark after the clause with the day makes it a question, whatever follows", async () => {
  for (const [lang, ...says] of [["zh", "我12月11日搬家？谢谢", "我12月11日搬家？", "我12月11日搬家?谢谢", "我12月11日搬家？？ 谢谢！", "我12月11日搬家？我不知道", "我12月11日搬家，对吗？谢谢", "我12月11日搬家，是吗", "12月11日搬家？做清单"], ["vi", "Tôi chuyển nhà ngày 11 tháng 12? Cảm ơn.", "Toi chuyen nha ngay 11 thang 12? Cam on!", "Tôi chuyển nhà ngày 11 tháng 12?", "Tôi chuyển nhà ngày 11/12? Cảm ơn bạn", "Tôi chuyển nhà ngày 11 tháng 12, đúng không? Cảm ơn"]]) for (const say of says) {
    const one = await run(...WHO[lang], say); assert.equal(one.move + one.saved.join(""), "", say); assert.ok((/不知道/.test(say) ? ["home", "moveDay"] : ["moveDay"]).includes(one.question?.slot), say); assert.doesNotMatch(one.content, /December 2\d|Dec 2\d/, say);
  }
  for (const [lang, say] of [["zh", "我12月11日搬家。什么时候之前要申报？谢谢"], ["vi", "Tôi chuyển nhà ngày 11 tháng 12. Khi nào phải khai báo? Cảm ơn."]]) assert.equal((await run(...WHO[lang], say)).move, "2026-12-11", say);
});
test("so does one after renting, in either language of a mixed chat", async () => {
  for (const say of ["I rent?", "I rent? Thanks", "I rent, right?", "월세예요?", "¿Vivo de alquiler?", "我租房？谢谢", "Tôi thuê nhà? Cảm ơn"]) {
    const chat = ["我是韩国人", "我12月14日搬家", say, "帮我做清单"], open = await run(...chat); assert.deepEqual([...open.saved, open.dialogs.length, open.question?.slot], ["", "", 0, "home"], say);
    assert.equal((await pressed(chat, { home: "owns" })).renting, false, say);
  }
  for (const say of ["I moved on December 11?", "I moved on December 11? Thanks", "12월 11일에 이사했어요?", "¿Me mudé el 11 de diciembre?"]) { const one = await run(...WHO.zh, say, "帮我做清单"); assert.equal(one.saved[0] + one.move, "", say); assert.equal(one.question?.slot, "moveDay", say); }
});
