// Chinese and Vietnamese. A message is taken apart into pieces that are known here. What it says clearly is handed on as the plain English
// sentence that the readers of visitor.js and day-gate.js know, so that every rule for a day holds in these languages too. From a sentence that
// denies, corrects or doubts nothing is worked out: what it speaks of is open, and a button of the page answers it.

import { certainDay } from "./day-gate.js";
import { buttonOf, chineseOf, isTongue } from "./tongue-speak.js";
import { TEXTS } from "./tongue-texts.js";
import { SAY, datesIn, daysNamed, homeOf, isAnswer, languageOf, visitor } from "./visitor.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], DAY = 86_400_000;
/** Stands for every word that is not known. */
const UNKNOWN = "xxqz";
const nth = (day) => `the ${day}${day % 10 === 1 && day !== 11 ? "st" : day % 10 === 2 && day !== 12 ? "nd" : day % 10 === 3 && day !== 13 ? "rd" : "th"}`;
const good = (m, d) => m >= 1 && m <= 12 && d >= 1 && d <= 31;
/** A day with its month: { day }. `y`: 0 when no year is told. */
const full = (y, m, d) => (good(m, d) ? { day: `${MONTHS[m - 1]} ${d}${y ? `, ${y}` : ""}` } : { odd: true });
const iso = (time) => ({ day: new Date(time).toISOString().slice(0, 10) });
/** The day `d` of the month `more` months from now. */
const ofMonth = (today, more, d) => { const now = new Date(today), time = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + more, d); return new Date(time).getUTCDate() === d ? iso(time) : { odd: true }; };

// ---- Chinese. Traditional letters are read as the simplified ones.
const TRAD = "內節繳補臨聖誕陰國錄簽號遷報間請給單幫賃戶買進過這個說講錯對兩後來時麼證養陽剛幾為還沒機換話約訂寫記樓東區萬應該辦處變電裡裏於與並當實點無們嗎舊錢歷曆農臘確認補註冊會學體廢傢丟臺灣將費價腦視燈櫃壞書紙鐵鐘週禮離業務員標護資險師銀網線歸綠舖樣讀誰聽從開關長遠齊門顛寄張總邊兒嗎韓現歸讓謝見問",
  SIMP = "内节缴补临圣诞阴国录签号迁报间请给单帮赁户买进过这个说讲错对两后来时么证养阳刚几为还没机换话约订写记楼东区万应该办处变电里里于与并当实点无们吗旧钱历历农腊确认补注册会学体废家丢台湾将费价脑视灯柜坏书纸铁钟周礼离业务员标护资险师银网线归绿铺样读谁听从开关长远齐门颠寄张总边儿吗韩现归让谢见问";
const simple = (text) => [...text].map((letter) => { const at = TRAD.indexOf(letter); return at < 0 ? letter : SIMP[at]; }).join("");
export const isTraditional = (text) => [...text].some((letter) => { const at = TRAD.indexOf(letter); return at >= 0 && TRAD[at] !== SIMP[at]; });
/**
 * Every word that can mean the lunar calendar, read with the marks as they were typed: "ấm" is warm and no âm. It leads to the question. Only
 * where it is plainly a part of another word ("âm thanh", 农业, "chúng ta") it does not. `FEAST`: days of the lunar year, beside a move only.
 */
