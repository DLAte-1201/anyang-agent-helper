// Chinese and Vietnamese. A sentence is taken apart into pieces that are known here and handed on as the plain English sentence that the
// readers of visitor.js and day-gate.js know, so that every rule for a day holds in these languages too. Whatever is not known goes along as
// a word that nobody knows, and then the page asks. Nothing is guessed here: this file translates, it does not decide.

import { buttonOf, chineseOf, isTongue } from "./tongue-speak.js";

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
const TRAD = "內節繳補臨聖誕陰國錄簽號遷報間請給單幫賃戶買進過這個說講錯對兩後來時麼證養陽剛幾為還沒機換話約訂寫記樓東區萬應該辦處變電裡裏於與並當實點無們嗎舊錢歷曆農臘確認補註冊會學體廢傢丟臺灣將費價腦視燈櫃壞書紙鐵鐘週禮離業務員標護資險師銀網線歸綠舖樣讀誰聽從開關長遠齊門顛寄張總邊兒嗎韓現歸讓謝見",
  SIMP = "内节缴补临圣诞阴国录签号迁报间请给单帮赁户买进过这个说讲错对两后来时么证养阳刚几为还没机换话约订写记楼东区万应该办处变电里里于与并当实点无们吗旧钱历历农腊确认补注册会学体废家丢台湾将费价脑视灯柜坏书纸铁钟周礼离业务员标护资险师银网线归绿铺样读谁听从开关长远齐门颠寄张总边儿吗韩现归让谢见";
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
/**
 * Another matter with a lunar day of its own: a birthday, a day of remembrance, the new year. It has to be named. Vietnamese typed with its
 * marks is compared with them, since giờ (now) and giỗ (day of remembrance) are one word without; without marks only names that can be
 * nothing else count. `SAME_DAY`: words that tie the matter to the day of the move. Then it is not clear whose day it is, and the page asks.
 */
