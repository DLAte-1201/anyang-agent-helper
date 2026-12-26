// The twenty-second outside reading. In Chinese and Vietnamese, and in a chat that mixes them with another language, nothing is worked out from a
// sentence that denies, corrects or doubts: words of renting, a lease, a contract, signing and the lunar calendar, each put by a script beside a
// denial, a correction, a past, a condition, a birthday and another matter, before and after the list. Only a button changes a day, a task or the renting.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desk } from "../desk.js";
import { pressed, run } from "./lunar.mjs";
import { empty, goOn, play, setToday } from "./play.mjs";

export const T = {
  zh: { base: ["我是韩国人", "我租房", "12月2号签的租房合同", "12月17号搬家"], plan: "做清单", topics: ["租房", "租约", "合同", "签合同", "签字", "租房合同"], lunar: ["农历", "阴历", "旧历的日子"],
    ways: ["我没{}", "不是{}", "我还没{}呢", "我不{}", "{}不对", "{}错了", "其实是{}", "说错了，是{}", "如果{}的话", "我以前{}", "{}是我朋友的", "因为{}是我生日", "{}取消了", "忘了{}没有", "劳动{}", "{}可能有问题", "那是{}", "{}还没定", "应该是{}吧", "本来{}"] },
  vi: { base: ["Tôi là người Hàn Quốc", "Tôi thuê nhà", "Tôi ký hợp đồng thuê nhà ngày 2 tháng 12", "Tôi chuyển nhà ngày 17 tháng 12"], plan: "Lập danh sách", topics: ["thuê nhà", "hợp đồng", "ký hợp đồng", "ký tên", "hợp đồng thuê nhà"], lunar: ["âm lịch", "ngày âm", "lịch ta"],
    ways: ["tôi không {}", "không phải {}", "tôi vẫn chưa {}", "{} sai rồi", "nhầm rồi, là {}", "thật ra là {}", "nếu {} thì sao nhỉ", "trước đây tôi {}", "{} là của bạn tôi", "vì {} là sinh nhật mẹ", "{} bị hủy rồi", "tôi quên {}", "{} lao động", "có lẽ {}", "đó là {}", "{} chưa chắc"] },
};
const bare = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D"), ASKS = ["home", "moveDay", "signed"];
const state = () => JSON.stringify([desk.move?.date.date, desk.move?.signed, desk.move?.renting, desk.tasks.map((task) => task.id)]);
/** What must hold for one sentence of doubt, told after the list and before it. */
export async function holds(t, say, bad) {
  setToday("2026-12-26"); empty(); const chat = [...t.base, t.plan]; await play(chat); const kept = state(); assert.match(kept, /2026-12-17","2026-12-02",true/);
  for (const more of [[say], [say, t.plan]]) { const one = await goOn([...chat, ...more]); if (state() !== kept) bad.push(`${more.join(" >> ")} changed the list to ${state()}`); if (!ASKS.includes(one.question?.slot)) bad.push(`${more.join(" >> ")} asks ${one.question?.slot}`); if (!desk.current().some((task) => task.doubt)) bad.push(`${more.join(" >> ")} left no mark`); }
  const open = await run(...t.base, say, t.plan); if (open.saved.join("") || open.dialogs.length) bad.push(`${say} saved ${open.saved}`);
  const one = await pressed([...t.base, say, t.plan], { move: "2026-12-17", sign: "2026-12-02" }); if (one.saved.join() !== "2026-12-17,2026-12-02" || !one.renting) bad.push(`${say} after ${one.asked}: ${one.saved} ${one.renting}`);
}
/** Written freely, not put together by the script. */
const FREE = {
  zh:["租金太贵", "房东还没给我合同", "我正在找房子，还没租", "合同是我老婆签的", "我是二房东", "我把房子退了", "签了又撕了", "农历的日子我记不清", "签约那天其实是搬家那天", "听说要签合同", "合同丢了", "合同续签了", "合同到期了", "我转租给别人", "我不再租了", "房子买下来了", "要租房", "那租房呢？", "租房可以吗", "我有租客", "我出租房子", "合同重新签了", "签的是工作合同", "租约是前年的", "打算租房", "合同12月5号才签？", "12月5号签的合同吗", "签约日期不是那天", "我朋友租房", "下个月再签合同", "合同没有签字", "签字的是我爸", "是农历哦", "按老黄历算的", "生日是农历12月17", "12月17号是阴历", "租房的是我姐", "我只是暂住，不是租", "合同上写的是12月5号", "租约作废", "口头约定，没合同", "还没租到房子", "租房合同上的日期写错了", "合同其实12月5号签的", "假如不签合同", "除非签合同", "谁说我租房", "房租还没交", "我没说我租房", "我说的是健身房的合同", "公司合同12月5号签的", "12月5号签的不是租约", "搬家那天没签合同", "先不签合同了"],
  vi:["tiền thuê đắt quá", "chủ nhà chưa đưa hợp đồng cho tôi", "tôi đang tìm nhà để thuê", "hợp đồng do vợ tôi ký", "tôi cho thuê nhà", "tôi muốn thuê nhà", "tôi thuê nhà đúng không", "hợp đồng bị mất", "hợp đồng hết hạn rồi", "tôi gia hạn hợp đồng", "tôi không còn thuê nữa", "tôi mua nhà rồi", "bạn tôi thuê nhà", "tháng sau mới ký hợp đồng", "người ký là bố tôi", "hợp đồng ghi ngày 5 tháng 12", "hợp đồng làm việc ký ngày 5 tháng 12", "tôi chỉ ở nhờ, không thuê", "ký ngày 5/12 không phải hợp đồng thuê nhà", "là lịch âm nhé", "ngày 17 âm", "ngày giỗ là ngày 17 âm lịch", "có người thuê nhà tôi", "ai nói tôi thuê nhà", "sắp thuê nhà", "hợp đồng hủy", "chưa có hợp đồng", "ký rồi mà sai ngày", "hợp đồng điện thoại ngày 5/12", "nếu không ký hợp đồng thì sao", "toi cho thue nha", "toi muon thue nha", "chua ky gi ca", "hop dong mat roi", "ngay am day"],
};
/** Every sentence of doubt of one language, a part of them in each file. Vietnamese with its marks and without them. */
export const denied = (nth, of) => { for (const [lang, t] of Object.entries(T)) test(`${lang}: no sentence of doubt changes a day, a task or the renting without a button, part ${nth} of ${of}`, async () => {
  const says = [...[...t.topics, ...t.lunar].flatMap((topic) => t.ways.map((way) => way.replace("{}", topic))), ...FREE[lang]], all = lang === "vi" ? [...says, ...says.map(bare)] : says, bad = [];
  for (const [i, say] of all.entries()) if (i % of === nth - 1) await holds(t, say, bad); assert.deepEqual(bad.slice(0, 40), []);
}); };