const CALENDAR = {
  zh: /阴(?!天|雨|凉|影|暗|沉|间|险|森)|不(?:是|按|用|算)?(?:按|用)?(?:阳|公|新|国|西)历|(?<![阳公新国西经学病简履来日])历(?!史|经|年|届|任|来|时)|农(?!业|民(?!历)|场|村|产|协|药|大|家|田|贸|行|夫|活|地|工)|旧(?:的)?历|黄历|皇历|(?:中国|传统|华人|越南)的?(?:日历|历)|老历|夏历|古历|腊|正月|冬月|初[一二三四五六七八九十]|廿/,
  vi: /(?<!\p{L})(?:(?:âm|am)(?!\p{L})(?! (?:thanh|nhạc|nhac)(?!\p{L}))|[âa]\.? ?l(?!\p{L})|â(?!\p{L})|(?:nông|nong) (?:lịch|lich)|(?:không|khong)(?: (?:phải|phai|tính|tinh|theo|là|la|ngày|ngay))* (?:(?:lịch|lich) )?(?:dương|duong|tây|tay)(?!\p{L})|(?:lịch|lich)(?!\p{L})(?! (?:dương|duong|tây|tay|trình|trinh|hẹn|hen|làm|lam|học|hoc|sử|su|sự|chuyển|chuyen|thu|nhà|nha))(?<!(?:dương|duong|du|lý|ly) (?:lịch|lich))|(?:lịch|lich) (?:việt|viet|cũ|cu|trung|tàu|tau|của|cua|trăng|trang|vạn|van)(?!\p{L})|(?:cổ|co) (?:truyền|truyen)|(?:truyền|truyen) (?:thống|thong)|(?:tháng|thang) (?:chạp|chap|giêng|gieng)|(?:rằm|ram)(?!\p{L}))|(?<!\p{L})(?<!(?:chúng|chung|người|nguoi) )ta(?!\p{L})/u,
};
const FEAST = { zh: /春节|过年|过完年|除夕|大年|元宵|端午|中秋|新年(?!快乐)/, vi: /(?<!\p{L})(?:tết|tet|giao thừa|giao thua|nguyên đán|nguyen dan)(?!\p{L})/u }, SOLAR = { zh: /阳历|公历|新历|国历|西历/, vi: /\b(?:duong lich|lich duong|lich tay)\b/ };
const HAN = "一二三四五六七八九", hanNumber = (word) => { if (/^\d+$/.test(word)) return Number(word); const w = word.replace(/^初/, "").replace(/廿/, "二十").replace(/卅/, "三十"), at = w.indexOf("十"); return at < 0 ? HAN.indexOf(w) + 1 : (at ? HAN.indexOf(w[0]) + 1 : 1) * 10 + (w[at + 1] ? HAN.indexOf(w[at + 1]) + 1 : 0); };
const N = "(\\d{1,2}|[一二三四五六七八九十廿卅]{1,3})", ANYANG_ZH = "(?:韩国)?(?:京畿道)?安[阳养]市?|平村|坪村|凡溪|虎溪洞?|仁德院|冠阳洞?|飞山洞?|石水洞?|博达洞?|万安区|东安区";
const CITY_ZH = { 首尔: "Seoul", 汉城: "Seoul", 水原: "Suwon", 釜山: "Busan", 仁川: "Incheon", 城南: "Seongnam", 果川: "Gwacheon", 军浦: "Gunpo", 義王: "Uiwang", 义王: "Uiwang", 光明市: "Gwangmyeong", 安山: "Ansan", 富川: "Bucheon", 大邱: "Daegu", 大田: "Daejeon", 光州: "Gwangju", 龙仁: "Yongin", 华城: "Hwaseong", 始兴: "Siheung" };
const kind = (type, value = "") => () => ({ type, value }), dayOf = (make) => (m, today) => ({ type: "day", ...make(m, today) });
/** The pieces, tried in this order at each place of the text. Each gives { type, value }. */
const ZH = [
  // Days.
  [/阴历?|农历?|旧历|老历|夏历|腊月?|正月|冬月|初[一二三四五六七八九十]|廿|春节|过年|除夕|大年/, kind("odd")], [SOLAR.zh, kind("fill")],
  [/(20\d\d) ?年 ?(\d{1,2}) ?月 ?(\d{1,2}) ?[号日]?(?:那天|当天)?/, dayOf((m) => full(m[1], +m[2], +m[3]))], [/(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})[号日]?/, dayOf((m) => full(m[1], +m[2], +m[3]))],
  [/(去年|今年|明年) ?N ?月 ?N ?[号日]?/, dayOf((m, today) => full(new Date(today).getUTCFullYear() + { 去年: -1, 今年: 0, 明年: 1 }[m[1]], hanNumber(m[2]), hanNumber(m[3])))],
  [/N ?月 ?N ?(?:或者?|还是|、) ?N ?[号日]/, (m) => ({ type: "odd" })], [/N ?月 ?N ?[号日]? ?(?:或者?|还是|到|至|~|-) ?(?:N ?月 ?)?N ?[号日]/, kind("odd")],
  [/N ?月 ?N ?[号日]?(?:那天|当天)?/, dayOf((m) => full(0, hanNumber(m[1]), hanNumber(m[2])))], [/(?<!\d)(\d{1,2})[/.](\d{1,2})(?![\d/.])[号日]?/, dayOf((m) => full(0, +m[1], +m[2]))],
  [/(上上|上|这|本|下)个?月 ?N ?[号日]/, dayOf((m, today) => ofMonth(today, { 上上: -2, 上: -1, 这: 0, 本: 0, 下: 1 }[m[1]], hanNumber(m[2])))], [/N ?[号日](?:或者?|还是) ?N ?[号日]/, kind("odd")],
  [/大前天/, dayOf((m, today) => iso(today - 3 * DAY))], [/前天/, dayOf((m, today) => iso(today - 2 * DAY))], [/昨天|昨日|昨晚/, dayOf(() => ({ day: "yesterday" }))], [/今天|今日/, dayOf(() => ({ day: "today" }))], [/大后天/, dayOf((m, today) => iso(today + 3 * DAY))], [/后天/, dayOf((m, today) => iso(today + 2 * DAY))], [/明天|明日/, dayOf(() => ({ day: "tomorrow" }))],
  [/圣诞节?(?:那天|当天)?/, dayOf(() => ({ day: "December 25" }))], [/元旦(?:那天|当天)?/, dayOf(() => ({ day: "January 1" }))],
  [/(?:上|这|本|下)个?(?:周|星期|礼拜)[一二三四五六日天末]?|(?:周|星期|礼拜)[一二三四五六日天]|周末|(?:上|这|本|下)个?月(?:初|中|底)?|月[初中底]|年[初底]|N ?月[初中底份]?|前几天|最近|不久前/, kind("doubt")],
  [/(?:早|晚|提前|推迟|延后|往后|往前) ?了?N?[一两二三四五六七八九十\d]* ?(?:天|周|个?星期|个月)|(?:[一两二三四五六七八九十\d]+) ?(?:天|周|个?星期|个?礼拜|个月)(?:前|后|以前|以后|之前|之后)?|第二天|前一天|后一天/, kind("doubt")], [/当天|那天/, kind("that")],
  // The number of a home, before a bare day: "2025号房".
  [/(?:我?住(?:在)?)?(?:房间号?|房号|门牌号?|公寓)?(?:是|:|：)? ?\d{2,5} ?(?:号房间?|号公寓|室|房间?)|(?:房间号?|房号|门牌号?)(?:是|:|：)? ?\d{2,5}|\d{1,4}[栋楼层](?:\d{1,5}[号室]?)?/, kind("unit")],
  // "Before the 20th", "until the 20th" and "after the 20th" are no day.
  [/(?:之|以)?[前后](?!天)|为止|(?:之|以)内|起|[直等]?到/, kind("unknown")],
  [/N ?[号日](?!码)/, (m) => ({ type: "piece", value: nth(hanNumber(m[1])) })],
  // The year alone.
  [/(20\d\d) ?年?/, (m) => ({ type: "year", value: m[1] })], [/去年/, kind("year", "last year")], [/今年/, kind("year", "this year")],
  // The list. A no before it is read below.
  [/(?:请|麻烦)?(?:帮我|给我|替我|为我)?(?:做|列|写|弄|拟|准备|生成|制作|给|要|发|出)?(?:一)?(?:个|份|张|下)?(?:我的)?(?:搬家|入住|迁入)?(?:的)?(?:清单|待办事项|待办|列表|核对表)(?:给我|吧|一下)?/, kind("plan")],
  // Reports and their questions.
  [/(?:住宅)?(?:租赁|租房|租约|合同|月租|全租)(?:合同)?的?(?:申报|申告|备案|登记)/, kind("report", "lease")], [/(?:迁入|转入|搬家|住址|地址|居所|住处|滞留地|入住)(?:变更|更改|变动)?的?(?:申报|申告|登记|备案)|(?:变更|更改|更换|换|改|申报|申告|登记)(?:一下)?(?:新的?)?(?:住址|地址|居所|滞留地|住处)|(?:申报|申告)/, kind("report")],
  [/(?:最后|截止|最晚|最迟)的?(?:期限|日期|日子|日|一天|时间)?|期限|截止|(?:(?:什么|啥)时候|何时|哪(?:一)?天|几月几号|几号)(?:之前|以前|前|为止)?|(?:之后|以后|后)?(?:几天|多久|多少天)(?:内|之内|以内)?|到(?:哪|几|什么)(?:一)?(?:天|号|时候)(?:为止)?|(?:要|该|需要|应该)?(?:做|办|准备|带)(?:些|点)?(?:啥|什么)(?:手续|材料|东西|文件)?|(?:哪些|什么|啥)(?:手续|材料|文件)(?:要办|需要办|要带)?|地址怎么改|怎么改地址|(?:要|该)?报到?(?:哪(?:一)?天|几号|什么时候|啥时候)|(?:最迟|最晚)?(?:啥|什么)时候报|晚了|迟了|过期了?|来得及/, kind("when")],
  // Who somebody is.
  [/(?:外国人)?(?:登录证|登陆证|居留证|身份证|卡)(?:还|都|仍)?(?:没|未)(?:有)?(?:下来|办好|办下来|拿到|到|出来|发|收到)|(?:还没|没|未|尚未)(?:有)?(?:办|拿到|收到|领到?|申请)(?:好)?(?:外国人)?(?:登录证|登陆证|居留证)/, kind("pending")],
  [/(?:还)?(?:没有?|未|尚未)(?:做过?|办过?)?(?:外国人)?(?:登录|登陆|注册)(?!证)|游客|来旅游的?|观光客|短期签证/, kind("visitor")],
  [/(?:持有?|有|拿)?(?:着)?(?:在外同胞)?(?:F-?4)(?:签证)?(?:的)?(?:国内)?(?:居所)?(?:申报)?(?:证|卡)|国内居所申报证|居所证/i, kind("status", "overseas")],
  [/(?:持有?|有|拿)?(?:着|的是)?(?:外国人)?(?:登录证|登陆证|居留证|ARC)(?:卡)?(?:持有)?|(?:已)?(?:登录|登陆|注册|登记)(?:的|了的)?外国人/i, kind("status", "foreigner")], [/外国人/, kind("status", "alien")],
  [/(?:大韩民国|韩国)(?:的)?(?:公民|国民|国籍|籍|人)/, kind("status", "citizen")], [/(?:中国|台湾|香港|越南|美国|日本|朝鲜族|蒙古|俄罗斯|泰国|菲律宾|印尼|印度)(?:人|籍|国籍)?/, kind("fill")],
  // A parcel, a job, a chair: no lease and no move.
  [/签证/, kind("unknown")],
  // Money, and the day of the month on which the rent is paid.
  [/(?:押金|保证金|定金|月租金?|房租|租金)(?:是|为)? ?[\d.,一二三四五六七八九十百千]+ ?(?:万|千|百)?(?:韩元|韩币|元|won)?|(?:房租|租金|月租)(?:是)?每(?:个)?月 ?N ?[号日](?:交|缴|付|给)?/, kind("fill")],
  // How somebody lives.
  [/(?:房子|房屋|家|屋子)?(?:是)?(?:我|我们)?(?:自己|本人)(?:的(?:房子?|房产|屋)|(?:购)?买(?:的|了)(?:房子?|房产|屋)?)|(?:房子|房屋|家)是(?:我|我们)?自己的|自有(?:住)?房|(?:我|我们)?(?:自己)?买(?:了|的)(?:房子?|屋)|我是(?:业主|房主)/, kind("home", "owns")],
  // The signing, with the lease in all its places, before "租房" alone.
  [/(?:签(?:的|了|订|署|好|完)?(?:了|的)?(?:租房|租赁|房屋|租屋|房子)?(?:的)?(?:合同|[合契]约|租约|约)|(?:合同|[合契]约|租约|租房合同|租赁合同|房屋合同)?(?:的)?签(?:约|订|署|字)?|合同|[合契]约|租约|(?:租房|租赁|房屋|租屋)(?:合同|[合契]约))(?:的)?(?:日期|日子|日|时间|那天)?(?:了|的|过)?/, kind("event", "sign")],
  [/(?:我)?(?:是)?(?:在)?(?:租(?:的)?(?:房子?|屋|住|公寓)(?:住|子)?(?:的)?|租客|租户|房客|月租房?|全租房?|租的)/, kind("home", "rents")],
  // The move.
  [/(?:还|都|尚)?(?:没有?|未)(?:搬|入住)(?:家|过来|进去|进来)?(?:呢)?/, kind("notyet")],
  [/(?:搬|入住|迁入|住进)(?:的|了|完|好)?(?:家|进来|进去|进|过来|过去|到|入|去|来)?(?:的)?(?:日期|日子|日(?!期)|时间|那天)?(?:了|的|过)?/, kind("event", "move")],
  // Words that take something back.
  [/(?:把)?(?:这)?(?:两个?)?(?:日期|日子|时间)?(?:给)?(?:说|写|弄|记|搞|填|讲)(?:反|颠倒)(?:了)?|(?:两个?)?(?:日期|日子)(?:是)?(?:反|颠倒|对调|调换|互换)(?:了|的)?|(?:日期|日子)?正好相反|颠倒了|反过来了?|反了/, kind("that")],
  [/(?:我)?(?:刚才)?(?:说|写|记|弄|搞|打|填|看|讲)错了?|错了|(?:日期|日子)?不对|有误|弄混了|搞混了/, kind("doubt")], [/取消|作废|解约|解除|推迟|延期/, kind("that")], [/抱歉|不好意思|对不起|更正(?:一下)?|其实/, kind("sorry")], [/(?:改|挪|换|推迟|提前|延)(?:到|成|为)/, kind("doubt")], [/本来|原来|原本|原定/, kind("doubt")],
  [/(?:那|这|它)(?:个|天)?(?:是|才是)/, kind("that")], [/不是|并非|没有|不要|不用|不需要|别|不|没/, kind("no")], [/而是|才是/, kind("doubt")],
  [/大概|大约|左右|前后|可能|也许|差不多|好像|应该是|估计|或者?|还是|不确定|不知道|没定|未定|未确定/, kind("doubt")],
  [/打算|准备|计划|预计|将要?|会|就要|快要|即将/, kind("ahead")],
  [new RegExp(ANYANG_ZH), kind("fill")], [new RegExp(Object.keys(CITY_ZH).join("|")), (m) => ({ type: "city", value: CITY_ZH[m[0]] })],
  // Words that change nothing.
  [/你好|您好|谢谢你?|多谢|请问|请|麻烦|我们?|本人|自己|我家|是|的|了|在|于|去|要|得|应|需要|需|该|必须|想知道|告诉|知道|一下|吗|呢|吧|啊|啦|哈|嘛|呀|哦|嗯|对(?!调)|然后|和|也|还|就|行|可以|那么?|这个?|日期|日子|时间|房子|家|刚刚?|已经?|有|给|才|都|住|算|做|办|把|怎么|新家|韩国(?![人籍国])/, kind("fill")],
].map(([test, make]) => [new RegExp(test.source.replaceAll("N", N), `${test.flags}uy`), make]);