const ITS_OWN = { zh: /生日|生辰|忌日|祭|寿辰|满月|农历新年|婚礼|结婚/, vi: /\b(?:sinh nhat|ngay sinh|dam gio|dam cuoi|thoi noi)\b/ }, VI_ITS_OWN = /(?<!\p{L})(?:sinh nhật|ngày sinh|giỗ|đám cưới|lễ cưới|thôi nôi)(?!\p{L})/u;
const SAME_DAY = { zh: /那天|当天|同(?:一)?天|一样|就是|也是|搬|入住|迁|住进|签|合同|租/, vi: /\b(?:hom do|ngay do|do la|cung|trung|giong|dung|moi nho|chuyen|don|vao o|ky|hop dong|thue)\b/ };
const namesOther = (part, tongue) => { const plain = plainOf(part, tongue), typed = typedOf(part, tongue); return (tongue === "vi" && typed !== plain ? VI_ITS_OWN.test(typed) : ITS_OWN[tongue].test(plain)) && !SAME_DAY[tongue].test(plain); };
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
  [/(?:上|这|本|下)个?(?:周|星期|礼拜)[一二三四五六日天末]?|(?:周|星期|礼拜)[一二三四五六日天]|周末|(?:上|这|本|下)个?月(?:初|中|底)?|月[初中底]|年[初底]|N ?月[初中底份]?|前几天|最近|不久前/, kind("loose", "last week")],
  [/(?:早|晚|提前|推迟|延后|往后|往前) ?了?N?[一两二三四五六七八九十\d]* ?(?:天|周|个?星期|个月)|(?:[一两二三四五六七八九十\d]+) ?(?:天|周|个?星期|个?礼拜|个月)(?:前|后|以前|以后|之前|之后)?|第二天|前一天|后一天|当天|那天/, kind("shift", "two days earlier")],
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
  [/(?:最后|截止|最晚|最迟)的?(?:期限|日期|日子|日|一天|时间)?|期限|截止|(?:(?:什么|啥)时候|何时|哪(?:一)?天|几月几号|几号)(?:之前|以前|前|为止)?|(?:之后|以后|后)?(?:几天|多久|多少天)(?:内|之内|以内)?|到(?:哪|几|什么)(?:一)?(?:天|号|时候)|(?:要|该|需要|应该)?(?:做|办|准备|带)(?:些|点)?(?:啥|什么)(?:手续|材料|东西|文件)?|(?:哪些|什么|啥)(?:手续|材料|文件)(?:要办|需要办|要带)?|地址怎么改|怎么改地址|(?:要|该)?报到?(?:哪(?:一)?天|几号|什么时候|啥时候)|(?:最迟|最晚)?(?:啥|什么)时候报|晚了|迟了|过期了?|来得及/, kind("when")],
  // Who somebody is.
  [/(?:外国人)?(?:登录证|登陆证|居留证|身份证|卡)(?:还|都|仍)?(?:没|未)(?:有)?(?:下来|办好|办下来|拿到|到|出来|发|收到)|(?:还没|没|未|尚未)(?:有)?(?:办|拿到|收到|领到?|申请)(?:好)?(?:外国人)?(?:登录证|登陆证|居留证)/, kind("pending")],
  [/(?:还)?(?:没有?|未|尚未)(?:做过?|办过?)?(?:外国人)?(?:登录|登陆|注册)(?!证)|游客|来旅游的?|观光客|短期签证/, kind("visitor")],
  [/(?:持有?|有|拿)?(?:着)?(?:在外同胞)?(?:F-?4)(?:签证)?(?:的)?(?:国内)?(?:居所)?(?:申报)?(?:证|卡)|国内居所申报证|居所证/i, kind("status", "overseas")],
  [/(?:持有?|有|拿)?(?:着|的是)?(?:外国人)?(?:登录证|登陆证|居留证|ARC)(?:卡)?(?:持有)?|(?:已)?(?:登录|登陆|注册|登记)(?:的|了的)?外国人/i, kind("status", "foreigner")], [/外国人/, kind("status", "alien")],
  [/(?:大韩民国|韩国)(?:的)?(?:公民|国民|国籍|籍|人)/, kind("status", "citizen")], [/(?:中国|台湾|香港|越南|美国|日本|朝鲜族|蒙古|俄罗斯|泰国|菲律宾|印尼|印度)(?:人|籍|国籍)?/, kind("fill")],
  // A parcel, a job, a chair: no lease and no move.
  [/签(?:收|到)(?:了|的)?|签(?:了|的|署|订)?(?:了|的)?(?:劳动|雇佣|雇用|僱傭|聘用|劳务|入职|就业|工作|兼职|手机|网络|宽带|保险|快递(?:服务)?|服务|装修|健身房?|购房|买卖|旅行|贷款)(?:的)?(?:合同|合约)?|(?:劳动|雇佣|雇用|聘用|劳务|入职|工作|手机|网络|宽带|保险|装修|快递(?:服务)?)(?:的)?(?:合同|合约)|签证|(?:学校|公司|办公室)搬(?:家|迁)?(?:了)?|搬(?:了)?(?:东西|桌子|椅子|沙发|箱子|运|走|公司|办公室|砖|书|行李|货|家具|床|冰箱)|搬家公司/, kind("aside")],
  // Money, and the day of the month on which the rent is paid.
  [/(?:押金|保证金|定金|月租金?|房租|租金)(?:是|为)? ?[\d.,一二三四五六七八九十百千]+ ?(?:万|千|百)?(?:韩元|韩币|元|won)?|(?:房租|租金|月租)(?:是)?每(?:个)?月 ?N ?[号日](?:交|缴|付|给)?/, kind("fill")],
  [/(?:合同|合约|租约)?(?:还|都|尚|仍)?(?:没有?|未)签(?:合同|合约|租约|约)?(?:呢)?/, kind("unsigned")],
  // How somebody lives.
  [/(?:不是|不)租(?:的)?(?:房子?|屋)?(?:的|住)?|(?:房子|房屋|家|屋子)?(?:是)?(?:我|我们)?(?:自己|本人)(?:的(?:房子?|房产|屋)|(?:购)?买(?:的|了)(?:房子?|房产|屋)?)|(?:房子|房屋|家)是(?:我|我们)?自己的|自有(?:住)?房|(?:我|我们)?(?:自己)?买(?:了|的)(?:房子?|屋)|我是(?:业主|房主)/, kind("home", "owns")],
  // The signing, with the lease in all its places, before "租房" alone.
  [/(?:签(?:的|了|订|署|好|完)?(?:了|的)?(?:租房|租赁|房屋|租屋|房子)?(?:的)?(?:合同|合约|租约|约)|(?:合同|合约|租约|租房合同|租赁合同|房屋合同)?(?:的)?签(?:约|订|署|字)?|合同|合约|租约|(?:租房|租赁|房屋|租屋)(?:合同|合约))(?:的)?(?:日期|日子|日|时间|那天)?(?:了|的|过)?/, kind("event", "sign")],
  [/(?:我)?(?:是)?(?:在)?(?:租(?:的)?(?:房子?|屋|住|公寓)(?:住|子)?(?:的)?|租客|租户|房客|月租房?|全租房?|租的)/, kind("home", "rents")],
  // The move.
  [/(?:还|都|尚)?(?:没有?|未)(?:搬|入住)(?:家|过来|进去|进来)?(?:呢)?/, kind("notyet")],
  [/(?:搬|入住|迁入|住进)(?:的|了|完|好)?(?:家|进来|进去|进|过来|过去|到|入|去|来)?(?:的)?(?:日期|日子|日(?!期)|时间|那天)?(?:了|的|过)?/, kind("event", "move")],
  // Words that take something back.
  [/(?:两个?|这两个?)(?:日期|日子|天)?(?:都|全)?(?:说|写|弄|记|搞|填)?(?:的)?(?:错了?|不对|不是)|(?:日期|日子)(?:两个)?(?:都|全)(?:错了?|不对)/, kind("both")],
  [/(?:把)?(?:这)?(?:两个?)?(?:日期|日子|时间)?(?:给)?(?:说|写|弄|记|搞|填|讲)(?:反|颠倒)(?:了)?|(?:两个?)?(?:日期|日子)(?:是)?(?:反|颠倒|对调|调换|互换)(?:了|的)?|(?:日期|日子)?正好相反|颠倒了|反过来了?|反了/, kind("swap")],
  [/(?:我)?(?:刚才)?(?:说|写|记|弄|搞|打|填|看|讲)错了?|错了|(?:日期|日子)?不对|有误|弄混了|搞混了/, kind("wrong")], [/抱歉|不好意思|对不起|更正(?:一下)?|其实/, kind("sorry")], [/(?:改|挪|换|推迟|提前|延)(?:到|成|为)/, kind("changed")], [/本来|原来|原本|原定/, kind("before")],
  [/(?:那|这|它)(?:个|天)?(?:是|才是)/, kind("points")], [/不是|并非|没有|不要|不用|不需要|别|不|没/, kind("no")], [/而是|才是/, kind("but")],
  [/大概|大约|左右|前后|可能|也许|差不多|好像|应该是|估计|或者?|还是|不确定|不知道|没定|未定|未确定/, kind("vague")],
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
  [/(?:dau |giua |cuoi )?(?:tuan|thang) (?:truoc|nay|sau|toi|roi|vua roi)|thu (?:hai|ba|tu|nam|sau|bay)(?: tuan (?:truoc|nay|sau))?|chu nhat|cuoi tuan|(?:dau|giua|cuoi) (?:thang|nam)(?: \d{1,2})?|thang \d{1,2}|may ngay truoc|gan day|(?:dot|bua) truoc/, kind("loose", "last week")],
  [/(?:som|tre|muon|cham) hon(?: (?:\d+|mot|hai|ba|bon|nam|sau|bay|muoi) (?:ngay|tuan|thang))?|(?:\d+|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi) (?:ngay|tuan|thang)(?: (?:truoc|sau|nua))?|(?:ngay|hom) (?:sau|truoc) do|hom (?:do|sau|truoc)|ngay (?:do|ay)/, kind("shift", "two days earlier")],
  [/(?:(?:toi |minh )?(?:o|song (?:o|tai)) )?(?:phong|can ho|nha|toa(?: nha)?|tang|so nha|so phong)(?: so)?(?: la)? \d{1,5}/, kind("unit")],
  [/(?:vao )?(?:ngay|mung|mong|hom) (?:mung |mong )?(\d{1,2})(?![\d/])/, (m) => ({ type: "piece", value: nth(+m[1]) })],
  [/(?:vao )?nam (20\d\d)|(20\d\d)/, (m) => ({ type: "year", value: m[1] || m[2] })], [/nam (?:ngoai|truoc)/, kind("year", "last year")], [/nam nay/, kind("year", "this year")],
  // A parcel, a job, money, a school, cleaning: no lease and no move.
  [/(?:da |se |vua |moi )?ky (?:nhan|gui|thi|nghi|ten nhan|so)|(?:da |se |vua |moi )?ky (?:giay )?ket hon|(?:da |se |vua |moi )?(?:ky (?:hop dong |hd )?|(?:hop dong|hd) )(?:lao dong|thu viec|lap(?: dat)?|giao hang|mua|lam viec|viec lam|bao hiem|dien thoai|mang|internet|dich vu|vay|mua ban|di lam)/, kind("aside")],
  [/dang ky(?! (?:nguoi|ngoai|cu tru|thuong tru|tam tru|chuyen|dia chi|noi|cho|hop dong|khai|thay|viec))/, kind("aside")],
  [/chuyen (?:tien|khoan|truong|lop|viec|cong ty|nganh|phat|may bay|tau|xe|bay|giao|hang|so|mang|kenh|bus)(?: \w+)?/, kind("aside")], [/don (?:dep|ve sinh|rac|phong|sach|hang)(?: nha)?|don nha (?:cho )?(?:sach|dep|cua)(?: se)?/, kind("aside")], [/khong chuyen di/, kind("unknown")],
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
  [/(?:hop dong |hd )?(?:van |con )?chua ky(?: (?:hop dong|hd|gi ca|gi|dau|thue|nha))*/, kind("unsigned")], [/(?:hop dong|hd) thue(?: nha)? (?:van |con )?chua ky/, kind("unsigned")],
  [/khong(?: phai)?(?: (?:la|di|o))? thue(?: nha)?(?: de o)?|(?:nha |can ho )(?:cua |rieng cua )?(?:chinh )?(?:toi |minh )?(?:da |tu )?(?:mua|so huu)|nha rieng(?: cua (?:toi|minh))?|(?:toi|minh|em) la chu nha|(?:toi |minh )?(?:da|moi|tu) mua nha/, kind("home", "owns")],
  [/(?:ngay |hom |lan )?(?:da |se |vua |moi )?ky(?: (?:ket|ten))?(?: (?:hop dong|hd))?(?: (?:thue|cho thue|nha|phong|can ho))*|(?:ngay )?(?:hop dong|hd)(?: (?:thue|cho thue|nha|phong|can ho))*/, (m) => ({ type: "event", value: "sign", ahead: /\bse\b/.test(m[0]), past: /\b(?:da|vua|moi)\b/.test(m[0]) })],
  [/(?:dang )?(?:o |di |nha |song )?thue(?: (?:nha|phong|can ho|tro))?(?: de o)?|nguoi thue(?: nha)?|o tro/, kind("home", "rents")],
  [/(?:van )?chua (?:chuyen|don|doi nha)(?: (?:nha|den|vao|di))?/, kind("notyet")],
  [/(?:ngay |hom |lan )?(?:da |se |vua |moi |sap )?(?:(?:chuyen|don)(?: (?:nha|den|vao|vo|toi|ve|qua|sang))+(?: moi)?(?: o)?|doi nha|vao o|chuyen(?! doi| khoan)|don(?! gian| gia| vi))(?: nha)?/, (m) => ({ type: "event", value: "move", ahead: /\b(?:se|sap)\b/.test(m[0]), past: /\b(?:da|vua|moi)\b/.test(m[0]) })],
  [/(?:ca )?hai ngay(?: (?:nay|do|kia|tren))?(?: (?:deu|cung))? (?:sai|nham|khong dung)(?: (?:ca|roi|het))*/, kind("both")],
  [/(?:da )?(?:noi|viet|ghi|nhap)? ?(?:bi )?(?:nguoc|dao nguoc|lon|lon lon|dao|nham lan)(?: (?:lai|hai|2|cac))?(?: ngay)?(?: (?:voi nhau|nhau|roi|cho nhau))*|(?:hai|2) ngay (?:bi )?(?:nguoc|dao|lon)(?: (?:nhau|roi|lai|nguoc))*|nguoc lai/, kind("swap")],
  [/(?:da )?(?:noi |viet |ghi |nho |nhap )?(?:nham|sai)(?: roi)?|khong dung(?: roi)?|khong chinh xac/, kind("wrong")], [/xin loi|thanh that xin loi/, kind("sorry")], [/(?:doi|doi lai|doi sang|chuyen|hoan|lui)(?: lai)?(?: sang| qua| thanh)|doi (?:sang|qua|den|lai)/, kind("changed")], [/ban dau|luc dau/, kind("before")],
  [/(?:do|day|no|kia)(?: moi)? la(?: ngay(?= (?:ky|chuyen|don|hop)))?/, kind("points")], [/khong phai(?: la)?|khong can|khong|dung(?= (?:lap|lam|tao|them|cho|viet))|chang|chua/, kind("no")], [/ma la|chu khong phai/, kind("but")],
  [/khoang(?: chung)?|tam|chung|co le|chac la|hinh nhu|hoac|hay la|khong (?:chac|biet|nho)(?: ro)?|chua (?:biet|chac|quyet)(?: dinh)?(?: ngay(?: nao)?)?|gan(?= ngay)/, kind("vague")],
  [/du dinh|du kien|dinh|sap(?: toi)?|se|chuan bi/, kind("ahead")],
  [new RegExp(ANYANG_VI), kind("fill")], [new RegExp(CITY_VI), (m) => ({ type: "city", value: m[0][0].toUpperCase() + m[0].slice(1) })],
  // "My friend", "my sister": somebody else. "Until", "before", "after": no day.
  [/(?:ban|anh|chi|em|chong|vo|chu nha)(?: (?:cua )?(?:toi|minh))/, kind("unknown")],
  [/xin chao|chao(?: (?:ban|anh|chi|em|admin|moi nguoi))?|alo|cam on(?: (?:ban|nhieu|anh|chi))*|toi|minh|em|e|to|gio|chung toi|chung ta|chung minh|la|va|thi|o|tai|vao|ngay|hom|nhe|nha(?= *$)|a|ah|oi|vay|day|do|voi|cho|giup|giup do|voi|phai|can|nen|muon|hoi|biet|co|da|roi|moi|vua|duoc|xin|khong a|dung khong|nhi|moi(?= )|viec|khai|cua|han quoc|nay|sinh song|song|hien|dang|deu/, kind("fill")],
].map(([test, make]) => [new RegExp(`(?<![a-z0-9])(?:${test.source.replaceAll("LEAD", LEAD)})(?![a-z0-9])`, "uy"), make]);

