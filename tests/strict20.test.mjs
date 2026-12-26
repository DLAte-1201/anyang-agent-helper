// The twentieth outside reading. The rule for the lunar calendar is turned round: in Chinese and Vietnamese every word that can mean it leads
// to the question, unless it clearly belongs to another thing. The sentences put together by a script are in lunar.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { T, run } from "./lunar.mjs";
import { empty, goOn, play, setToday } from "./play.mjs";

test("a lunar word that belongs to another thing leaves the day of the move", async () => {
  for (const [lang, ...turns] of [["zh", "12月18号搬家", "我生日是农历12月5号"], ["zh", "12月18号搬家，我生日是农历十一月初五"], ["zh", "12月18號搬家", "我媽生日是農曆的"], ["zh", "12月18号搬家", "爷爷的忌日是阴历12月3号"], ["zh", "我12月18号搬家，下个月是农历新年"],
    ["vi", "Tôi chuyển nhà ngày 18 tháng 12", "Sinh nhật tôi là 5/12 âm lịch"], ["vi", "Tôi chuyển nhà ngày 18 tháng 12, sinh nhật tôi là ngày 5 tháng 12 âm lịch"], ["vi", "toi chuyen nha 18/12", "sinh nhat toi tinh theo am lich"], ["vi", "Tôi chuyển nhà ngày 18 tháng 12", "ngày giỗ bà là 3/12 âm"], ["vi", "Tôi chuyển nhà ngày 18 tháng 12", "Chúng ta cảm ơn"]]) {
    const t = T[lang], one = await run(...t.who, ...turns, t.plan); assert.equal(one.saved[0], "2026-12-18", turns.join(" >> "));
  }
  // Not clear whose day it is: asked.
  for (const [lang, ...turns] of [["zh", "12月18号搬家，那天是我生日，农历的"], ["zh", "我生日那天搬家，农历12月5号"], ["zh", "12月18号搬家", "跟我生日一样，是农历"], ["vi", "Tôi chuyển nhà ngày 18 tháng 12, đúng sinh nhật tôi, âm lịch"], ["vi", "Sinh nhật tôi chuyển nhà 18/12 âm lịch"]]) { const t = T[lang], one = await run(...t.who, ...turns, t.plan); assert.equal(one.saved[0] + one.move, "", turns.join(" >> ")); }
});
test("a contract that is no lease: no lease report and no question for a day of signing, but what any other matter gets", async () => {
  const { content: other } = await run("今天天气真好");
  for (const text of ["我12月9日签了雇佣合同", "12月9日签的聘用合同", "我签了健身房的合同", "12月9号签了宽带合同", "我12月9日簽了僱傭合約", "12月9日签了装修合同", "Tôi ký hợp đồng lắp internet 9/12", "Tôi ký hợp đồng 9/12 lắp internet", "ky hop dong lap mang ngay 9/12", "Tôi ký hợp đồng lao động ngày 9 tháng 12", "Tôi ký hợp đồng thử việc 9/12", "Tôi ký hợp đồng mua xe ngày 9 tháng 12"]) {
    const one = await run(text); assert.ok(!["moveDay", "signed", "whichDay"].includes(one.question?.slot), `${text} asks ${one.question?.slot}`); assert.ok(one.content === other || /I have not looked anything up for that/.test(one.content), text); assert.equal(one.sign, "", text);
  }
  for (const text of ["Tôi ký hợp đồng ngày 9/12 năm 2026 với chủ nhà", "我12月9日签了租房合同", "12月9日签的合同，租赁申报到哪天"]) assert.match((await run(text)).content + JSON.stringify((await run(text)).question), /lease|signed/, text);
});
test("a job contract, then a bare date and a move: no lease is saved from it", async () => {
  for (const first of ["我12月9日签了雇佣合同", "Tôi ký hợp đồng lắp internet 9/12"]) assert.equal((await run(first, "December 9, 2026", "I am a Korean citizen.", "I moved on December 18.", "Make my checklist.")).sign, "", first);
});
test("a parcel, a job or a school that moves, told after the day of the move, changes nothing", async () => {
  for (const [lang, move, ...others] of [["vi", "Tôi chuyển nhà ngày 18 tháng 12", "Tôi đã ký nhận bưu kiện 9/12", "vừa ký nhận hàng 9/12", "Tôi ký hợp đồng thử việc 9/12"], ["zh", "12月18号搬家", "12月9日签收了快递", "12月9日学校搬家", "我12月9号签了入职合同"]]) for (const other of others) { const t = T[lang], one = await run(...t.who, move, other, t.plan); assert.deepEqual(one.saved, ["2026-12-18", ""], other); }
  for (const text of ["12月9日学校搬家", "12月9日公司搬家", "Tôi đã ký nhận bưu kiện 9/12"]) assert.ok(!(await run(text)).question, text);
});
test("a lease not signed yet leaves the day of the move, takes back a signing day of before, and the signing day is asked for beside the list", async () => {
  const W = [["zh", "12月18号搬家", "12月9号签的租房合同", ["我还没签租约", "租约还没签呢", "其实我还没签合同"]], ["vi", "Tôi chuyển nhà ngày 18 tháng 12", "Tôi ký hợp đồng thuê nhà ngày 9 tháng 12", ["Tôi chưa ký hợp đồng thuê nhà", "em van chua ky hd", "Chưa ký đâu"]], ["en", "I moved on December 18.", "I signed the lease on December 9.", ["I have not signed the lease yet", "I haven't signed the lease yet.", "The lease is not signed yet."]], ["ko", "12월 18일에 이사했어요", "12월 9일에 계약했어요", ["아직 계약 안 했어요", "계약서에 아직 서명 안 했어요"]], ["es", "Me mudé el 18 de diciembre.", "Firmé el contrato el 9 de diciembre.", ["Todavía no he firmado el contrato.", "No he firmado todavía"]]];
  const own = { ...T, en: { who: ["I am a Korean citizen.", "I rent."], plan: "Make my checklist." }, ko: { who: ["저는 한국인이에요", "월세예요"], plan: "체크리스트를 만들어 주세요." }, es: { who: ["Soy ciudadano coreano.", "Vivo de alquiler."], plan: "Haz mi lista." } };
  for (const [lang, move, sign, says] of W) for (const text of says) for (const turns of [[move, text], [text, move], [sign, move, text]]) { const t = own[lang], one = await run(...t.who, ...turns, t.plan); assert.deepEqual(one.saved, ["2026-12-18", ""], turns.join(" >> ")); assert.equal(one.question?.slot, "signed", turns.join(" >> ")); }
  assert.equal((await run("I am a Korean citizen.", "I rent.", "I signed the lease on December 6.", "I moved on December 18.", "I did not sign on December 6.", "Make my checklist.")).sign, "");
});
test("a list that was saved from a day said to be lunar afterwards is marked, and the visitor's own notes stay", async () => {
  for (const [lang, move, ...words] of [["vi", "Tôi chuyển nhà 18/12", "Ngày chuyển nhà là ngày âm lịch", "đó là âm nhé"], ["zh", "12月18号搬家", "搬家日期是农历", "我说的是阴历哦"]]) for (const word of words) {
    const t = T[lang]; setToday("2026-12-26"); empty(); const chat = [...t.who, move, t.plan]; await play(chat); assert.equal(desk.move.date.date, "2026-12-18"); desk.addTask({ text: "Buy curtains" });
    await goOn([...chat, word]); assert.ok(desk.current().find((task) => task.id === "plan-report").doubt, word); await goOn([...chat, word, t.plan]); assert.ok(desk.current().find((task) => task.id === "plan-report").doubt, word); assert.ok(desk.tasks.some((task) => task.text === "Buy curtains"));
    await goOn([...chat, word, "I move on Wednesday, January 27, 2027.", t.plan]); assert.equal(desk.move.date.date, "2027-01-27", word); assert.ok(!desk.current().find((task) => task.id === "plan-report").doubt, word);
  }
});
test("Tết or 春节 alone, and then a day: asked", async () => {
  for (const [lang, word, move] of [["vi", "Tết", "Tôi chuyển nhà ngày 18 tháng 12"], ["vi", "dịp Tết", "chuyen nha 18/12"], ["zh", "春节", "12月18号搬家"], ["zh", "过年的时候", "12月18号搬家"]]) { const t = T[lang]; assert.equal((await run(...t.who, word, move, t.plan)).saved[0], "", word); }
});
test("a signing day that was told and not understood is asked for beside the list and never left out in silence", async () => {
  for (const [lang, ...turns] of [["zh", "我12月4号就入住了，12月21号才补签合同"], ["zh", "先搬后签，12月19号搬的，12月2号签的", "说错了，是先签后搬"], ["zh", "我先入住再簽約，12月12號入住，12月22號才簽"], ["vi", "Em vào ở ngày 12 tháng 12, đến 20/12 mới ký hợp đồng"]]) {
    const t = T[lang], chat = [...t.who, ...turns, t.plan]; let one = await run(...chat); if (one.question?.slot === "moveDay") one = await run(...chat, "I move on Saturday, December 19, 2026.");
    assert.ok(one.saved[1] || one.question?.slot === "signed", `${turns.join(" >> ")} ${one.saved} ${one.question?.slot}`);
  }
});
test("another matter named to put the day of the move right is no harmless remark", async () => {
  for (const [lang, move, ...says] of [["vi", "Tôi chuyển nhà ngày 18 tháng 12", "Tôi không chuyển nhà hôm đó.", "tôi không chuyển đi", "hôm đó tôi dọn dẹp thôi", "ngày 18/12 tôi ký nhận bưu phẩm", "ngày 18 là chuyển trường", "đó là ngày chuyển trường", "thật ra tôi chuyển công ty", "18/12 là sinh nhật tôi", "không, 9/12 tôi ký nhận bưu kiện"], ["zh", "12月18号搬家", "那天是搬东西", "其实是搬公司", "18号是签收快递", "12月18号学校搬家", "只是搬东西", "是公司搬家", "12月18号是我生日", "那天是我农历生日", "不是，12月9号签收快递"]]) for (const say of says) {
    const t = T[lang], one = await run(...t.who, move, say, t.plan); assert.equal(one.saved[0] + one.move, "", say);
  }
});