// ---- Vietnamese, read without its marks: many type it so, and then both ways are one.
const bare = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const VI_NUMBER = { mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10, "muoi mot": 11, "muoi hai": 12 };
const ANYANG_VI = "(?:thanh pho |tp\\.? ?)?anyang|pyeongchon|beomgye|indeogwon|hogye|gwanyang|bisan|seoksu|manan(?:-gu)?|dongan(?:-gu)?", CITY_VI = "seoul|suwon|busan|incheon|seongnam|gwacheon|gunpo|uiwang|gwangmyeong|ansan|bucheon|daegu|daejeon|gwangju|yongin|hwaseong|siheung";
/** "4/12" is the 4th of December: the day comes first. When that day is months away and the other reading, as Americans write, lies close, the page asks. */
const slash = (day, month, y, today) => {
  if (!good(month, day)) return { odd: true };
  const away = (m, d) => Math.min(...(y ? [Number(y)] : [-1, 0, 1].map((more) => new Date(today).getUTCFullYear() + more)).map((year) => Math.abs(Date.UTC(year, m - 1, d) - today) / DAY));
  return day <= 12 && away(month, day) > 60 && away(day, month) <= 60 ? { odd: true } : full(y, month, day);
};
const LEAD = "(?:(?:vao |tu )?(?:ngay |hom )?(?:mung |mong )?)";
const VI = [
  [/am|am lich|lich am|lich ta|tet|thang chap|thang gieng|giao thua|ram thang|ngay ram|al/, kind("odd")], [/duong lich|lich duong|lich tay/, kind("fill")],
  [/LEAD(\d{1,2}) ?(?:hoac|hay|den|toi|-|,) ?(?:ngay )?\d{1,2} thang \d{1,2}/, kind("odd")],
  [/LEAD(\d{1,2}) ?thang ?(\d{1,2})(?: ?(?:,|nam|\/) ?(20\d\d))?(?! ?ngay)/, dayOf((m) => full(m[3] || 0, +m[2], +m[1]))], [/LEAD(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})/, dayOf((m) => full(m[1], +m[2], +m[3]))],
  [/LEAD(\d{1,2})[-/.](\d{1,2})[-/.](20\d\d)/, dayOf((m, today) => slash(+m[1], +m[2], m[3], today))], [/(?:vao |tu )?(?:ngay )?(mung|mong) (\d{1,2})[-/.](\d{1,2})/, dayOf((m) => full(0, +m[3], +m[2]))], [/LEAD(\d{1,2})[-/.](\d{1,2})(?![-/.\d])/, dayOf((m, today) => slash(+m[1], +m[2], 0, today))],
  [/LEAD(\d{1,2}) ?thang (truoc|roi|nay|sau|toi)/, dayOf((m, today) => ofMonth(today, { truoc: -1, roi: -1, nay: 0, sau: 1, toi: 1 }[m[2]], +m[1]))],
  [/mai/, dayOf(() => ({ day: "tomorrow" }))], [/(?:vao )?(?:ngay )?kia(?! la)/, dayOf((m, today) => iso(today + 2 * DAY))], [/hom kia/, dayOf((m, today) => iso(today - 2 * DAY))], [/hom qua|ngay hom qua|toi qua/, dayOf(() => ({ day: "yesterday" }))], [/(?:ngay )?hom nay/, dayOf(() => ({ day: "today" }))], [/ngay mai/, dayOf(() => ({ day: "tomorrow" }))],
  [/(?:ngay )?giang sinh|(?:ngay )?noel/, dayOf(() => ({ day: "December 25" }))],
  [/(?:dau |giua |cuoi )?(?:tuan|thang) (?:truoc|nay|sau|toi|roi|vua roi)|thu (?:hai|ba|tu|nam|sau|bay)(?: tuan (?:truoc|nay|sau))?|chu nhat|cuoi tuan|(?:dau|giua|cuoi) (?:thang|nam)(?: \d{1,2})?|thang \d{1,2}|may ngay truoc|gan day|(?:dot|bua) truoc/, kind("doubt")],
  [/(?:som|tre|muon|cham) hon(?: (?:\d+|mot|hai|ba|bon|nam|sau|bay|muoi) (?:ngay|tuan|thang))?|(?:\d+|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi) (?:ngay|tuan|thang)(?: (?:truoc|sau|nua))?|(?:ngay|hom) (?:sau|truoc) do|hom (?:sau|truoc)/, kind("doubt")], [/hom do|ngay (?:do|ay)/, kind("that")],
  [/(?:(?:toi |minh )?(?:o|song (?:o|tai)) )?(?:phong|can ho|nha|toa(?: nha)?|tang|so nha|so phong)(?: so)?(?: la)? \d{1,5}/, kind("unit")],
  [/(?:vao )?(?:ngay|mung|mong|hom) (?:mung |mong )?(\d{1,2})(?![\d/])/, (m) => ({ type: "piece", value: nth(+m[1]) })],
  [/(?:vao )?nam (20\d\d)|(20\d\d)/, (m) => ({ type: "year", value: m[1] || m[2] })], [/nam (?:ngoai|truoc)/, kind("year", "last year")], [/nam nay/, kind("year", "this year")],
  // A parcel, a job, money, a school, cleaning: no lease and no move.
  [/dang ky/, kind("unknown")],
  [/(?:hay |xin |vui long |lam on )?(?:(?:lap|lam|tao|viet|gui|cho|dua|can|muon|soan) )?(?:(?:toi|minh|em) )?(?:(?:xin|mot|cai|ban|xem) )*(?:danh sach|checklist|bang viec can lam)(?: (?:chuyen nha|viec can lam|cac viec|can lam))?/, kind("plan")],
  [/(?:khai bao|bao cao|trinh bao|dang ky|bao|khai)(?: ve)? (?:hop dong|viec thue)(?: (?:thue|nha|thue nha|cho thue))?/, kind("report", "lease")], [/(?:khai bao|bao cao|trinh bao|dang ky|bao|thong bao|khai)(?: (?:viec|thay doi|doi))*(?: (?:chuyen nha|chuyen den|chuyen vao|chuyen cho o|cho o|dia chi|noi o|noi cu tru|cu tru))(?: moi)?|(?:thay )?doi (?:cho o|dia chi|noi o)|khai bao|trinh bao/, kind("report")],
  [/(?:han|thoi han|ky han)(?: (?:chot|cuoi cung|cuoi))?|(?:la |vao |den |truoc |tu )?(?:khi nao|bao gio|luc nao|ngay nao|ngay may|hom nao)|ngay cuoi(?: cung)?|(?:trong )?(?:bao lau|may ngay|bao nhieu ngay)|tre han|qua han|bi tre|bi muon|co (?:tre|muon)|(?:con )?kip(?: khong)?/, kind("when")],
  [/(?:the )?(?:arc|(?:dang ky )?(?:nguoi nuoc ngoai|ngoai kieu|ngoai quoc))(?: cua (?:toi|minh))? (?:van )?chua (?:co|xong|nhan|ra|lam|duoc)|(?:van )?chua (?:co|nhan|lay|lam|duoc)(?: duoc)?(?: the)? (?:arc|the|nguoi nuoc ngoai|ngoai kieu)/, kind("pending")],
  [/(?:van )?chua (?:tung )?dang ky(?: (?:nguoi nuoc ngoai|cu tru))?|khong (?:co )?dang ky|khach du lich|du khach|di du lich/, kind("visitor")],
  [/(?:co |cam |giu )?(?:the |visa |the visa |the cu tru |the cu tru visa )(?:cu tru )?f-?4(?: cu tru)?/, (m) => (/visa/.test(m[0]) && !/the/.test(m[0]) ? { type: "odd" } : { type: "status", value: "overseas" })],
  [/(?:co |cam |giu )?the khai bao (?:noi )?cu tru trong nuoc(?:,? ?\(?(?:visa )?f-?4\)?)?/, kind("status", "overseas")],
  [/(?:co |cam |giu )?(?:the |bi )(?:dang ky |cu tru |cu tru cua |chung minh )*(?:nguoi nuoc ngoai|ngoai kieu|ngoai quoc|arc)|(?:nguoi nuoc ngoai|ngoai kieu)(?: (?:da|co))+ dang ky(?: cu tru)?|(?:co )?arc/, kind("status", "foreigner")], [/(?:nguoi )?(?:nuoc ngoai|ngoai quoc)|ngoai kieu/, kind("status", "alien")],
  [/(?:nguoi|cong dan|quoc tich|quoc dan|dan)(?: nuoc)? han(?: quoc)?(?! lan)/, kind("status", "citizen")], [/(?:nguoi|cong dan|quoc tich) (?:viet(?: nam)?|trung(?: quoc)?|my|nhat(?: ban)?|thai(?: lan)?|philippines|nga|mong co|dai loan)/, kind("fill")],
  [/(?:tien )?(?:dat )?(?:coc|thue|thue nha|nha) [\d.,]+ ?(?:trieu|nghin|ngan|k)?(?: ?won)?(?: ?\/ ?thang| (?:mot|moi|hang) thang)?|tien (?:thue|nha)(?: nha)? (?:dong|tra|nop) (?:vao )?ngay \d{1,2} (?:hang|moi) thang/, kind("fill")],
  [/(?:nha |can ho )(?:cua |rieng cua )?(?:chinh )?(?:toi |minh )?(?:da |tu )?(?:mua|so huu)|nha rieng(?: cua (?:toi|minh))?|(?:toi|minh|em) la chu nha|(?:toi |minh )?(?:da|moi|tu) mua nha/, kind("home", "owns")],
  [/(?:ngay |hom |lan )?(?:da |se |vua |moi )?ky(?: (?:ket|ten))?(?: (?:hop dong|hd))?(?: (?:thue|cho thue|nha|phong|can ho))*|(?:ngay )?(?:hop dong|hd)(?: (?:thue|cho thue|nha|phong|can ho))*/, (m) => ({ type: "event", value: "sign", ahead: /\bse\b/.test(m[0]), past: /\b(?:da|vua|moi)\b/.test(m[0]) })],
  [/(?:dang )?(?:o |di |nha |song )?thue(?: (?:nha|phong|can ho|tro))?(?: de o)?|nguoi thue(?: nha)?|o tro/, kind("home", "rents")],
  [/(?:van )?chua (?:chuyen|don|doi nha)(?: (?:nha|den|vao|di))?/, kind("notyet")],
  [/(?:ngay |hom |lan )?(?:da |se |vua |moi |sap )?(?:(?:chuyen|don)(?: (?:nha|den|vao|vo|toi|ve|qua|sang))+(?: moi)?(?: o)?|doi nha|vao o|chuyen(?! doi| khoan)|don(?! gian| gia| vi))(?: nha)?/, (m) => ({ type: "event", value: "move", ahead: /\b(?:se|sap)\b/.test(m[0]), past: /\b(?:da|vua|moi)\b/.test(m[0]) })],
  [/(?:da )?(?:noi|viet|ghi|nhap)? ?(?:bi )?(?:nguoc|dao nguoc|lon|lon lon|dao|nham lan)(?: (?:lai|hai|2|cac))?(?: ngay)?(?: (?:voi nhau|nhau|roi|cho nhau))*|(?:hai|2) ngay (?:bi )?(?:nguoc|dao|lon)(?: (?:nhau|roi|lai|nguoc))*|nguoc lai/, kind("that")],
  [/(?:da )?(?:noi |viet |ghi |nho |nhap )?(?:nham|sai)(?: roi)?|khong dung(?: roi)?|khong chinh xac/, kind("doubt")], [/huy(?: bo)?|hoan(?: lai)?/, kind("that")], [/xin loi|thanh that xin loi/, kind("sorry")], [/(?:doi|doi lai|doi sang|chuyen|hoan|lui)(?: lai)?(?: sang| qua| thanh)|doi (?:sang|qua|den|lai)/, kind("doubt")], [/ban dau|luc dau/, kind("doubt")],
  [/(?:do|day|no|kia)(?: moi)? la(?: ngay(?= (?:ky|chuyen|don|hop)))?/, kind("that")], [/khong phai(?: la)?|khong can|khong|dung(?= (?:lap|lam|tao|them|cho|viet))|chang|chua/, kind("no")], [/ma la|chu khong phai/, kind("doubt")],
  [/khoang(?: chung)?|tam|chung|co le|chac la|hinh nhu|hoac|hay la|khong (?:chac|biet|nho)(?: ro)?|chua (?:biet|chac|quyet)(?: dinh)?(?: ngay(?: nao)?)?|gan(?= ngay)/, kind("doubt")],
  [/du dinh|du kien|dinh|sap(?: toi)?|se|chuan bi/, kind("ahead")],
  [new RegExp(ANYANG_VI), kind("fill")], [new RegExp(CITY_VI), (m) => ({ type: "city", value: m[0][0].toUpperCase() + m[0].slice(1) })],
  // "My friend", "my sister": somebody else. "Until", "before", "after": no day.
  [/(?:ban|anh|chi|em|chong|vo|chu nha)(?: (?:cua )?(?:toi|minh))/, kind("unknown")],
  [/xin chao|chao(?: (?:ban|anh|chi|em|admin|moi nguoi))?|alo|cam on(?: (?:ban|nhieu|anh|chi))*|toi|minh|em|e|to|gio|chung toi|chung ta|chung minh|la|va|thi|o|tai|vao|ngay|hom|nhe|nha(?= *$)|a|ah|oi|vay|day|do|voi|cho|giup|giup do|voi|phai|can|nen|muon|hoi|biet|co|da|roi|moi|vua|duoc|xin|khong a|dung khong|nhi|moi(?= )|viec|khai|cua|han quoc|nay|sinh song|song|hien|dang|deu/, kind("fill")],
].map(([test, make]) => [new RegExp(`(?<![a-z0-9])(?:${test.source.replaceAll("LEAD", LEAD)})(?![a-z0-9])`, "uy"), make]);