const KANA = /[\u3040-\u30ff]/u, VI_MARK = /[ăđơưẠ-ỹ]|[àáâãèéêìíòóôõùúý](?=.*\b(?:tôi|nhà|ngày|tháng|là|có|không|ký|thuê)\b)/iu;
const VI_WORDS = /\b(?:toi|nha|ngay|thang|hop dong|chuyen|thue|khai bao|danh sach|nguoi|nuoc ngoai|xin loi|hom (?:qua|nay|kia)|nam ngoai|(?:co|cam|giu) the (?:arc|f-?4|nguoi)|ky hop|lap danh|quoc tich|cong dan|phong \d+|am lich|lich am|duong lich)\b/;
/** Words that only stand in English or Spanish. "The ARC" is no thẻ ARC beside one of them, and a name in other letters changes nothing. */
const WEST = /\b(?:i|have|had|has|move|moves|moved|moving|rent|rents|rented|renting|lease|sign|signed|signing|is|are|was|were|and|with|where|when|what|how|which|who|does|did|will|would|january|february|march|april|june|july|august|september|october|november|december|cards?|foreigner|foreign|resident|korean|citizen|make|please|report|apartment|house|need|should|from|for|this|that|of|bring|lost|show|live|thanks|yes|room|unit|yesterday|today|tomorrow|sorry|wrong|dates?|soy|tengo|mudo|mude|firme|contrato|diciembre|enero|mudanza|cuando|donde|alquiler|vivo|tarjeta|hoy|ayer|el|los|las|una)\b/g;
/** "zh", "vi" or "" for the languages that are read elsewhere. */
export function tongueOf(text) {
  if (/[가-힣]/.test(text) || KANA.test(text)) return "";
  const han = (text.match(/\p{Script=Han}/gu) || []).length, plain = bare(text), west = (plain.match(WEST) || []).length;
  if (han) return west > 1 ? "" : "zh";
  return VI_MARK.test(text.normalize("NFC")) ? (west > 1 && !VI_WORDS.test(plain) ? "" : "vi") : VI_WORDS.test(plain) && !west ? "vi" : "";
}

