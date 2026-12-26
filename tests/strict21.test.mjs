// The twenty-first outside reading: which clause may touch which fact. Three kinds of clause, a denial of renting, a lease that is not signed yet
// and a contract that is no lease, put together by a script in five languages, each before and after the list, alone and beside the others.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { homeOf } from "../visitor.js";
import { run } from "./lunar.mjs";
import { empty, goOn, play, setToday } from "./play.mjs";

const T = {
  en: { who: "I am a Korean citizen.", rent: "I rent.", sign: "I signed the lease on December 2.", move: "I moved on December 17.", plan: "Make my checklist.", join: [" and ", ". ", ", ", " but "],
    denial: ["I am not renting", "I do not rent", "I don't rent", "I am not a tenant", "I own the flat"], open: ["I have not signed the lease yet", "I haven't signed the lease yet", "the lease is not signed yet", "I still haven't signed my rental contract", "I have not signed the lease"],
    mixed: ["I am not renting and have not signed any lease.", "I do not rent or sign leases.", "I never rent or sign a lease.", "I do not rent and will never sign a lease.", "I neither rent nor signed a lease."], other: ["I have not signed the {} contract yet", "The {} contract is not signed yet", "I haven't signed my {} contract"], things: ["employment", "internet", "phone", "insurance", "gym", "work"], more: ["I have not signed for the package yet.", "I have not signed up for the gym yet."] },
  ko: { who: "저는 한국인이에요", rent: "월세예요", sign: "12월 2일에 계약했어요", move: "12월 17일에 이사했어요", plan: "체크리스트를 만들어 주세요.", join: [". ", ", "],
    denial: ["세를 들어 살지 않아요", "월세 아니에요", "자가예요", "임차인이 아니에요"], open: ["아직 계약 안 했어요", "임대차 계약서에 아직 서명 안 했어요", "월세 계약은 아직 안 했어요", "계약서 아직 안 썼어요"], mixed: [],
    other: ["아직 {}계약서에 서명 안 했어요", "{} 계약은 아직 안 했어요", "{}계약서 아직 안 썼어요"], things: ["근로", "인터넷", "보험", "휴대폰", "고용"], more: ["택배 서명 아직 안 했어요"] },
  es: { who: "Soy ciudadano coreano.", rent: "Vivo de alquiler.", sign: "Firmé el contrato el 2 de diciembre.", move: "Me mudé el 17 de diciembre.", plan: "Haz mi lista.", join: [" y ", ". ", ", "],
    denial: ["No soy inquilino", "No alquilo", "No vivo de alquiler", "Soy propietario"], open: ["Todavía no he firmado el contrato de alquiler", "Aún no firmé el contrato de alquiler", "No he firmado el contrato de alquiler todavía"], mixed: ["No soy inquilino ni firmé un contrato.", "No alquilo ni firmé contrato de alquiler."],
    other: ["No he firmado el contrato de {}.", "Todavía no he firmado el contrato de {}", "El contrato de {} no está firmado aún"], things: ["trabajo", "internet", "teléfono", "seguro"], more: ["No he firmado el paquete todavía."] },
  zh: { who: "我是韩国人", rent: "我租房", sign: "12月2号签的租房合同", move: "12月17号搬家", plan: "做清单", join: ["，", "。"],
    denial: ["我不租房", "我不是租的", "房子是我自己的"], open: ["我还没签租约", "租房合同还没签", "还没签租房合同呢"], mixed: [], other: ["我还没签{}合同", "{}合同还没签", "我没签{}合同"], things: ["劳动", "网络", "保险", "手机", "快递"], more: ["我还没签收快递"] },
  vi: { who: "Tôi là người Hàn Quốc", rent: "Tôi thuê nhà", sign: "Tôi ký hợp đồng thuê nhà ngày 2 tháng 12", move: "Tôi chuyển nhà ngày 17 tháng 12", plan: "Lập danh sách", join: [", ", " và ", ". "],
    denial: ["Tôi không thuê nhà", "nhà tự mua", "tôi không phải thuê"], open: ["Tôi chưa ký hợp đồng thuê nhà", "hợp đồng thuê nhà chưa ký", "tôi vẫn chưa ký hợp đồng thuê"], mixed: [], other: ["Tôi chưa ký hợp đồng {}", "hợp đồng {} chưa ký", "tôi vẫn chưa ký hợp đồng {}"], things: ["lao động", "internet", "bảo hiểm", "điện thoại", "giao hàng"], more: ["Tôi chưa ký nhận bưu phẩm"] },
};
const othersOf = (t) => [...t.other.flatMap((way) => t.things.map((one) => way.replace("{}", one))), ...t.more], lease = () => desk.tasks.some((task) => /^plan-lease/.test(task.id)), clean = (text) => text.replace(/\.(?=$|[.,])/g, "").replace(/([.。,，]) ?[.。]/g, "$1");
for (const [lang, t] of Object.entries(T)) {
  test(`${lang}: who says that they do not rent gets no lease tasks, whatever is said of signing beside it`, async () => {
    const pairs = t.denial.flatMap((no) => t.open.flatMap((open) => t.join.flatMap((join) => [no + join + open, open + join + no])));
    for (const text of [...t.denial, ...t.mixed, ...pairs.map(clean)]) for (const turns of [[t.who, t.rent, t.move, text, t.plan], [t.who, t.rent, text, t.move, t.plan], [t.who, text, t.move, t.plan]]) { await run(...turns); assert.ok(!lease() && !desk.move?.renting, turns.join(" >> ")); }
    for (const no of t.denial) for (const open of t.open) { await run(t.who, no, open, t.move, t.plan); assert.ok(!lease(), `${no} >> ${open}`); }
  });
  test(`${lang}: a lease not signed yet takes back the signing day only, before and after the list`, async () => {
    for (const open of t.open) {
      let one = await run(t.who, t.rent, t.sign, t.move, open, t.plan); assert.deepEqual(one.saved, ["2026-12-17", ""], open); assert.ok(lease(), open); assert.equal(one.question?.slot, "signed", open);
      const chat = [t.who, t.rent, t.sign, t.move, t.plan]; await run(...chat); assert.deepEqual([desk.move.date.date, desk.move.signed], ["2026-12-17", "2026-12-02"]); one = await goOn([...chat, open]); one = await goOn([...chat, open, t.plan]); assert.deepEqual([desk.move.date.date, desk.move.signed || ""], ["2026-12-17", ""], open); assert.ok(lease(), open);
    }
  });
  test(`${lang}: another contract takes no signing day from the lease, before and after the list`, async () => {
    for (const other of othersOf(t)) {
      const chat = [t.who, t.rent, t.sign, t.move, t.plan]; await run(...chat); await goOn([...chat, other]); await goOn([...chat, other, t.plan]); assert.deepEqual([desk.move?.date.date, desk.move?.signed], ["2026-12-17", "2026-12-02"], other);
      const one = await run(t.who, t.rent, t.sign, t.move, other, t.plan); assert.ok(!desk.move || desk.move.signed === "2026-12-02", `${other} saved ${one.saved}`);
      // The bare "contract" of a later message can be that other one.
      await run(t.who, t.rent, other, t.sign, t.move, t.plan); assert.ok(!desk.move || desk.move.signed === "2026-12-02", other);
    }
  });
}
test("an early word that the lease is open does not hold once it was signed", async () => {
  const chat = ["I am a Korean citizen.", "I rent.", "I have not signed the lease yet.", "I signed the lease on December 2.", "I moved on December 17.", "Make my checklist."]; await run(...chat); assert.equal(desk.move.signed, "2026-12-02");
  for (const other of ["I have not signed the employment contract yet.", "I never said that."]) { await goOn([...chat, other]); await goOn([...chat, other, "Make my checklist."]); assert.equal(desk.move.signed, "2026-12-02", other); }
});
test("a bare contract is the lease only where no other one is named", async () => {
  const chat = ["I am a Korean citizen.", "I rent.", "I signed the lease on December 2.", "I moved on December 17.", "Make my checklist."];
  await run(...chat); await goOn([...chat, "I have not signed the contract yet.", "Make my checklist."]); assert.equal(desk.move.signed || "", "");
  await run(...chat); await goOn([...chat, "My employment contract comes in January.", "I have not signed the contract yet.", "Make my checklist."]); assert.equal(desk.move.signed, "2026-12-02");
});
test("Vietnamese with its marks: giờ is no giỗ and cũng no cúng; a lunar word belongs to another matter only when that one is named", async () => {
  const who = ["Tôi là người Hàn Quốc", "Tôi thuê nhà"], move = "Tôi chuyển nhà ngày 17 tháng 12", plan = "Lập danh sách", bare = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D");
  const lead = ["Bây giờ", "Giờ", "Đó cũng", "Ngày đó cũng", "Lúc nãy giờ", "Cũng", "Cưới xong", "Cùng hôm", "Trong giờ làm"], say = ["tôi mới nhớ là ngày âm lịch", "là ngày âm lịch", "tính theo âm lịch", "là âm nhé", "mới thấy là lịch âm"];
  for (const a of lead) for (const b of say) for (const text of [`${a} ${b}`, bare(`${a} ${b}`)]) {
    const one = await run(...who, move, text, plan); assert.equal(one.saved[0] + one.move, "", text); assert.equal((await run(...who, `${move}. ${text}`, plan)).saved[0], "", text);
    const chat = [...who, move, plan]; await run(...chat); await goOn([...chat, text]); assert.ok(desk.current().find((task) => task.id === "plan-report").doubt, text);
  }
  for (const text of ["Sinh nhật tôi là 5/12 âm lịch", "Giỗ bà tôi là 3/12 âm lịch", "Đám giỗ ông tính theo âm lịch", "sinh nhat me toi tinh theo am lich"]) assert.equal((await run(...who, move, text, plan)).saved[0], "2026-12-17", text);
});
test("homeOf hears a denial before anything about signing", () => { for (const t of Object.values(T).slice(0, 3)) for (const text of [...t.denial, ...t.mixed]) assert.equal(homeOf([t.rent, text]), "owns", text); setToday("2026-12-26"); empty(); assert.ok(play); });
test("a lease still to be signed that the page heard as renting before is heard so now", async () => {
  for (const text of ["I have yet to sign the lease.", "The lease hasn't been signed yet.", "El contrato de alquiler no está firmado aún."]) { const es = /contrato/.test(text); await run(es ? "Soy ciudadano coreano." : "I am a Korean citizen.", text, es ? "Me mudé el 17 de diciembre." : "I moved on December 17.", es ? "Haz mi lista." : "Make my checklist."); assert.equal(desk.move?.renting, true, text); }
});
test("Korean: the kind of lease that is still to be signed says that they rent, and no lease at all is as before", async () => {
  for (const text of ["아직 월세 계약 전이에요", "월세 계약은 아직 안 했어요", "임대차 계약서에 아직 서명 안 했어요"]) { await run("저는 한국인이에요", text, "12월 17일에 이사했어요", "체크리스트를 만들어 주세요."); assert.equal(desk.move?.renting, true, text); }
  const one = await run("저는 한국인이에요", "월세예요", "12월 17일에 이사했어요", "임대차 계약이 없어요", "체크리스트를 만들어 주세요."); assert.equal(one.saved[0], "");
});