const KANA = /[\u3040-\u30ff]/u;
/** Small words that make a sentence Chinese. The weak ones stand in names and dishes too (李在明, 狗不理包子) and count beside a word of our matters. */
const ZH_SMALL = /[我你您们是的了吗呢吧还这哪什怎么]/gu, ZH_WEAK = /[在有和要会能可给不没未也都已就把做很几请帮从把]/u, ZH_MATTER = /[搬签租住错]|合同|合约|清单|申报|日期|登录|\d ?月 ?\d/u;
/** Small words of Vietnamese with their marks, and without them those that are neither a name nor Spanish or English. */
const VI_SMALL = /^(?:tôi|mình|là|của|đã|không|ở|muốn|có|và|vào|ngày|tháng|chưa|được|bị|nhà|này|đó|rồi|hôm|sẽ|vừa|mới|với|tại|nhưng|cũng|vẫn|thuê|ký|chuyển|hợp|phải|cần|người|nếu|thì|để|khai|đang)$/, VI_BARE = /^(?:toi|cua|khong|muon|nha|ngay|chuyen|thue|chua|nguoi|nuoc|hop|roi|duoc|phai|khai|vao|cho|danh|sach|xin|loi|lich|duong|quoc|tich|dan)$/, VI_MORE = /^(?:minh|la|da|o|co|thang|dong|ky|hom|nay|qua|kia|nam|bao|lap|am|that|ra|the|giu|cam|phong|sai|nham|don|den|ngoai|cong|em|ban|mung|tet|ta|\d+)$/;
/**
 * The first message of a chat is weighed. These words, typed without marks, are Vietnamese; the ones of VI_WEAK can be a name or a word of English
 * or Spanish too and weigh only beside one of them, or three together. EITHER: Vietnamese as well as English (cần, đó, thẻ, ơn, số), so they weigh for neither.
 */