/** The pieces of one clause. What no pattern knows comes as "unknown". */
function piecesOf(text, list, today) {
  const found = []; let at = 0;
  while (at < text.length) {
    if (/[\s"'“”‘’「」()（）:：、·~!！]/.test(text[at])) { at++; continue; }
    let hit = null; for (const [test, make] of list) { test.lastIndex = at; const match = test.exec(text); if (match && match[0].length && (!hit || match[0].length > hit.match[0].length)) hit = { match, make }; }
    if (hit) { const one = hit.make(hit.match, today); found.push(one.odd ? { type: "odd" } : one.type === "aside" ? { ...one, said: hit.match[0] } : { ...one, said: hit.match[0], weak: one.type === "event" && !(one.value === "sign" ? /租|房|屋|住|thue|nha|phong|can ho/ : /家|入住|迁|住进|nha|vao|den|\bo\b/).test(hit.match[0]) }); at += hit.match[0].length; continue; }
    const word = list === VI ? /^[^\s,.;!?]+/.exec(text.slice(at))?.[0] || text[at] : text[at]; found.push({ type: "unknown" }); at += word.length;
  }
  return found;
}

const STATUS = { citizen: "I am a Korean citizen.", foreigner: "I am a registered foreign resident.", overseas: "I have an F-4 card.", alien: "I am a foreigner." }, NOT = { citizen: "I am not Korean.", foreigner: "I am not a registered foreign resident.", overseas: "I do not have an F-4 card.", alien: "I am not a foreigner." };
/** A day without a year that was in the last four months: a signing on it is told as done. */
const lately = (when, today) => { const [, month, day] = /^([A-Z][a-z]+) (\d+)$/.exec(when) || []; if (!month) return false; const year = new Date(today).getUTCFullYear(); return [year, year - 1].some((one) => { const ago = (today - Date.UTC(one, MONTHS.indexOf(month), Number(day))) / DAY; return ago >= 0 && ago <= 120; }); };
/** What one clause says, in English sentences, or [] when it says nothing of a move. `after`: what follows it in the message. */
function clauseInEnglish(pieces, context) {
  const out = [], has = (type, value) => pieces.some((one) => (one.type === type || (type === "unknown" && one.type === "aside")) && (!value || one.value === value)), all = (type) => pieces.filter((one) => one.type === type);
  const strange = has("unknown") || has("odd"), days = all("day"), bits = all("piece"), events = all("event"), kinds = [...new Set(events.map((one) => one.value))];
  // "Today the weather is fine": a day without an event beside words that nobody knows is no day of the move.
  if (has("unknown") && !events.length && !bits.length && !has("status") && !has("home") && !has("plan") && !has("report") && !has("swap") && !has("both") && !has("wrong")) return { out: [`${UNKNOWN}.`], strong: false };
  for (const [i, one] of pieces.entries()) {
    const no = pieces.slice(0, i).findLast((other) => other.type !== "fill")?.type === "no";
    if (one.type === "status") out.push(has("unknown") ? `${UNKNOWN}.` : !no ? STATUS[one.value] : context.named ? "" : NOT[one.value]);
    if (one.type === "home") out.push(has("unknown") ? `${UNKNOWN}.` : one.value === "rents" && !no ? "I rent." : no ? `${UNKNOWN}.` : "I do not rent.");
    if (one.type === "pending") out.push("My ARC has not come yet."); if (one.type === "visitor") out.push("I am not registered in Korea."); if (one.type === "unit") out.push("My unit is 101."); if (one.type === "city") out.push(`The home is in ${one.value}.`);
    if (one.type === "plan") out.push(!no ? "Make my checklist." : context.planned ? "Do not make a checklist." : "");
  }
  // As in clause-facts.js: only the lease is meant, or a contract with no other one named in the chat.
  if (has("unsigned") && !has("aside")) { const home = all("unsigned").some((one) => /租|房|屋|thue|nha/.test(one.said)) || has("home"); if (home || (!has("unknown") && !context.papers)) out.push("I have not signed the lease yet."); else out.push(`${UNKNOWN}.`); }
  if (has("notyet")) out.push("I have not moved yet.");
  if (has("both")) out.push("Both dates are wrong."); if (has("swap")) out.push("I got the dates backwards.");
  // A "no" that belongs to a status, a home or the list is spent there.
  const free = pieces.some((one, i) => one.type === "no" && !["status", "home", "plan"].includes(pieces.slice(i + 1).find((other) => other.type !== "fill")?.type));
  const ask = has("report") || has("when"), bare = kinds.includes("sign") && !events.some((one) => one.value === "sign" && /签|日|时间|那天|\bky\b|\bngay\b|\bhom\b/.test(one.said)), doubt = strange || bare && (days.length > 0 || bits.length > 0) || has("vague") || has("loose") || has("shift") || has("before") || has("changed") || has("but") || (free && (days.length || bits.length || events.length) && !context.lead);
  const tense = (event) => { const own = events.filter((one) => one.value === event), ahead = has("ahead") || own.some((one) => one.ahead); return ahead ? "ahead" : own.some((one) => one.past) || pieces.some((one) => one.said && /[了的]$/.test(one.said) && one.type === "event" && one.value === event) || pieces.some((one) => /^(?:da|roi|moi|vua|刚刚?|已经?|了|的)$/.test(one.said || "")) ? "past" : ""; };
  const say = (event, when) => { const how = tense(event); if (event === "sign") return how === "ahead" ? `I sign the lease on ${when}.` : how === "past" || lately(when, context.today) ? `I signed the lease on ${when}.` : `Lease date: ${when}.`; return how === "ahead" ? `I move on ${when}.` : how === "past" ? `I moved on ${when}.` : `Moving date: ${when}.`; };
  const lead = has("wrong") || has("sorry") || context.lead ? "Sorry, " : "";
  if (has("points") && kinds.length === 1 && !days.length && !bits.length) out.push(kinds[0] === "sign" ? "No, that is the day I signed the lease." : "No, that is the day I moved.");
  else if (has("year") && !days.length && !bits.length && !doubt && (kinds.length === 0 || (kinds.length === 1 && kinds[0] === "sign"))) { const [{ value }] = all("year"); out.push(kinds.length ? `I signed the lease ${/^\d/.test(value) ? "in " : ""}${value}.` : `${value}.`); }
  else if (days.length || bits.length || doubt && (events.length || has("shift") || has("loose"))) {
    // Two days with their two events, one beside the other: each pair is a sentence of its own.
    const order = pieces.filter((one) => ["day", "event"].includes(one.type)), pairs = days.length === 2 && kinds.length === 2 && !bits.length && !doubt ? [order.slice(0, 2), order.slice(2)] : null;
    if (pairs && order.length === 4 && pairs.every((pair) => pair.length === 2 && pair[0].type !== pair[1].type) && pairs[0][0].type === pairs[1][0].type) for (const pair of pairs) { const day = pair.find((one) => one.type === "day").day, event = pair.find((one) => one.type === "event").value; out.push(event === "sign" ? say("sign", day) : say("move", day)); }
    else if (days.length === 1 && !bits.length && kinds.length === 1 && !doubt && !has("notyet") && !has("year")) out.push(`${lead}${say(kinds[0], days[0].day)}`);
    else if (days.length === 1 && !bits.length && !kinds.length && !doubt && !has("year")) out.push(`${lead}${days[0].day[0].toUpperCase()}${days[0].day.slice(1)}.`);
    else {
      // Not understood as a whole: the events and the pieces of days stand there with a word nobody knows, so that the page asks.
      const names = kinds.map((one) => (one === "sign" ? "I signed the lease" : "I moved")).join(" and "), when = [...days.map((one) => one.day), ...bits.map((one) => one.value), ...all("shift").map((one) => one.value), ...all("loose").map((one) => one.value)].join(" or ");
      out.push(`${free || lead ? "No, " : ""}${names || "It was"} ${has("vague") ? "around " : when ? "on " : ""}${when} ${UNKNOWN}.`.replace(/\s+/g, " "));
    }
  } else if (has("wrong") && kinds.length === 1) out.push(kinds[0] === "sign" ? "The lease date is wrong." : "The moving date is wrong.");
  else if (has("wrong") || (free && !ask && !events.length && !out.length)) out.push(context.more ? "" : has("unknown") || free ? "No, that is not right." : "The date is wrong.");
  else if (events.length && !ask && !out.length) out.push(kinds.map((one) => (one === "sign" ? "I signed the lease." : "I moved.")).join(" "));
  if (ask) { const lease = all("report").some((one) => one.value === "lease") || (!all("report").some((one) => one.value !== "lease" && /迁入|转入|搬|住址|地址|居所|滞留|chuyen|dia chi|cho o|noi o/.test(one.said)) && context.signs && !context.moves); if (has("report") || context.dated || events.length) {
    // "The move and the lease report, until when": two reports. A day told after that belongs to neither for certain.
    const both = lease && (events.some((one) => one.value === "move") || all("report").some((one) => one.value !== "lease"));
    out.push(both ? "When must I report my move and the lease?" : lease || (!has("report") && kinds.join() === "sign") ? "When must I report the lease?" : "When must I report my move?");
    } }
  return { out: out.filter(Boolean), strong: pieces.some((one) => !["fill", "unknown", "when", "no", "vague", "ahead", "sorry", "wrong", "before", "but", "shift", "loose"].includes(one.type)), leads: (has("wrong") || has("sorry") || (free && !days.length && !bits.length)) && !events.length && !out.some((one) => !/^(?:No, that|The date is)/.test(one)) };
}

/** A message in Chinese or Vietnamese as English sentences, or null when it is in another language or says nothing of moving in. */
export function inEnglish(text, today, talked = false, planned = false, tongue = tongueOf(text), lunar = "", told = new Set(), papers = false) {
  if (!tongue) return null;
  const kept = withoutOthers(text, tongue, told, today); if (!kept.trim()) return talked ? "Thank you." : null;
  const plain = tongue === "zh" ? simple(kept.normalize("NFKC")) : bare(kept), list = tongue === "zh" ? ZH : VI;
  const clauses = plain.split(tongue === "zh" ? /[，,。;；\n！!？?]+/ : /(?<!\d)[,;\n]+|,(?!\d)|[.!?]+(?=\s|$)|[;\n!?]+| (?:va|nhung|roi thi) /).map((one) => (one || "").trim()).filter(Boolean).map((one) => piecesOf(one, list, today));
  if (lunar) return lunarIn(clauses, lunar, talked, planned, { today });
  // "I signed for a parcel on the 9th": another matter, in a clause of its own. It says nothing of the move.
  // It has to name a day of its own: beside the day that was told for the move, or without one, it can be meant to put that day right.
  const foreign = (own) => own.some((one) => one.type === "aside") && own.some((one) => one.type === "day" && !told.has(monthDay(one.day, today))) && own.every((one) => ["aside", "fill", "unknown", "when", "unit"].includes(one.type) || (one.type === "event" && one.weak) || (one.type === "day" && !told.has(monthDay(one.day, today))));
  const otherPaper = (own) => own.some((one) => one.type === "unsigned") && own.some((one) => one.type === "aside") && own.every((one) => ["unsigned", "aside", "fill"].includes(one.type));
  if (talked && clauses.length && clauses.every(otherPaper)) return "Thank you.";
  if (talked && clauses.some(foreign) && clauses.every((own) => foreign(own) || !own.some((one) => ["no", "wrong", "sorry", "but", "before", "changed"].includes(one.type)))) { const rest = clauses.filter((own) => !foreign(own)); if (!rest.length) return "Thank you."; clauses.splice(0, clauses.length, ...rest); }
  const pieces = clauses.flat(), any = (type, value) => pieces.some((one) => one.type === type && (!value || one.value === value));
  // Thanks and a greeting say nothing of a day.
  if (pieces.length && pieces.every((one) => one.type === "fill") && /谢|cam on/.test(plain)) return "Thank you.";
  const base = { signs: any("event", "sign"), moves: any("event", "move"), dated: any("day") || any("event") || talked, today, planned, papers: any("aside") || papers,
    // "I am not Korean, I have the card": who somebody is says more than who they are not.
    named: clauses.some((own) => own.some((one, i) => one.type === "status" && own.slice(0, i).findLast((other) => other.type !== "fill")?.type !== "no")) }, out = []; let strong = false, lead = false;
  for (const [i, own] of clauses.entries()) {
    // "Not 2026, it is 2025."
    const next = clauses[i + 1], year = (one) => one?.find((piece) => piece.type === "year")?.value, only = (one, ...types) => one?.every((piece) => ["fill", "year", "but", ...types].includes(piece.type));
    if (year(own) && year(next) && only(own, "no") && own.some((one) => one.type === "no") && only(next)) { out.push(`Not ${year(own)} but ${year(next)}.`); strong = true; clauses.splice(i + 1, 1); continue; }
    const later = clauses.slice(i + 1).some((next) => next.some((one) => ["event", "day", "unsigned"].includes(one.type))), made = clauseInEnglish(own, { ...base, lead, more: later });
    strong ||= made.strong || (talked && ["wrong", "swap", "both", "no", "year", "shift", "loose"].some((type) => own.some((one) => one.type === type)));
    if (made.leads && later) { lead = true; continue; } lead = false; out.push(...made.out);
  }
  // What is told of a parcel or a job is no answer of ours, and "signed" or "carried" beside unknown words is nobody's lease.
  const real = clauses.flat().some((one) => (one.type === "event" && !one.weak) || ["status", "home", "plan", "report", "pending", "visitor"].includes(one.type));
  // Signed, and no word of a home anywhere: it can be any paper.
  if (!talked && !real && any("event", "sign") && !any("event", "move") && (any("unknown") || any("aside") || !clauses.flat().some((one) => /合同|合约|租约|签约|hop dong|\bhd\b/.test(one.said || "")))) return null;
  if (!real && (any("aside") || (!talked && any("event") && any("unknown")))) return talked ? `${UNKNOWN}.` : null;
  // "I moved, how is the water bill settled": the move is named in passing, and the question is about another thing.
  if (!talked && any("unknown") && !["day", "piece", "year", "status", "home", "plan", "report", "pending", "visitor", "shift", "loose", "odd"].some((type) => any(type))) return null;
  return strong ? [...new Set(out)].join(" ") || null : null;
}

/** A message that hangs on the lunar calendar. Its days are taken out, the event stays, and the page asks. `when`: the lunar word stands in it, or before or after it. */
function lunarIn(clauses, when, talked, planned, { today }) {
  const pieces = clauses.flat(), any = (type, value) => pieces.some((one) => one.type === type && (!value || one.value === value)), signs = any("event", "sign"), moves = any("event", "move");
  const said = clauses.map((own) => clauseInEnglish(own.filter((one) => ["status", "home", "plan", "pending", "visitor", "unit", "city", "fill", "no"].includes(one.type)), { today, planned, named: true, dated: false }).out).flat().filter((one) => !/^(?:No, that|The date)/.test(one));
  if (!signs && !moves && !talked && !any("report")) return said.join(" ") || null;
  const what = [signs && "signed the lease", moves && "moved"].filter(Boolean).join(" and ");
  return [...new Set([...said, what ? `I ${what} on ${UNKNOWN}.` : "No, that is not right.", ...(when === "before" || any("plan") ? [] : [signs && moves ? "When must I report my move and the lease?" : signs ? "When must I report the lease?" : "When must I report my move?"])])].join(" ");
}

const PAGE_LANGUAGE = () => globalThis.document?.documentElement?.lang || "";
/** The language of each message. One without words of its own, as "5/12", belongs to the last of these two that was written: there it means another day. */
export function tonguesOf(messages) {
  let last = isTongue(PAGE_LANGUAGE()) ? PAGE_LANGUAGE().slice(0, 2) : "", ours = last;
  return messages.map((text) => {
    const own = tongueOf(text); if (own) { ours = last = own; return own; }
    if ((text.match(/\p{L}/gu) || []).length < 3) return ours;
    // "Am lich nhe": short words without marks, and none of them English.
    if (last === "vi" && !/[가-힣]/.test(text) && !KANA.test(text) && !WEST.test(bare(text)) && !buttonOf(text)) { WEST.lastIndex = 0; return last; }
    WEST.lastIndex = 0; last = ""; return "";
  });
}
const plainOf = (text, tongue) => (tongue === "zh" ? simple(text.normalize("NFKC")) : bare(text)), typedOf = (text, tongue) => (tongue === "zh" ? simple(text.normalize("NFKC")) : text.normalize("NFC").toLowerCase());
/** "December 20" for each way to write that day. */
const monthDay = (day, today) => { const iso = day === "today" ? today : day === "yesterday" ? today - DAY : day === "tomorrow" ? today + DAY : /^\d/.test(day) ? Date.parse(day) : 0; if (!iso) return day.replace(/,.*/, ""); const date = new Date(iso); return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`; };
const daysIn = (text, tongue, today) => piecesOf(plainOf(text, tongue), tongue === "zh" ? ZH : VI, today).filter((one) => one.type === "day").map((one) => monthDay(one.day, today));
/** The days that each message of the chat finds told before it. */
const toldBefore = (messages, tongues, today) => { const told = new Set(); return messages.map((text, i) => { const before = new Set(told), english = buttonOf(text) || (tongues[i] ? "" : text); for (const day of tongues[i] && !english ? daysIn(text, tongues[i], today) : [...english.matchAll(/\b([A-Z][a-z]{2,8} \d{1,2})\b/g)].map((one) => one[1])) told.add(day); return before; }); };
/** The text without the clauses that give another thing its lunar day or its day: "my birthday is lunar 12/5". */
function withoutOthers(text, tongue, told, today) {
  return text.normalize("NFC").split(/([，,。;；\n！!？?]+|\. )/).filter((part) => { const plain = plainOf(part, tongue); return !(!daysIn(part, tongue, today).some((day) => told.has(day)) && namesOther(part, tongue) && (CALENDAR[tongue].test(typedOf(part, tongue)) || /\d|[一二三四五六七八九十]月/.test(plain))); }).join("");
}
/** For each message "word" when it speaks of the lunar calendar, "after" or "before" when another one of the chat does and it names a day, or "". */
function lunarOf(messages, tongues, today) {
  const told = toldBefore(messages, tongues, today), own = messages.map((text, i) => (tongues[i] && !buttonOf(text) ? withoutOthers(text, tongues[i], told[i], today) : "")), piecesIn = (i) => piecesOf(plainOf(own[i], tongues[i]), tongues[i] === "zh" ? ZH : VI, today);
  const word = own.map((text, i) => { if (!text) return false; const typed = typedOf(text, tongues[i]); return CALENDAR[tongues[i]].test(typed) || (FEAST[tongues[i]].test(typed) && (piecesIn(i).some((one) => one.type === "event") || piecesIn(i).length < 5 && !/快乐|恭喜|chuc|vui/.test(plainOf(text, tongues[i])))); });
  const last = word.lastIndexOf(true), first = word.indexOf(true);
  return own.map((text, i) => (word[i] ? "word" : last < 0 || !text || SOLAR[tongues[i]].test(plainOf(text, tongues[i])) || !piecesIn(i).some((piece) => ["day", "piece", "odd"].includes(piece.type)) ? "" : i > first ? "after" : "before"));
}
/** Whether the chat still waits for a day of the common calendar after a lunar one. */
export function waitsForSolar(messages, today) {
  const tongues = tonguesOf(messages), lunar = lunarOf(messages, tongues, today); return !!lunar.at(-1) || lunar.includes("word") && !messages.slice(lunar.lastIndexOf("word") + 1).some((text) => /\b20\d\d\b/.test(buttonOf(text) || (tongueOf(text) ? "" : text)));
}
/** The messages of a chat as the readers get them: what stands in Chinese or Vietnamese as English, all others as they were typed. */
export function heard(messages, today) {
  let talked = false, planned = false; const tongues = tonguesOf(messages), lunar = lunarOf(messages, tongues, today), told = toldBefore(messages, tongues, today);
  // Another contract that is named anywhere in the chat: "the contract" alone can be that one.
  const papers = messages.some((text, i) => tongues[i] && !buttonOf(text) && piecesOf(plainOf(text, tongues[i]), tongues[i] === "zh" ? ZH : VI, today).some((one) => one.type === "aside" && /合同|合约|hop dong|\bhd\b/.test(one.said || "")));
  return messages.map((text, i) => { const english = buttonOf(text) || inEnglish(text, today, talked, planned, tongues[i], lunar[i], told[i], papers); if (english) talked = true; if (!english || /\bMake my/.test(english)) planned = true; return english || text; });
}
/** The language to answer in: "zh-Hans", "zh-Hant", "vi", or "" for those that the page writes itself. */
export function answerTongue(messages) {
  const last = tonguesOf(messages).at(-1); return last === "zh" ? chineseOf(messages.some(isTraditional)) : last || "";
}