const VI_FIRST = /^(?:xin|chao|hoi|toi|moi|nguoi|mn|mng|oi|voi|giup|kiem|nha|phong|thue|ky|dk|doi|dau|nao|sao|gi|nhieu|cach|ngay|chuyen|khai|nhan|khoa|vut|rac|ghe|muon|biet|khong|ko|dc|duoc|roi|vua|ntn|tau|viet|cua|giay|xe|buyt|truoc|theo|gio|mua|tien|dien|nuoc|phai|hom|tieng)$/;
const VI_WEAK = /^(?:ad|cho|ban|bn|minh|em|anh|chi|den|qua|sang|tim|tro|dang|tam|tru|dia|khi|bao|lam|lan|hang|chia|bo|chua|ai|han|quoc|hop|dong|o|co|ve|di|la|va|da|a|ga|gan|day|nay|ten|vay|thi|re|bi|mat|lap|don|cu|mang|hen|luc|cuoi|gia|may)$/, EITHER = /^(?:the|can|do|on|so|no|in|to|me|an|y|con|he|se|de|mi)$/;
/** A syllable as Vietnamese builds them, without marks. "llamo", "is" and "name" are none. */
const VI_SYLLABLE = /^(?:ngh?|nh|gh?|gi|kh|ph|qu|th|tr|ch|[bcdhklmnprstvx])?[aeiouy]{1,3}(?:ng|nh|ch|[cmnpt])?$/, NEUTRAL = /^(?:arc|f|visa|anyang|seoul|suwon|gunpo|app|email|internet|online|wifi|sofa|metro|web|link|bus|ok|won|\d+)$/;
/** Words that only stand in English or Spanish. "The ARC" is no thẻ ARC beside one of them. */
const WEST = /^(?:i|needs?|wants?|got|found|bought|left|new|you|your|know|send|call|help|too|hi|hello|hey|not|if|or|there|any|some|get|go|voy|que|para|hola|gracias|alquilo|quiero|necesito|puedo|my|me|mi|we|he|she|it|a|an|in|on|at|to|have|had|has|move|moves|moved|moving|rent|rents|rented|renting|lease|sign|signed|signing|is|are|was|were|and|with|where|when|what|how|which|who|does|did|will|would|january|february|march|april|may|june|july|august|september|october|november|december|cards?|foreigner|foreign|resident|korean|citizen|make|please|report|apartment|house|need|should|from|for|the|this|that|of|eat|ate|bring|lost|show|live|thanks|yes|room|unit|yesterday|today|tomorrow|sorry|wrong|dates?|soy|es|en|de|y|tengo|mudo|mude|firme|contrato|diciembre|enero|mudanza|cuando|donde|alquiler|vivo|tarjeta|hoy|ayer|el|los|las|una?|con|por|se|llamo|como|comi)$/;
/** Of these, the ones that are Vietnamese as well: ạ, ý, để, con, mẹ, mì, tớ. In a chat that is Vietnamese already they are read so. */
const BOTH = /^(?:an?|y|de|con|me|mi|to|he|se|may)$/;
/** What the words of a first message weigh: "vi", "even", or "" when it is not Vietnamese. Names do not weigh, and a function word of English or Spanish outweighs. */
function weighed(words) {
  const count = (test) => new Set(words.filter(test)).size, strong = count((word) => VI_FIRST.test(word)), own = strong + count((word) => VI_WEAK.test(word)), other = words.filter((word) => !VI_FIRST.test(word) && !VI_WEAK.test(word) && !EITHER.test(word)), grammar = other.filter((word) => WEST.test(word)).length, strange = other.filter((word) => !VI_SYLLABLE.test(word)).length;
  // Three of the weak ones do it as well, but not names and not those that Spanish is full of.
  if (!strong && count((word) => VI_WEAK.test(word) && !/^(?:a|la|va|o|co|di|ve|minh|lan|han|anh|bao|tim)$/.test(word)) < 3) return "";
  if (own < (words.some((word) => EITHER.test(word)) && strong < 2 ? 3 : 2)) return "";
  if (!grammar && own > strange) return "vi"; const all = other.filter((word) => WEST.test(word) || !VI_SYLLABLE.test(word)).length; return Math.abs(own - all) < 2 ? "even" : "";
}
/** The words of a text that weigh, without marks. A word with a capital inside the sentence is a name. */
const namesIn = (text) => new Set(text === text.toUpperCase() ? [] : (text.normalize("NFC").match(/(?<=[\p{L}\d,'’]\s+)\p{Lu}\p{L}*/gu) || []).map((word) => word.toLowerCase()));
/** Shared with English or Spanish: beside a word with a capital that begins a sentence they do not show that it is Vietnamese. */
const SHARED = /^(?:an?|to|me|do|can|so|on|la|va|ve|di)$/;
function weighs(text) {
  const names = namesIn(text), all = text === text.toUpperCase(), found = [...text.normalize("NFC").matchAll(/[\p{L}\d]+/gu)].map(({ 0: word }) => ({ word: word.toLowerCase(), plain: bare(word), big: !all && /^\p{Lu}/u.test(word) }));
  // "Theo needs a visa": a capital at the start is a name too, unless the next word is Vietnamese. And "a" is a Vietnamese word only at the end.
  return found.filter(({ word, plain, big }, i) => { const next = found[i + 1]; return !names.has(word) && !NEUTRAL.test(plain) && !(plain === "a" && next) && !(big && next && (VI_FIRST.test(plain) || VI_WEAK.test(plain)) && !(!next.big && !SHARED.test(next.plain) && (VI_FIRST.test(next.plain) || VI_WEAK.test(next.plain)))); }).map(({ plain }) => plain);
}
/** Whether a first message is about as much Vietnamese as it is English or Spanish. Then the page's language answers and the other is offered. */
export const isEven = (text) => !/[가-힣]|\p{Script=Han}/u.test(text) && !KANA.test(text) && !tongueOf(text) && weighed(weighs(text)) === "even";
/**
 * "zh", "vi" or "" for the languages that are read elsewhere, decided by the sentence and not by a letter: a name, a dish or an address in an
 * English, Korean or Spanish chat changes nothing. `west`: the chat runs in one of those three and has not been in one of these two.
 */
export function tongueOf(text, west = false) {
  if (/[가-힣]/.test(text) || KANA.test(text)) return "";
  const han = (text.match(/\p{Script=Han}/gu) || []).length, words = text.normalize("NFC").toLowerCase().match(/[\p{L}\d]+/gu) || [];
  if (han) {
    const plain = simple(text), latin = words.flatMap((word) => word.match(/[a-zÀ-ỹ]{2,}|\bi\b/gu) || []).filter((word) => !NEUTRAL.test(bare(word))).length, small = (plain.match(ZH_SMALL) || []).length + (ZH_WEAK.test(plain) && ZH_MATTER.test(plain) ? 1 : 0) + (/\d ?月.*[搬签租]/u.test(plain) ? 1 : 0);
    return latin ? (small && han >= 4 * latin ? "zh" : "") : !west || small && han > 1 && !/^(?:你好|您好|谢谢你?)[!！。.]*$/u.test(plain.trim()) ? "zh" : "";
  }
  const names = namesIn(text);
  const own = words.filter((word) => !NEUTRAL.test(word)), marked = /[ăđĩũơưẠ-ỹ]/iu.test(text.normalize("NFC")) || own.some((word) => VI_SMALL.test(word) && bare(word) !== word), plain = own.map(bare);
  const strange = own.filter((word, i) => (!VI_SYLLABLE.test(plain[i]) || (word === plain[i] && WEST.test(word) && !(VI_MORE.test(word) && !/^(?:the|that)$/.test(word)))) && !VI_SMALL.test(word)).length;
  if (marked) { const small = new Set(own.filter((word) => VI_SMALL.test(word) && !names.has(word))).size + new Set(own.filter((word, i) => word === plain[i] && VI_BARE.test(word))).size; const firstWords = !west && weighed(weighs(text)) === "vi"; return firstWords || small && own.length > 1 && !(west && names.size === own.length - 1) && (small > strange || own.filter((word, i) => word !== plain[i]).length > 2 * strange) || !west && !strange && own.length > 0 && !own.every((word, i) => (i ? names.has(word) : /^\p{Lu}/u.test(text.trim())) ) ? "vi" : ""; }
  if (!west) { const first = weighed(weighs(text)); if (first) return first === "vi" ? "vi" : ""; }
  // Without marks: two of its words at least, one of them no name, and more of them than of the others.
  const sure = new Set(plain.filter((word, i) => VI_BARE.test(word) && !names.has(own[i]))).size, more = new Set(plain.filter((word, i) => VI_MORE.test(word) && !/^\d/.test(word) && !names.has(own[i]))).size, foreign = strange + (/\bi am\b/i.test(text) ? 1 : 0) - (/\b(?:co|cam|giu|lam|mat) the\b|\bthat ra\b/.test(plain.join(" ")) ? 1 : 0);
  return sure && sure + more > 1 && sure + more > foreign || !strange && (sure && (own.length > 3 || /\d/.test(text)) || !west && more > 2 && own.length > 3) || /\b(?:co|cam|giu) the (?:arc|f|nguoi)\b/.test(words.map(bare).join(" ")) && !foreign || !strange && /\b(?:am lich|lich am|duong lich|that ra)\b/.test(plain.join(" ")) ? "vi" : "";
}

/** The pieces of one clause. What no pattern knows comes as "unknown". */
function piecesOf(text, list, today) {
  const found = []; let at = 0;
  while (at < text.length) {
    if (/[\s"'“”‘’「」()（）:：、·~!！]/.test(text[at])) { at++; continue; }
    let hit = null; for (const [test, make] of list) { test.lastIndex = at; const match = test.exec(text); if (match && match[0].length && (!hit || match[0].length > hit.match[0].length)) hit = { match, make }; }
    if (hit) { const one = hit.make(hit.match, today); found.push(one.odd ? { type: "odd" } : { ...one, said: hit.match[0] }); at += hit.match[0].length; continue; }
    const word = list === VI ? /^[^\s,.;!?]+/.exec(text.slice(at))?.[0] || text[at] : text[at]; found.push({ type: "unknown" }); at += word.length;
  }
  return found;
}

const STATUS = { citizen: "I am a Korean citizen.", foreigner: "I am a registered foreign resident.", overseas: "I have an F-4 card.", alien: "I am a foreigner." }, NOT = { citizen: "I am not Korean.", foreigner: "I am not a registered foreign resident.", overseas: "I do not have an F-4 card.", alien: "I am not a foreigner." };
/** A day without a year that was in the last four months: a signing on it is told as done. */
const lately = (when, today) => { const [, month, day] = /^([A-Z][a-z]+) (\d+)$/.exec(when) || []; if (!month) return false; const year = new Date(today).getUTCFullYear(); return [year, year - 1].some((one) => { const ago = (today - Date.UTC(one, MONTHS.indexOf(month), Number(day))) / DAY; return ago >= 0 && ago <= 120; }); };
const plainOf = (text, tongue) => (tongue === "zh" ? simple(text.normalize("NFKC")) : bare(text)), typedOf = (text, tongue) => (tongue === "zh" ? simple(text.normalize("NFKC")) : text.normalize("NFC").toLowerCase());
/** Words of renting and of a lease, wherever they stand. A contract of any kind counts, and so does every signing but a visa. */
const RENTING = { zh: /租(?!(?:房|赁|屋)?(?:的)?(?:合同|合约|契约|约|申报))|房东|房客|退房|买.{0,3}房|房.{0,3}[买卖退]/, vi: /\bthue\b|\b(?:mua|ban|tra)\b.*\bnha\b|\bnha\b.*\b(?:mua|ban)\b/ }, SIGNING = { zh: /合同|合约|契约|租约|签(?!证)|租赁/, vi: /\b(?:hop dong|hd|ky)\b/ }, LEASE_VI = /\b(?:hop dong|hd)\b.*?\bthue(?: nha| phong)?\b/g;
const ASKS = { zh: /怎么|什么|啥|哪|吗|多少|几|谁|能不能|可不可以|是否|如何/, vi: /\b(?:sao|nao|gi|bao nhieu|bao gio|dau|the nao|may|ai|duoc khong|khong)$|\b(?:lam sao|the nao|bao nhieu|o dau|cai gi)\b/ };
const DAYS = ["day", "piece", "odd"], WHO = ["status", "home", "pending", "visitor", "unit", "city"];

/** What a clause without any doubt says: [{ role, text }]. The role is the fact that the sentence settles, or "". */
function clearly(pieces, { today, named, planned, signs, moves, dated }) {
  const out = [], has = (type) => pieces.some((one) => one.type === type), all = (type) => pieces.filter((one) => one.type === type), add = (text, role = "", wish = false) => text && out.push({ role, text, wish });
  for (const [i, one] of pieces.entries()) {
    const no = pieces.slice(0, i).findLast((other) => other.type !== "fill")?.type === "no";
    if (one.type === "status") add(!no ? STATUS[one.value] : named ? "" : NOT[one.value]);
    if (one.type === "home") add(one.value === "rents" ? "I rent." : "I do not rent.", "home");
    if (one.type === "pending") add("My ARC has not come yet."); if (one.type === "visitor") add("I am not registered in Korea."); if (one.type === "unit") add("My unit is 101."); if (one.type === "city") add(`The home is in ${one.value}.`);
    if (one.type === "plan") add(!no ? "Make my checklist." : planned ? "Do not make a checklist." : "", "", !no);
  }
  const days = all("day"), events = all("event"), kinds = [...new Set(events.map((one) => one.value))], ask = has("report") || has("when");
  const tense = (event) => { const own = events.filter((one) => one.value === event); return has("ahead") || own.some((one) => one.ahead) ? "ahead" : own.some((one) => one.past || /[了的]$/.test(one.said)) || pieces.some((one) => /^(?:da|roi|moi|vua|刚刚?|已经?|了|的)$/.test(one.said || "")) ? "past" : ""; };
  const say = (event, { day }) => { const how = tense(event); add(event === "sign" ? (how === "ahead" ? `I sign the lease on ${day}.` : how === "past" || lately(day, today) ? `I signed the lease on ${day}.` : `Lease date: ${day}.`) : how === "ahead" ? `I move on ${day}.` : how === "past" ? `I moved on ${day}.` : `Moving date: ${day}.`, event); };
  // Two days with their two events, one beside the other: each pair is a sentence of its own.
  if (days.length === 2) { const order = pieces.filter((one) => ["day", "event"].includes(one.type)); for (const pair of [order.slice(0, 2), order.slice(2)]) say(pair.find((one) => one.type === "event").value, pair.find((one) => one.type === "day")); }
  else if (days.length && kinds.length) say(kinds[0], days[0]);
  else if (days.length) add(`${days[0].day[0].toUpperCase()}${days[0].day.slice(1)}.`, "day");
  else if (has("year")) { const [{ value }] = all("year"); add(kinds.length ? `I signed the lease ${/^\d/.test(value) ? "in " : ""}${value}.` : `${value}.`, "sign"); }
  else if (events.length && !ask && !out.length) add(kinds.map((one) => (one === "sign" ? "I signed the lease." : "I moved.")).join(" "));
  if (ask) {
    const reports = all("report"), lease = reports.some((one) => one.value === "lease") || (!reports.some((one) => /迁入|转入|搬|住址|地址|居所|滞留|chuyen|dia chi|cho o|noi o/.test(one.said)) && signs && !moves);
    // "The move and the lease report, until when": two reports.
    const both = lease && (kinds.includes("move") || reports.some((one) => one.value !== "lease"));
    if (reports.length || dated || events.length) add(both ? "When must I report my move and the lease?" : lease || (!reports.length && kinds.join() === "sign") ? "When must I report the lease?" : "When must I report my move?", "", true);
  }
  return out;
}

/** Words that turn a statement into a question, a wish or somebody else's matter: "to rent", "may I", "right?", "I have a tenant", "I let a home". */
const OPEN_FILL = /^(?:吗|呢|可以|行|应|该|必须|nen|phai|khong a|dung khong|nhi|xin)$/, OPEN_HOME = /^(?:要|需要|需|有|给|去|muon|can|co|cho|giup)$/;
/** "The day I signed" with no day beside it: it says of a day told before what it was the day of. */
const namesDay = (one) => one.type === "event" && /日|时间|那天|\bngay\b|\bhom\b/.test(one.said);
/** Whether every piece is known and they fit together, so that the clause may count. `asked`: it ends with a question mark. */
function isClear(pieces, asked) {
  const of = (type) => pieces.filter((one) => one.type === type), days = of("day"), events = of("event"), kinds = new Set(events.map((one) => one.value));
  if (pieces.some((one) => ["unknown", "doubt", "that", "sorry", "piece", "odd"].includes(one.type))) return false;
  const asks = of("report").length || of("when").length;
  if (!asks && (days.length || events.length || of("home").length) && (asked || pieces.some((one) => OPEN_FILL.test(one.said)))) return false;
  if (of("home").length && (of("ahead").length || !asks && pieces.some((one) => OPEN_HOME.test(one.said)))) return false;
  if (!asks && !days.length && events.some(namesDay)) return false;
  // "The contract" alone, or one to be signed on a day that nobody names, says nothing of a lease that was signed.
  if (kinds.has("sign") && !asks && !days.length && !of("year").length && !events.some((one) => one.value === "sign" && (one.past || /[了过]$/.test(one.said)))) return false;
  if (pieces.some((one, i) => one.type === "no" && !(asks && !days.length && pieces.slice(i + 1).every((other) => other.type === "fill")) && !["status", "plan", "report", "when"].includes(pieces.slice(i + 1).find((other) => other.type !== "fill")?.type))) return false;
  if (of("notyet").length && days.length || of("year").length && (days.length || kinds.has("move"))) return false;
  // "The contract December 4": its first day or its last, as well as the signing.
  if (days.length && kinds.has("sign") && !events.some((one) => one.value === "sign" && /签|日|时间|那天|\bky\b|\bngay\b|\bhom\b/.test(one.said))) return false;
  if (days.length < 2) return !days.length || kinds.size < 2;
  const order = pieces.filter((one) => ["day", "event"].includes(one.type)); return days.length === 2 && kinds.size === 2 && order.length === 4 && order[0].type === order[2].type && order[1].type === order[3].type && order[0].type !== order[1].type;
}

/** Whether renting, a lease or a move is spoken of anywhere in these clauses. */
const topicsIn = (clauses, tongue) => clauses.some(({ own, pieces }) => pieces.some((one) => one.type === "event") || RENTING[tongue].test(own) || SIGNING[tongue].test(own));
/** One message: { parts, doubts, raw }. `doubts`: the facts that it speaks of without a clear statement, "days" for those told before, "last" for what was told last. */
function readTongue(text, tongue, today, { talked, planned }) {
  const list = tongue === "zh" ? ZH : VI, ends = tongue === "zh" ? /(?<=\?)(?!\?)|[，,。;；\n！!]+/ : /(?<=\?)(?!\?)|(?<!\d)[,;\n]+|,(?!\d)|[.!]+(?=\s|$)|[;\n!]+/, joins = tongue === "zh" ? /\n/ : / (?:va|nhung|roi thi) /, typed = typedOf(text, tongue);
  // A question mark belongs to the clause before it, whatever follows. "Right?" alone asks about the clause before that.
  const clauses = plainOf(text, tongue).split(ends).flatMap((whole) => { const asked = whole.includes("?"); return whole.replaceAll("?", " ").split(joins).map((one) => ({ own: (one || "").trim(), asked })); }).filter(({ own }) => own).map(({ own, asked }) => ({ own, asked, pieces: piecesOf(own, list, today) })), flat = clauses.flatMap((one) => one.pieces), any = (type, value) => flat.some((one) => one.type === type && (!value || one.value === value));
  for (const [i, one] of clauses.entries()) if (i && (one.asked || /吗|khong$|\bha$/.test(one.own)) && one.pieces.every(({ type }) => ["fill", "no"].includes(type))) clauses[i - 1].asked = true;
  const calendar = CALENDAR[tongue].test(typed) || (FEAST[tongue].test(typed) && !/快乐|恭喜|chuc|chúc|vui/.test(typed)), asking = /[?？]/.test(text), other = ({ own, pieces }) => pieces.some((one) => one.type === "unknown") && !pieces.some((one) => ["doubt", "that", "no", "sorry", ...DAYS, ...WHO, "plan", "report"].includes(one.type)) && (asking || ASKS[tongue].test(own));
  const lunar = calendar && (talked || any("event") || flat.some((one) => DAYS.includes(one.type)));
  // A question about another thing, and a paper that nobody calls a lease before anything else was told: no word of ours.
  const topical = topicsIn(clauses, tongue), aside = (one) => one.type === "unknown" && !topical || /^(?:今天|今日|(?:ngay )?hom nay)$/.test(one.said) && !topical;
  if (!lunar && (clauses.some(other) || any("unknown") && !topical) && clauses.every((one) => other(one) || one.pieces.every((piece) => ["fill", "event"].includes(piece.type) || aside(piece)))) return { raw: true };
  if (!talked && !lunar && !any("event", "move") && !flat.some((one) => [...WHO, "plan", "report"].includes(one.type)) && (any("unknown") && !/租|\bthue\b/.test(plainOf(text, tongue)) || any("event") && !/合同|合约|租约|签约|\b(?:hop dong|hd)\b/.test(plainOf(text, tongue)))) return { raw: true };
  const parts = [], doubts = new Set(), topics = new Set(flat.filter((one) => one.type === "event").map((one) => one.value));
  const context = { today, planned, signs: topics.has("sign"), moves: topics.has("move"), dated: talked || any("day") || any("event"), named: clauses.some(({ pieces }) => pieces.some((one, i) => one.type === "status" && pieces.slice(0, i).findLast((other) => other.type !== "fill")?.type !== "no")) };
  for (const one of clauses) {
    const { own, pieces } = one, has = (...types) => pieces.some((piece) => types.includes(piece.type)), kept = (...types) => clearly(pieces.filter((piece) => ["fill", ...types].includes(piece.type)), context);
    if (pieces.every((piece) => piece.type === "fill")) continue;
    if (one.asked && has("status") && pieces.every((piece) => ["fill", "status", "no"].includes(piece.type))) continue;
    if (isClear(pieces, one.asked)) { if (has("notyet")) doubts.add("moved"); parts.push(...clearly(pieces, context)); continue; }
    if (other(one)) { parts.push({ role: "", text: `${UNKNOWN}.` }); continue; }
    const told = new Set(pieces.filter((piece) => piece.type === "event").map((piece) => piece.value));
    if (SIGNING[tongue].test(own)) told.add("sign"); if (has("home") && !told.has("sign") || RENTING[tongue].test(tongue === "vi" ? own.replace(LEASE_VI, " ") : own)) told.add("home");
    // "I am Korean and work at a bank": who somebody is stands, and the rest is a word that nobody knows.
    parts.push(...kept(...(has("unknown") && !has("plan") ? [] : ["status", "no"]), "plan", "report", "when", "pending", "visitor"));
    if (!told.size && !has("no", "doubt", "that", "sorry", ...DAYS)) { if (!has("plan", "report")) parts.push({ role: "", text: `${UNKNOWN}.` }); continue; }
    if (has("no") && !told.size && !has("doubt", "that", "unknown", ...DAYS) && !talked) parts.push({ role: "", text: "No." });
    for (const role of told) doubts.add(role); if (has("that") || !has("day") && pieces.some(namesDay)) doubts.add("days"); for (const { type, day, value } of pieces) if (day || type === "piece") doubts.add(day || value); if (!told.size) doubts.add(has("sorry") && !has("doubt", "no", "unknown") ? "before" : has(...DAYS) ? "days" : "last");
  }
  return { parts, doubts, topics, lunar };
}

// ---- English, Korean and Spanish beside Chinese or Vietnamese. A sentence counts when it is one of these, or when the gate of day-gate.js lets its day through.
const DATE_EN = "(?:(?:january|february|march|april|may|june|july|august|september|october|november|december) \\d{1,2}(?:st|nd|rd|th)?(?:,? \\d{4})?|yesterday|today|tomorrow|\\d{1,2}/\\d{1,2}|\\d{4}-\\d\\d-\\d\\d)", CLEAR_WEST = [
  ["", /^(?:hi|hello|thanks?(?: you)?|ok(?:ay)?|yes|please|안녕하세요|감사합니다|고마워요|네|hola|gracias|sí|vale)$/i],
  ["", /^(?:i am|i'm) (?:a |an )?(?:korean(?: citizen)?|registered foreign(?:er| resident)|foreigner)$|^i have (?:an? |the |my )?(?:arc|f-?4)(?: card)?$|^(?:저는 )?(?:한국인|한국 사람|대한민국 국민|등록 ?외국인|외국인)(?:이에요|입니다|이고)$|^soy (?:ciudadan[oa] )?corean[oa]$|^soy (?:residente )?extranjer[oa](?: registrad[oa])?$/i],
  ["home", /^i rent(?: (?:a|the|my) (?:home|house|flat|apartment|place))?$|^i'?m renting$|^i am renting$|^i am a tenant$|^(?:저는 )?(?:월세|전세)(?:예요|입니다|로 살아요)$|^세를 들어 살아요$|^세입자예요$|^(?:vivo de alquiler|soy inquilin[oa])$/i],
  ["", /^(?:please )?(?:make|create)(?: me)? (?:my|a|the) (?:moving )?(?:checklist|list|plan)(?: please)?$|^(?:체크리스트|목록)를? ?(?:좀 )?만들어 ?(?:줘|줘요|주세요)$|^haz(?:me)? (?:mi|una|la) lista$/i],
  ["", /^(?:when|by when|until when)(?: must| do| should)? i (?:have to )?report (?:my move|the move|the lease|my lease)$|^(?:전입|이사|임대차|체류지 변경) ?신고(?:는)? 언제까지(?:예요|인가요|해요)?$|^¿?cuándo (?:debo|tengo que) declarar (?:mi mudanza|la mudanza|el contrato)$/i],
  ["day", new RegExp(`^(?:on )?${DATE_EN}$|^(?:\\d{4}년 ?)?\\d{1,2}월 ?\\d{1,2}일(?:이에요|입니다)?$|^(?:el )?\\d{1,2} de [a-z]+(?: de \\d{4})?$`, "i")],
];
const DENIES = /\b(?:not|no|never|none|nothing|neither|nor|without|wrong|sorry|actually|instead|before|if|but|maybe|about|around|used|yet|cannot|nunca|sin|si|pero|quizá|perdón|error|equivocad\w*|antes|todavía|aún)\b|n['’]t\b|안 |않|아니|못|잘못|아직|전에|만약|죄송|틀렸|없/i, LUNAR_WEST = /\blunar\b|음력|chinese calendar/i;
const TOPIC = { home: /\b(?:rent\w*|tenan\w+|own\w*|landlord|alquil\w*|inquilin\w*|propietari\w*)\b|월세|전세|세입자|임차|임대|자가|집주인/i, move: /\b(?:mov(?:e|ed|ing)|mud\w+)\b|이사|입주|전입/i, sign: /\b(?:leas\w+|contract\w*|sign\w*|contrato\w*|firm\w+)\b|계약|서명/i }, THANKS = { ko: "감사합니다.", es: "Gracias por la ayuda." };
/** A question that is one by its own words. "I rent, right?" is none: it tells something and doubts it. */
const ASKS_WEST = /^(?:and |so |but )?(?:how|what|when|where|which|who|why|do|does|did|can|could|should|must|is|are|will|may|until|by)\b|(?<!\p{L})(?:cómo|cuándo|cuánto|dónde|qué|quién|cuál|hasta|puedo|debo|tengo que|hay que)(?!\p{L})|어떻게|언제|어디|얼마|무엇|뭐|몇|며칠/iu;
function readWest(text, today) {
  const parts = [], doubts = new Set(), asked = new Set(), sentences = text.normalize("NFC").replace(/[?？]+/g, "?\n").split(/[.!\n;]+(?=\s|$)|\n/).map((one) => { const said = one.trim().replace(/^¿/, "").replace(/\s*\?$/, ""); if (/\?\s*$/.test(one)) asked.add(said); return said; }).filter(Boolean), days = (one) => daysNamed(one, today).map(({ date }) => date), topicsOf = (one) => Object.keys(TOPIC).filter((role) => TOPIC[role].test(one));
  const lunar = LUNAR_WEST.test(text), speaks = lunar || sentences.some((one) => DENIES.test(one) && topicsOf(one).length || /\d/.test(one)); if (!speaks && (sentences.every((one) => !topicsOf(one).length || asked.has(one) && ASKS_WEST.test(one))) && !sentences.some((one) => CLEAR_WEST.some(([, test]) => test.test(one)))) return DENIES.test(text) && !/[?？]/.test(text) ? { parts, doubts: new Set(["last"]), topics: new Set(), lunar, thanks: THANKS[languageOf(text)] } : { raw: true };
  for (const one of sentences) {
    const known = CLEAR_WEST.find(([, test]) => test.test(one)); if (known && asked.has(one) && CLEAR_WEST.indexOf(known) < 6 && (known[0] || CLEAR_WEST.indexOf(known) === 1)) { if (known[0]) doubts.add(known[0] === "day" ? "days" : known[0]); continue; }
    if (known) { parts.push({ role: known[0], text: `${one}.`, wish: CLEAR_WEST.indexOf(known) > 2 && !known[0] }); continue; }
    const [day, more] = days(one), role = !more && day && !asked.has(one) && !DENIES.test(one) && ["move", "sign"].find((role) => certainDay(one, day, role, { today })); if (role && !lunar) { parts.push({ role, text: `${one}.` }); continue; }
    const topics = topicsOf(one); if (!topics.length && !day && !DENIES.test(one)) { parts.push({ role: "", text: `${one}.` }); continue; }
    for (const role of topics) doubts.add(role); if (!topics.length) doubts.add(day ? "days" : "last");
  }
  return { parts, doubts, topics: new Set(topicsOf(text)), lunar, thanks: THANKS[languageOf(text)] };
}

const PAGE_LANGUAGE = () => globalThis.document?.documentElement?.lang || "";
/** The language of each message. One without words of its own, as "5/12", belongs to the last of these two that was written: there it means another day. */
export function tonguesOf(messages) {
  const page = isTongue(PAGE_LANGUAGE()) ? PAGE_LANGUAGE().slice(0, 2) : ""; let last = page, ours = page, west = false;
  return messages.map((text, i) => {
    const own = tongueOf(text, west && !ours) || (!i && page === "vi" && isEven(text) ? "vi" : ""); if (own) { ours = last = own; return own; }
    if ((text.match(/\p{L}/gu) || []).length < 3) return ours;
    // "Am lich nhe": short words without marks, and none of them English.
    if (last === "vi" && !/[가-힣]/.test(text) && !KANA.test(text) && !bare(text).split(/[^a-z]+/).some((word) => WEST.test(word) && !VI_MORE.test(word) && !BOTH.test(word)) && !buttonOf(text)) return last;
    last = ""; west = true; return "";
  });
}
/** The button for a lease that is still to be signed. */
export const NOT_SIGNED = { en: TEXTS["B.notSigned"][0], ko: "아직 임대차 계약서에 서명하지 않았어요.", es: "Todavía no he firmado el contrato de alquiler." };
/** The days in a sentence of our own buttons: { move, sign }, or null. */
const dayButton = (text, today) => { const [one, two] = datesIn(text, today); for (const lang of ["en", "ko", "es"]) { if (two && SAY.both(one, two, lang) === text) return { move: one, sign: two }; if (one && SAY.moveDay(one, lang) === text) return { move: one }; if (one && SAY.signed(one, lang) === text) return { sign: one }; } return null; };
const DENIAL = new Set([...Object.values(NOT_SIGNED), ...Object.values(SAY.home).map((one) => one[1])]);

/**
 * A chat with Chinese or Vietnamese in it, message by message: { messages, open, unsigned, pressed }. A clear statement is handed on in plain English.
 * A sentence that denies, corrects or doubts settles nothing: what it speaks of is taken out of the chat, stands in `open` with the days to offer,
 * and only the button of the page, or for a day that is not lunar a clear statement after it, puts it back.
 */
export function fold(messages, today) {
  const tongues = tonguesOf(messages), out = [], known = {}, open = {}; let talked = false, planned = false, last = [], raw = false, unsigned = false, pressed = "";
  const isoOf = (text) => datesIn(text, today)[0] || "", drop = (role) => { for (const one of out) one.parts = one.parts.filter((part) => part.role !== role && !(part.role === "day" && role !== "home")); };
  const settle = (role, value, text) => { delete open[role]; known[role] = { value, text }; if (role === "sign") unsigned = false; if (role === "home" && value === "owns") { delete open.sign; delete known.sign; drop("sign"); } };
  const dispute = (role, lunar, days = []) => { if (role === "sign" && known.home?.value === "owns") return; const old = open[role] ||= { lunar: false, days: [] }; old.lunar ||= lunar; old.days = [...new Set([known[role]?.value, ...old.days, ...days].filter((day) => /^\d/.test(day || "")))]; delete known[role]; drop(role); };
  for (const [i, text] of messages.entries()) {
    const typed = text.trim(), english = buttonOf(typed) || (isAnswer(typed, false) || Object.values(NOT_SIGNED).includes(typed) ? typed : ""), slot = visitor.dayAsked.get(i), button = english && (!DENIAL.has(english) || slot === "home" || slot === "signed") ? english : "";
    const one = { parts: [], thanks: "Thank you." }; raw = false; pressed = ""; out.push(one);
    if (button) {
      const wasOpen = Object.keys(open).length, home = Object.values(SAY.home).find((list) => list.includes(button)), day = dayButton(button, today);
      if (home) { settle("home", home[0] === button ? "rents" : "owns", button); drop("home"); one.parts.push({ role: "home", text: button }); pressed = "home"; }
      else if (Object.values(NOT_SIGNED).includes(button)) { delete open.sign; delete known.sign; drop("sign"); unsigned = true; pressed = "sign"; one.parts.push({ role: "home", text: "I rent." }); known.home ||= { value: "rents", text: "I rent." }; }
      else if (day) for (const [role, date] of Object.entries(day)) { drop(role); const said = SAY[role === "move" ? "moveDay" : "signed"](date, languageOf(button)); settle(role, date, said); one.parts.push({ role, text: said }); pressed = role; }
      else one.parts.push({ role: "", text: button });
      // The page looks at the last six messages: with the last question answered, all that is known stands together again, with the wish that waited.
      if (wasOpen && pressed && !Object.keys(open).length) {
        for (const [role, { text }] of Object.entries(known)) if (role !== "home" && !one.parts.some((part) => part.role === role)) { drop(role); one.parts.push({ role, text }); }
        let from = i - 1; while (from > 0 && visitor.replies?.has(from)) from--; one.parts.push(...(out[from]?.parts || []).filter((part) => part.wish));
        // "I do not rent" stands in a message of its own: beside a day its "not" would put that day in doubt.
        if (one.parts.length > 1) { out[i - 1].parts.push(...one.parts.filter(({ role }) => role === "home")); one.parts = one.parts.filter(({ role }) => role !== "home"); }
      }
      last = one.parts.map(({ role }) => role).filter(Boolean); talked = true; continue;
    }
    // "¿Soy inquilino": an opening mark alone is a question too.
    const said = text.replace(/¿[^?？.!\n]*(?=$|[.!\n])/g, "$&?");
    let read = tongues[i] ? readTongue(said, tongues[i], today, { talked, planned }) : readWest(said, today);
    // A message with a question mark anywhere in it never settles whether the home is rented. What the reader of the live page would take for it is asked with the button.
    if (/[?？]/.test(said)) {
      const tells = said.split(/(?<=[.!?？\n])/).some((one) => homeOf([one]) && !ASKS_WEST.test(one.trim().replace(/^¿/, "")));
      if (tells && read.raw) read = { parts: [], doubts: new Set(), topics: new Set(), lunar: false };
      if (!read.raw) { const kept = read.parts.filter((part) => part.role !== "home" && (part.role || part.wish || !homeOf([part.text]))); if (tells || kept.length < read.parts.length) read = { ...read, parts: kept, doubts: new Set([...read.doubts, "home"]) }; }
    }
    if (read.raw) { raw = true; if (i === messages.length - 1 || !homeOf([text]) && (tongues[i] || !TOPIC.home.test(text))) one.raw = text; continue; }
    one.thanks = read.thanks || one.thanks; const { parts, doubts, topics, lunar } = read, days = Object.keys({ ...known, ...open }).filter((role) => role !== "home"), roles = new Set(), told = parts.filter((part) => part.role);
    const both = () => [...new Set([...days, ...[...topics].filter((role) => role !== "home")])];
    // "On the 18th I signed for a parcel": the day of the move, told for another matter, is in doubt as well.
    const sameDay = (doubt) => days.filter((role) => known[role]?.value && (/^the /.test(doubt) ? Number(known[role].value.slice(8)) === parseInt(doubt.slice(4), 10) : known[role].value === isoOf(doubt)));
    for (const doubt of doubts) for (const role of /\d|day|tomorrow/.test(doubt) && doubt !== "days" ? sameDay(doubt) : doubt === "days" ? both() : doubt === "before" ? days : doubt === "last" && lunar ? both() : doubt === "last" ? (told.some(({ role }) => role !== "day") ? told.map(({ role }) => role).filter((role) => role !== "day") : [...last, ...days]) : doubt === "moved" ? (known.move?.value < iso(today).day && known.move.value ? ["move"] : []) : [doubt]) roles.add(role);
    if (lunar || Object.values(open).some((one) => one.lunar) && told.some(({ role }) => role !== "home")) for (const role of both().length ? both() : ["move"]) roles.add(role);
    if (known.home?.value === "owns" && told.some(({ role }) => role === "sign")) roles.add("home").add("sign");
    if (doubts.has("days") && !roles.size) roles.add("move"); if (doubts.has("sign") && known.home?.value !== "rents") roles.add("home");
    const bareDay = told.filter(({ role }) => role === "day"), waits = ["move", "sign"].filter((role) => open[role] || roles.has(role));
    const isLunar = lunar || Object.values(open).some((one) => one.lunar);
    for (const role of roles) dispute(role, role !== "home" && isLunar, told.filter((part) => part.role === role || part.role === "day").map((part) => isoOf(part.text)));
    // A bare day beside an open question is offered, not counted.
    if (bareDay.length && waits.length) for (const role of waits) dispute(role, open[role].lunar, bareDay.map((part) => isoOf(part.text)));
    for (const part of parts) {
      if (part.role && (roles.has(part.role) || part.role === "day" && waits.length)) continue;
      if (part.role === "day") { const role = { moveDay: "move", signed: "sign" }[visitor.dayAnswers.get(i)] || "move"; const date = isoOf(part.text); if (date) known[role] = { value: date, text: SAY[role === "move" ? "moveDay" : "signed"](date, "en") }; }
      else if (part.role) { const value = part.role === "home" ? (/not|않|No /.test(part.text) ? "owns" : "rents") : isoOf(part.text) || known[part.role]?.value || ""; settle(part.role, value, value && part.role !== "home" && !isoOf(part.text) ? known[part.role].text : part.text); }
      one.parts.push(part);
    }
    if (!tongues[i] && one.parts.length === parts.length && !roles.size) Object.assign(one, { typed: text, count: parts.length });
    if (told.length || roles.size) last = [...new Set([...told.map(({ role }) => role).filter((role) => role !== "day"), ...roles])];
    if (parts.length || roles.size) talked = true; if (parts.some((part) => /\bMake my/.test(part.text)) || !tongues[i]) planned = true;
  }
  const waiting = Object.keys(open).length, texts = out.map((one, i) => one.raw ?? (one.count && one.parts.length === one.count && !(waiting && raw) ? one.typed : (waiting && raw && i < out.length - 1 ? "" : [...new Set(one.parts.map((part) => part.text))].join(" ")) || one.thanks));
  return { messages: texts, open, unsigned, pressed, raw, home: known.home?.value || "", wish: out.at(-1).parts.some((part) => part.wish) };
}
/** The messages of a chat as the readers get them. Without Chinese and Vietnamese they stay as they were typed. */
export const hasTongue = (messages) => tonguesOf(messages).some(Boolean);
export const heard = (messages, today) => (hasTongue(messages) ? fold(messages, today).messages : messages);
/** The language to answer in: "zh-Hans", "zh-Hant", "vi", or "" for those that the page writes itself. */
export function answerTongue(messages) {
  const last = tonguesOf(messages).at(-1); return last === "zh" ? chineseOf(messages.some(isTraditional)) : last || "";
}
