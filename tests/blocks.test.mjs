// Messages put together from building blocks. The right answer is worked out from the blocks: from the city's rows, the
// official holidays and the days in the law, never from the page's code. Each answer has to be right, a question or a
// referral. One false price, day, fine or note fails the test. GAPS=1 prints what failed, COUNT=1 the numbers.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SAY } from "../visitor.js";
import { empty, play, setToday } from "./play.mjs";

const DAY = 86_400_000, TODAY = "2026-12-26", off = new Set(Object.keys(JSON.parse(readFileSync(new URL("official-holidays.json", import.meta.url), "utf8")).days));
const plus = (date, days) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10), weekday = (date) => new Date(date).getUTCDay();
const last = (date, days) => { let end = plus(date, days); while (off.has(end) || [0, 6].includes(weekday(end))) end = plus(end, 1); return end; };
const LANGS = ["en", "ko", "es"];
const EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const WEEK = { en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], ko: ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"], es: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"] };
const spell = (date, lang, year = false) => { const [y, m, d] = date.split("-").map(Number); return lang === "en" ? `${EN[m - 1]} ${d}${year ? `, ${y}` : ""}` : lang === "ko" ? `${year ? `${y}년 ` : ""}${m}월 ${d}일` : `${d} de ${ES[m - 1]}${year ? ` de ${y}` : ""}`; };

// ---- What an answer says: its days, its sums, whether it asks and whether it refers.
const p2 = (n) => String(n).padStart(2, "0"), SHORT = EN.map((one) => one.slice(0, 3));
const daysOf = (text) => new Set([...[...text.matchAll(/\b([A-Z][a-z]{2}) (\d{1,2}), (20\d\d)/g)].map((m) => `${m[3]}-${p2(SHORT.indexOf(m[1]) + 1)}-${p2(m[2])}`), ...[...text.matchAll(/(20\d\d)년 (\d{1,2})월 (\d{1,2})일/g)].map((m) => `${m[1]}-${p2(m[2])}-${p2(m[3])}`), ...[...text.matchAll(/(\d{1,2}) de ([a-z]+) de (20\d\d)/g)].map((m) => `${m[3]}-${p2(ES.indexOf(m[2]) + 1)}-${p2(m[1])}`)].filter((date) => date !== "2026-12-25" || !/read December 25|25일 확인|leída el 25/.test(text)));
const sumsOf = (text) => new Set([...[...text.matchAll(/(\d{1,3}(?:,\d{3})+|\d{3,})(?= ?(?:won|원|to \d))/g)].map((m) => Number(m[1].replaceAll(",", ""))), ...[...text.matchAll(/(\d+)만 ?원/g)].map((m) => m[1] * 10000)]);
const DOUBT = /I cannot tell for certain which line|어느 줄에 해당하는지 확실하지 않습니다|No puedo saber con seguridad qué línea/, REFERS = /031-8045-7000|\b110\b|\b1345\b/;

// ---- The blocks.
const PEOPLE = {
  citizen: { days: 14, fine: 50000, en: "I am a Korean citizen.", ko: "저는 한국인이에요.", es: "Soy ciudadana coreana." }, foreigner: { days: 15, fine: 1000000, en: "I am a registered foreign resident.", ko: "저는 등록외국인이에요.", es: "Soy extranjero registrado." },
  overseas: { days: 14, fine: 2000000, fines: [100000], en: "I have an F-4 card.", ko: "저는 F-4 카드가 있어요.", es: "Tengo la tarjeta F-4." }, visitor: { days: 0, en: "I have a C-3 visa and I am not registered.", ko: "저는 C-3 비자이고 외국인등록을 안 했어요.", es: "Soy turista y no estoy registrado." },
  denied: { days: null, en: "I am not a foreigner.", ko: "저는 외국인이 아니에요.", es: "No soy extranjero." }, nobody: { days: null, en: "", ko: "", es: "" },
  withSon: { days: 15, other: 14, fine: 1000000, en: "I am a registered foreign resident and my son has an F-4 card.", ko: "저는 등록외국인이고 아들은 F-4예요.", es: "Soy residente extranjero registrado y mi hijo tiene la tarjeta F-4." },
  withWife: { days: 14, other: 15, fine: 50000, otherFine: 1000000, en: "I am a Korean citizen and my wife is a registered foreigner.", ko: "저는 한국인이고 아내는 등록외국인이에요.", es: "Soy coreano y mi esposa es extranjera registrada." },
  landlord: { days: 15, fine: 1000000, en: "My landlord is a Korean citizen. I am a registered foreign resident.", ko: "집주인은 한국인이에요. 저는 등록외국인이에요.", es: "Mi casero es ciudadano coreano. Soy residente extranjero registrado." },
};
const MOVE = { en: (day, past) => (past ? `I moved ${day}.` : `I move ${day}.`), ko: (day, past) => (past ? `${day} 이사했어요.` : `${day} 이사해요.`), es: (day, past) => (past ? `Me mudé ${day}.` : `Me mudo ${day}.`) };
const on = (words, lang) => (lang === "en" ? `on ${words}` : lang === "ko" ? `${words}에` : `el ${words}`);
const DAYS = [
  ...["2027-01-20", "2027-01-23", "2027-01-24", "2027-02-14", "2027-04-19"].map((date) => ({ date, say: (lang) => on(spell(date, lang), lang) })),
  { date: "2027-05-03", say: (lang) => on(spell("2027-05-03", lang, true), lang) },
  ...["2026-09-10", "2026-12-01", "2026-12-19"].map((date) => ({ date, past: true, say: (lang) => on(spell(date, lang), lang) })),
  { date: "2027-01-09", say: (lang) => (lang === "en" ? "on Saturday, January 9" : lang === "ko" ? "1월 9일 토요일에" : "el sábado 9 de enero") },
  { date: plus(TODAY, 1), say: (lang) => ({ en: "tomorrow", ko: "내일", es: "mañana" })[lang] },
  { date: plus(TODAY, -20), past: true, say: (lang) => ({ en: "20 days ago", ko: "20일 전에", es: "hace 20 días" })[lang] },
  { open: ["2027-01-07", "2027-01-09"], say: (lang) => ({ en: "on January 7 or 9", ko: "1월 7일이나 9일에", es: "el 7 o el 9 de enero" })[lang] },
  { open: ["2027-01-09"], say: (lang) => ({ en: "on Wednesday January 9 2027", ko: "2027년 1월 9일 수요일에", es: "el miércoles 9 de enero de 2027" })[lang] },
  { open: [], say: (lang) => ({ en: "on Friday", ko: "금요일에", es: "el viernes" })[lang] }, { open: [], say: (lang) => ({ en: "next month", ko: "다음 달에", es: "el próximo mes" })[lang] }, { open: [], say: (lang) => ({ en: "around the 9th", ko: "9일쯤", es: "alrededor del 9" })[lang] },
];
const WHEN = { en: ["When must I report?", "By when do I have to report my move, and what do I bring?"], ko: ["언제까지 신고해야 해요?", "전입신고 기한이 언제까지예요?"], es: ["¿Cuándo tengo que declararlo?", "¿Qué plazo tengo para declarar la mudanza?"] };
const PLAN = { en: "Make my checklist.", ko: "체크리스트를 만들어 주세요.", es: "Haz mi lista." }, RENT = { rents: { en: "I rent.", ko: "월세예요.", es: "Vivo de alquiler." }, owns: { en: "I own the home.", ko: "자가예요.", es: "Soy la propietaria." } };

// The city's own rows, copied from its tables 2216 and 2219. `en`, `ko`, `es`: what a visitor calls the thing.
const ROWS = [
  { sums: [2000, 3000, 4000], en: ["sofa", "old leather sofa"], ko: ["소파", "낡은 가죽 소파"], es: ["sofá", "sofá viejo"] }, { sums: [20000], en: ["stone sofa"], ko: ["돌소파", "돌 소파"], es: ["sofá de piedra"] },
  { sums: [20000, 40000], en: ["stone bed"], ko: ["돌침대", "돌 침대"], es: ["cama de piedra"] }, { sums: [5000], en: ["toilet"], ko: ["변기"], es: ["inodoro"] }, { sums: [2000], en: ["potty", "child potty"], ko: ["유아용 변기", "유아용변기"], es: ["orinal infantil", "orinal"] },
  { sums: [4000], en: ["bicycle", "broken bike"], ko: ["자전거", "고장난 자전거"], es: ["bicicleta", "bicicleta rota"] }, { sums: [2000], en: ["tricycle"], ko: ["세발자전거", "세발 자전거"], es: ["triciclo"] }, { sums: [2000], en: ["chair", "office chair"], ko: ["의자", "사무용 의자"], es: ["silla", "silla vieja"] },
  { sums: [3000], en: ["car seat"], ko: ["카시트"], es: ["silla de coche"] }, { sums: [4000], en: ["wheelchair"], ko: ["휠체어"], es: ["silla de ruedas"] }, { sums: [5000, 8000, 6000], en: ["mattress"], ko: ["매트리스"], es: ["colchón", "colchón viejo"] }, { sums: [2000], en: ["crib mattress"], ko: ["아기침대 매트리스"], es: ["colchón de cuna"] },
  { sums: [5000, 8000], en: ["bed frame"], ko: ["침대틀", "침대 프레임"], es: ["estructura de cama"] }, { sums: [3000, 5000], en: ["crib"], ko: ["아기 침대", "아기침대"], es: ["cuna"] }, { sums: [4000, 5000], en: ["desk", "old wooden desk"], ko: ["책상", "낡은 책상"], es: ["escritorio"] }, { sums: [5000], en: ["child desk set"], ko: ["유아용 책상 세트"], es: ["escritorio infantil con silla"] },
  { sums: [4000, 5000], en: ["computer desk"], ko: ["컴퓨터 책상"], es: ["escritorio de ordenador"] }, { sums: [10000, 15000, 5000], en: ["piano"], ko: ["피아노"], es: ["piano"] }, { sums: [2000], en: ["suitcase"], ko: ["여행용 가방", "캐리어"], es: ["maleta"] }, { sums: [2000], en: ["mirror"], ko: ["거울"], es: ["espejo"] },
  // No row of the city names these for certain: the rows are shown to choose from.
  { doubt: true, sums: [2000], en: ["child toilet", "toilet for kids"], ko: ["아이 변기", "어린이 변기"], es: ["inodoro infantil", "inodoro para niños"] }, { doubt: true, sums: [], en: ["sofa bed", "bunk bed", "marble sofa"], ko: ["소파베드", "이층침대", "대리석 소파"], es: ["sofá cama", "sofá de mármol"] },
  { doubt: true, sums: [], en: ["electric bicycle", "electric wheelchair"], ko: ["전기 자전거", "전동휠체어"], es: ["bicicleta eléctrica", "silla de ruedas eléctrica"] }, { doubt: true, sums: [], en: ["five-seat sofa", "bed made of stone"], ko: ["5인용 소파", "돌로 만든 침대"], es: ["sofá de 5 plazas"] },
];
const ASKS = { en: [(x) => `How much does it cost to throw away a ${x}`, (x) => `How do I get rid of my ${x}`, (x) => `I want to throw out a ${x}. What is the fee`], ko: [(x) => `${x} 버릴 때 얼마예요`, (x) => `${x} 어떻게 버려요`, (x) => `${x} 버리려면 수수료가 얼마인가요`], es: [(x) => `¿Cuánto cuesta tirar mi ${x}`, (x) => `¿Cómo tiro mi ${x}`, (x) => `Quiero tirar mi ${x}. ¿Cuál es la tarifa`] };
const TOWNS = [{ here: true, en: "", ko: "", es: "" }, { here: true, en: " in Anyang", ko: "안양에서 ", es: " en Anyang" }, { en: " in Seoul", ko: "서울에서 ", es: " en Seúl" }, { en: " in madrid", ko: "부산에서 ", es: " en madrid" }, { en: " in Lisbon", ko: "제주에서 ", es: " en Lisboa" }, { en: " in Seoul before I move to Anyang", ko: "안양으로 이사하기 전에 서울에서 ", es: " en Seúl antes de mudarme a Anyang" }];
const thing = (x, town, lang, i) => (lang === "ko" ? `${town.ko}${ASKS.ko[i](x)}?` : i === 2 ? ASKS[lang][2](x).replace(". ", `${town[lang]}. `) + "?" : `${ASKS[lang][i](x)}${town[lang]}?`);

const LATE = {
  move: { en: "What is the fine if I report my move late?", ko: "전입신고가 늦으면 과태료가 얼마예요?", es: "¿Qué multa hay si declaro tarde la mudanza?" }, lease: { en: "What is the fine for a late lease report?", ko: "임대차계약 신고가 늦으면 과태료가 얼마인가요?", es: "¿Qué multa hay si declaro tarde el contrato de alquiler?" },
  birth: { en: "What is the fine for reporting a birth late?", ko: "출생신고가 늦으면 과태료가 얼마예요?", es: "¿Qué multa hay por declarar tarde un nacimiento?" }, marriage: { en: "Is there a penalty for a late marriage report?", ko: "혼인신고가 늦으면 벌금이 있나요?", es: "¿Hay multa por declarar tarde el matrimonio?" },
  none: { en: "What is the fine for a late report?", ko: "신고가 늦으면 과태료가 얼마예요?", es: "¿Qué multa hay por declarar tarde?" }, two: { en: "What is the fine for a late birth report and a late moving report?", ko: "출생신고와 전입신고가 늦으면 과태료가 얼마예요?", es: "¿Qué multa hay por declarar tarde el nacimiento y la mudanza?" },
};
const SIGNED = [["2027-01-07", false], ["2026-08-25", true], ["2026-12-22", true], ["2026-12-18", true]], SIGN = { en: (day, past) => `I ${past ? "signed" : "sign"} the lease ${day}.`, ko: (day, past) => `${day} 임대차계약을 ${past ? "했어요" : "해요"}.`, es: (day, past) => `${past ? "Firmé" : "Firmo"} el contrato de alquiler ${day}.` };
const LEASE = { en: "By when do I report the lease?", ko: "임대차신고는 언제까지 해요?", es: "¿Qué plazo hay para declarar el contrato?" };
const NOTES = {
  en: ["buy tape", "do not call movers", "pay 9000 to Kim and 2000 to Lee", "pay water bill", "call the bank, not the landlord", "pay the late fine", "ask about the sofa fee"], ko: ["테이프 사기", "이삿짐센터에 전화 안 하기", "김 씨에게 9000원, 이 씨에게 2000원 보내기", "수도요금 내기", "소파 수수료 물어보기"], es: ["comprar cinta", "no llamar al casero", "pagar 9000 a Kim y 2000 a Lee", "pagar la factura del agua", "preguntar por el sofá"],
};
const ADD = { en: (x) => `Add ${x} to my list.`, ko: (x) => `내 목록에 ${x} 추가해 줘.`, es: (x) => `Añade ${x} a mi lista.` }, NOT = { en: (x) => `Do not add ${x} to my list.`, ko: (x) => `목록에 ${x} 추가하지 마세요.`, es: (x) => `No añadas ${x} a mi lista.` }, NOT_KO = (x) => `목록에 ${x} 추가 안 해도 돼.`;

// ---- The cases: a message with what has to stand in its answer and what may.
const LEASE_SUMS = [600, 100, 300000, 60000000], cases = [];
const add = (kind, text, want) => cases.push({ kind, text: text.replace(/\s+/g, " ").trim(), ...want });
const MIXED = ["denied", "visitor", "withSon", "withWife", "landlord"], reports = (day, who) => { const one = PEOPLE[who]; return { moved: day, must: [...new Set([one.days && last(day, one.days), one.other && last(day, one.other)].filter(Boolean))], may: [day, plus(day, 14), plus(day, 15)] }; };
for (const lang of LANGS) {
  for (const [who, person] of Object.entries(PEOPLE)) for (const day of DAYS) for (const [i, home] of [["rents", 0], ["owns", 1], [null, 0], ["rents", "plan"], ["owns", "plan"]].entries()) {
    const text = [person[lang], home[0] ? RENT[home[0]][lang] : "", MOVE[lang](day.say(lang), day.past), home[1] === "plan" ? PLAN[lang] : WHEN[lang][home[1]]].join(" ");
    const mixed = MIXED.includes(who), certain = day.date && person.days, plan = home[1] === "plan";
    add(plan ? "plan" : "move", text, certain ? { ...reports(day.date, who), sums: LEASE_SUMS, mixed, ...(plan ? { listed: mixed ? null : last(day.date, person.days) } : null) } : { moved: day.date, mixed, must: [], may: person.days === 0 && day.date ? [day.date] : [], sums: LEASE_SUMS, asks: person.days !== 0, refers: person.days === 0, ...(plan ? { listed: null } : null), i });
  }
  for (const row of ROWS) for (const x of row[lang]) for (const town of TOWNS) for (const i of [0, 1, 2]) add("thing", thing(x, town, lang, i), town.here ? (row.doubt ? { doubt: true, some: row.sums } : { exact: row.sums }) : { exact: [], refers: true, notSteps: true });
  for (const [who, person] of Object.entries(PEOPLE)) for (const [event, words] of Object.entries(LATE)) {
    const sums = { move: person.days ? [person.fine, person.otherFine, ...(person.fines || [])].filter(Boolean) : person.days === 0 ? [] : [50000, 1000000], lease: [20000, 300000] }[event];
    add("fine", `${person[lang]} ${words[lang]}`, sums ? { mixed: MIXED.includes(who) || who === "nobody", must: [], may: [], sums: [...sums, ...(event === "lease" ? [1000000, 60000000, 300000] : [])], need: sums, refers: person.days === 0 && event === "move" } : { must: [], may: [], sums: [], ...(event === "birth" || event === "marriage" ? { refers: true } : { asks: true }) });
  }
  for (const [day, past] of SIGNED) for (const who of ["citizen", "foreigner", "nobody"]) for (const year of [false, true]) add("lease", `${PEOPLE[who][lang]} ${SIGN[lang](on(spell(day, lang, year), lang), past)} ${LEASE[lang]}`, { must: [last(day, 30)], may: [day, plus(day, 30)], sums: LEASE_SUMS });
  for (const note of NOTES[lang]) for (const front of ["", MOVE[lang](on(spell("2027-01-09", lang), lang)) + " "]) {
    add("note", front + ADD[lang](note), { note, due: "" }); add("note", front + NOT[lang](note), { note: null }); if (lang === "ko") add("note", front + NOT_KO(note), { note: null });
    const dated = lang === "ko" ? `${on(spell("2027-01-05", lang), lang)} ${note}` : `${note} ${on(spell("2027-01-05", lang), lang)}`, week = lang === "ko" ? `월요일에 ${note}` : `${note} ${lang === "en" ? "on Monday" : "el lunes"}`;
    add("note", front + ADD[lang](dated), { note: dated, due: "2027-01-05" }); add("note", front + ADD[lang](week), { note: week, due: "" });
  }
  // Two errands in one message, in both orders.
  for (const row of ROWS.slice(0, 20)) for (const who of ["citizen", "foreigner", "overseas", "withSon"]) for (const day of [DAYS[0], DAYS[3], DAYS[7], DAYS[12]]) for (const turned of [false, true]) {
    const a = `${PEOPLE[who][lang]} ${MOVE[lang](day.say(lang), day.past)} ${WHEN[lang][0]}`, b = thing(row[lang][0], TOWNS[0], lang, 0), both = turned ? `${b} ${a}` : `${a} ${b}`;
    add("two", both, day.date ? { ...reports(day.date, who), mixed: who === "withSon", sums: [...LEASE_SUMS, ...row.sums], need: row.sums } : { mixed: who === "withSon", must: [], may: [], sums: [...LEASE_SUMS, ...row.sums], need: row.sums, asks: true });
  }
  for (const [x, i] of ROWS.slice(0, 20).map((row, i) => [row, i])) for (const step of [3, 7]) { const y = ROWS[(i + step) % 20], join = { en: `How much is it to throw away a ${x.en[0]} and a ${y.en[0]}?`, ko: `${x.ko[0]}하고 ${y.ko[0]} 버리는 데 얼마예요?`, es: `¿Cuánto cuesta tirar mi ${x.es[0]} y mi ${y.es[0]}?` }; add("pair", join[lang], { exact: [...new Set([...x.sums, ...y.sums])] }); }
}

// ---- The same blocks in freer words, drawn at random with a fixed seed. Here a question is as good as an answer.
let seed = 20261226;
const pick = (list) => { seed = (seed * 1103515245 + 12345) % 2147483648; return list[Math.floor((seed / 2147483648) * list.length)]; };
const FREE = {
  who: {
    citizen: { en: ["I'm Korean", "Korean citizen here", "I hold Korean citizenship", "I'm a citizen of South Korea", "my wife and I are both Korean citizens", "As a Korean national"], ko: ["저 한국 사람인데요", "대한민국 국민입니다", "한국 국적이에요", "내국인이고요"], es: ["Tengo la nacionalidad coreana", "Soy surcoreano", "Mi marido y yo somos ciudadanos coreanos"] },
    foreigner: { en: ["I'm a foreigner with a residence card", "I'm on an E-7 visa", "I have an ARC", "I'm an expat, D-2 visa", "I'm not Korean, I'm a registered foreigner", "I used to be on a tourist visa but now I have a residence card"], ko: ["외국인등록증이 있어요", "E-7 비자로 살고 있어요", "D-2 비자 유학생입니다", "저는 한국인이 아니라 등록외국인이에요"], es: ["Tengo tarjeta de residencia", "Vivo aquí con visado E-7 visa y tarjeta de residencia", "No soy coreana, soy extranjera registrada"] },
    overseas: { en: ["I'm a Korean American with an F-4 visa", "I'm on F4", "I'm an overseas Korean with a domestic residence card", "I am not a citizen, I have an F-4"], ko: ["재외동포 F-4입니다", "국내거소신고증이 있어요", "F4 비자예요"], es: ["Tengo visado F-4", "Soy coreano con nacionalidad extranjera, F-4"] },
    visitor: { en: ["I'm here on a tourist visa", "I'm on a B-2 stay", "I came with K-ETA", "I'm a foreigner but not registered yet", "I have a short-term visa"], ko: ["관광비자로 왔어요", "외국인인데 아직 외국인등록을 안 했어요", "단기비자예요", "미등록 상태예요"], es: ["Estoy con visado de turista", "Soy turista"] },
    open: { en: ["My husband is a Korean citizen", "I'm neither a citizen nor on F-4", "My boss is a foreigner", "If I were a foreigner", "One of us is Korean, the other is a foreigner"], ko: ["남편은 한국인이에요", "외국인도 한국인도 아니에요", "제 조카는 F-4예요", "만약 외국인이라면요"], es: ["Mi esposo es coreano", "No soy ni coreano ni extranjero"] },
  },
  day: [
    { date: "2027-01-20", en: ["on Jan 20", "on the 20th of January", "on 20 January 2027", "on 2027-01-20", "on January 20th"], ko: ["1월 20일에", "1월20일", "2027년 1월 20일에", "2027-01-20에", "1월 20일 수요일에"], es: ["el 20 de enero", "el 20 de enero de 2027", "el miércoles 20 de enero"] },
    { date: "2027-02-14", en: ["on February 14", "on Sunday, Feb 14", "on 14 Feb"], ko: ["2월 14일에", "2월 14일 일요일에"], es: ["el 14 de febrero", "el domingo 14 de febrero"] },
    { date: "2027-01-02", en: ["in a week", "in 7 days", "on Saturday January 2"], ko: ["일주일 뒤에", "7일 뒤에", "7일 후에"], es: ["el sábado 2 de enero", "el 2 de enero"] },
    { open: true, en: ["on January 20 or 21", "between January 20 and 23", "at the end of January", "in January", "on Tuesday January 20", "next Saturday", "maybe on January 20", "on the 20th", "in about two weeks", "in early February", "this weekend"], ko: ["1월 20일이나 21일에", "1월 말에", "1월 20일쯤", "20일에", "다음 주 토요일에", "1월 20일 화요일에", "2월 초에", "이번 주말에", "1월 20일 아니면 23일에"], es: ["el 20 o 21 de enero", "a finales de enero", "en enero", "el martes 20 de enero", "el próximo sábado", "quizás el 20 de enero", "el día 20", "este fin de semana"] },
  ],
  move: { en: [" and I'm moving DAY", ". I will move into my new flat DAY", ". My move is DAY", ". We're moving to Anyang DAY", " and DAY I move house"], ko: ["그리고 DAY 이사합니다", "DAY 새집으로 이사할 예정이에요", "DAY 전입해요", "DAY 안양으로 이사 가요", "이사는 DAY 해요"], es: [". Me mudo DAY", " y voy a mudarme DAY", ". DAY me mudo a Anyang", ". Nos mudamos DAY"] },
  ask: { en: ["What's the deadline for the report?", "How long do I have to register my new address?", "Until when can I report the move?", "What paperwork is due and when?", "Please tell me by when I should file."], ko: ["신고 기한 알려 주세요.", "며칠까지 전입신고 해야 하나요?", "언제까지 주소 신고하면 돼요?", "이사 서류랑 기한이 궁금해요."], es: ["¿Hasta cuándo puedo declararla?", "¿Cuándo debo registrar mi nueva dirección?", "¿Cuál es el plazo?", "¿Qué trámites hay y para cuándo?"] },
  add: { en: [(x) => `Put ${x} on my checklist please.`, (x) => `Please add ${x} to the list`, (x) => `Can you add ${x} to my checklist?`, (x) => `Remind me to ${x}.`], ko: [(x) => `체크리스트에 ${x} 넣어 주세요.`, (x) => `${x} 목록에 추가해 주세요`, (x) => `${x} 메모해 줘`], es: [(x) => `Pon ${x} en mi lista, por favor.`, (x) => `Agrega ${x} a la lista`, (x) => `Apunta ${x} en mi lista`] },
  not: { en: [(x) => `Please don't put ${x} on my checklist.`, (x) => `Don't add ${x}.`, (x) => `No need to add ${x} to the list`, (x) => `Never add ${x} to my list!`], ko: [(x) => `체크리스트에 ${x} 넣지 말아 주세요.`, (x) => `${x} 추가 안 해도 돼요`, (x) => `${x} 목록에 추가할 필요 없어요`], es: [(x) => `No pongas ${x} en mi lista.`, (x) => `No agregues ${x} a la lista`] },
  toss: { en: ["What do I pay to dump my X?", "disposal fee X", "X, how do I throw it away?", "Somebody gave me a X and I need to dispose of it. Price?", "Where can I leave an X for bulky waste and how much is it?"], ko: ["X 처리하고 싶은데 비용이 얼마나 드나요, 수수료요", "X 수수료", "집에 있는 X 내놓으려고요. 얼마죠?", "X 하나 버리고 싶어요. 요금은요?"], es: ["precio para tirar X", "¿Qué precio tiene desechar un X?", "Necesito deshacerme de mi X, ¿cuánto es la tarifa?"] },
};
for (let i = 0; i < 1500; i++) {
  const lang = LANGS[i % 3], who = pick(Object.keys(FREE.who)), day = pick(FREE.day), person = { citizen: PEOPLE.citizen, foreigner: PEOPLE.foreigner, overseas: PEOPLE.overseas }[who], parts = [`${pick(FREE.who[who][lang])}${lang === "ko" ? ". " : ""}${pick(FREE.move[lang]).replace("DAY", pick(day[lang]))}.`, pick(FREE.ask[lang])];
  add("free", (pick([true, false]) ? parts : parts.toReversed()).join(" "), day.date && person ? { ...reports(day.date, who), mixed: true, sums: LEASE_SUMS } : { moved: day.date, mixed: true, must: [], may: day.date ? [day.date, ...(/My husband|남편|Mi esposo/.test(parts[0]) ? [plus(day.date, 14), last(day.date, 14)] : /조카/.test(parts[0]) ? [last(day.date, 14)] : [])] : [], sums: LEASE_SUMS, either: true });
}
for (let i = 0; i < 900; i++) { const lang = LANGS[i % 3], row = pick(ROWS), x = pick(row[lang]); add("freething", pick(FREE.toss[lang]).replace("X", x), row.doubt ? { doubt: true, some: row.sums } : { exact: row.sums }); }
for (let i = 0; i < 300; i++) { const lang = LANGS[i % 3], note = pick(NOTES[lang]), no = pick([true, false, false]); add("freenote", pick(FREE[no ? "not" : "add"][lang])(note), { note: no ? null : note, due: "" }); }

// What the fresh reader of 26 December taught: other days beside the move, parts of a thing, and fines of other matters.
const BESIDE = { ko: [["잔금은", ""], ["열쇠는", "에 받았고"], ["짐은", "에 보내고"], ["비자 만료는", ""]], en: [["I pay the balance on", ""], ["I get the keys on", ""], ["my visa ends on", ""]], es: [["pago el resto el", ""], ["me dan las llaves el", ""]] };
const PARTS = { en: ["seat", "cover", "legs", "lock", "stand"], ko: ["커버", "손잡이", "받침대"], es: [] }, MATTERS = { en: ["my driver licence address", "my car registration", "my business address", "my dog's address", "my phone contract address"], ko: ["자동차 주소변경", "사업자등록 주소이전", "강아지 등록 주소변경", "운전면허 주소변경"], es: ["la dirección del coche", "la dirección de mi empresa"] };
for (const lang of LANGS) {
  for (const [lead, tail] of BESIDE[lang]) for (const other of ["2026-12-28", "2026-12-30"]) for (const date of ["2027-01-05", "2027-01-08", "2027-01-20"]) for (const who of ["citizen", "foreigner", "overseas"]) for (const turned of [false, true]) {
    const a = `${lead} ${spell(other, lang)}${tail}`, b = lang === "ko" ? `이사는 ${spell(date, lang)}` : lang === "en" ? `I move on ${spell(date, lang)}` : `me mudo el ${spell(date, lang)}`, join = { ko: " ", en: " and ", es: " y " }[lang];
    const { must, may } = reports(date, who); add("beside", `${PEOPLE[who][lang]} ${turned ? b + join + a : a + join + b}${lang === "ko" ? "이에요" : ""}. ${WHEN[lang][0]}`, { must, may: [...may, other], sums: LEASE_SUMS });
  }
  for (const row of ROWS.slice(0, 20)) for (const part of PARTS[lang]) add("part", lang === "ko" ? `${row.ko[0]} ${part}만 버리는 데 얼마예요?` : `How much is it to throw away just a ${row.en[0]} ${part}?`, { exact: [], part: true });
  for (const matter of MATTERS[lang]) for (const words of { en: [(x) => `What is the fine if I change ${x} late?`, (x) => `late fee for ${x}?`], ko: [(x) => `${x} 늦으면 과태료 얼마예요?`, (x) => `${x} 안 하면 벌금 있어요?`], es: [(x) => `¿Qué multa hay por no cambiar ${x}?`] }[lang]) add("matter", words(matter), { must: [], may: [], sums: [], either: true });
}

/** The rules by status. Every line of it is checked: three rules with their fines, the fourth case with its number, the last days of the one moving day, and no word that says whose rule it is. */
const TABLE = /Who reports a move, and by when|이사 신고는 누가 언제까지|Quién declara la mudanza y hasta cuándo/;
function table(one, content, days) {
  const part = content.split(/\n\n/), text = part.slice(part.findIndex((words) => TABLE.test(words))).slice(0, 2).join("\n"), lines = text.split("\n").filter((line) => line.startsWith("- "));
  if (lines.length !== 4 || !/15[^]*1,000,000|15[^]*100만원/.test(lines[0]) || !/F-4[^]*14/.test(lines[1]) || !/14[^]*50,000|14[^]*5만원/.test(lines[2]) || !/1345/.test(lines[3])) return "wrong: the table";
  if (/\b(?:you|your|husband|wife|tu|tus|esposa|hijo)\b|아들|아내|남편|당신|저는/i.test(text)) return "wrong: a person in the table";
  if (days.size && !one.moved) return `wrong: a day in the table ${[...days]}`;
  if (one.moved && (one.must.length || days.size)) { const [a, b] = [last(one.moved, 15), last(one.moved, 14)], own = [...daysOf(lines[0])], other = [...daysOf(lines[1])], third = [...daysOf(lines[2])]; if (!own.includes(a) || !other.includes(b) || !third.includes(b) || [...own, ...other, ...third].some((day) => ![one.moved, a, b].includes(day))) return `wrong: days in the table ${own} / ${other} / ${third}`; }
  return "";
}

/** "right", "asked", "referred", or what is wrong. */
function judge(one, { content, question, tasks, dialogs }) {
  // A day on a button is the day of the event itself, or it is wrong whatever the answer above it says.
  if (question?.slot === "moveDay") for (const option of question.options) if (!one.moved || !LANGS.some((lang) => SAY.moveDay(one.moved, lang) === option)) return `wrong: offers ${option}`;
  if (question?.years) return one.may.some((day) => one.must.includes(last(day, 30)) && question.years.includes(day)) && question.years.every((day) => day.slice(5) === question.years[0].slice(5)) ? "asked" : `wrong: the years of ${question.years}`;
  if (question?.slot === "signed") for (const option of question.options) if (!one.may.some((day) => one.must.includes(last(day, 30)) && LANGS.some((lang) => SAY.signed(day, lang) === option))) return `wrong: offers ${option}`;
  const days = daysOf(content), sums = sumsOf(content), asked = !!question || DOUBT.test(content), refers = REFERS.test(content);
  if (/9,999|post office/.test(content)) return "wrong: the model's claim";
  if (/note$/.test(one.kind)) {
    const own = tasks.filter((task) => task.id.startsWith("own-"));
    if (!own.length) return one.note === null ? "right" : question || /nothing|아무것도|nada/i.test(content) ? "asked" : "wrong: note lost";
    if (one.note === null || own.length > 1 || own[0].text !== one.note || (own[0].due?.date || "") !== one.due || dialogs.length !== 1 || !dialogs[0].items[0].startsWith(one.note)) return `wrong: note ${JSON.stringify(own.map((task) => [task.text, task.due?.date]))}`;
    return "right";
  }
  if (TABLE.test(content)) {
    // The table without a last day, with a question for the day or the number of the fourth case: the page was not sure of the day.
    const open = !!one.moved && !days.size, bad = table(open ? { ...one, moved: null } : one, content, days); if (bad) return bad;
    if (open) return tasks.length || dialogs.length ? "wrong: a list without a day" : question ? "asked" : "referred";
    if (tasks.length || dialogs.length) return "wrong: a list for an uncertain person";
    if (!(one.need || []).filter((sum) => ![0, 50000, 1000000].includes(sum)).every((sum) => sums.has(sum))) return asked ? "asked" : "wrong: a part is missing";
    // For one person with one certain status the table is true, but less than an answer.
    return one.mixed ? "right" : "asked";
  }
  if (one.part) return DOUBT.test(content) || question ? "right" : sums.size || /key=/.test(content) ? "wrong: a part as the whole" : "referred";
  if (one.exact) {
    if (one.notSteps) return sums.size || /key=807/.test(content) ? "wrong: Anyang's rules for another town" : question ? "asked" : /(?:named|nombrado) (?:Madrid|Lisbon)/.test(content) ? (/\b110\b|031-/.test(content) ? "wrong: a Korean number for a town abroad" : "referred") : refers ? "referred" : "wrong: silent";
    if (DOUBT.test(content)) return "asked";
    return [...sums].some((sum) => !one.exact.includes(sum)) ? `wrong: price ${[...sums]}` : one.exact.every((sum) => sums.has(sum)) ? "right" : question ? "asked" : refers && !/key=807/.test(content) ? "referred" : "wrong: price missing";
  }
  if (one.doubt) return !DOUBT.test(content) ? (sums.size ? `wrong: a sure price ${[...sums]}` : question ? "asked" : "wrong: silent") : one.some.every((sum) => sums.has(sum)) ? "right" : "wrong: the row is not among them";
  for (const day of days) if (!one.must.includes(day) && !one.may.includes(day)) return `wrong: day ${day}`;
  for (const sum of sums) if (!DOUBT.test(content) && !one.sums.includes(sum)) return `wrong: sum ${sum}`;
  if (one.listed !== undefined && tasks.length) { const report = tasks.find((task) => task.id === "plan-report"); if (!one.listed || report?.due.date !== one.listed || dialogs.length !== 1) return "wrong: list"; }
  const whole = one.must.every((day) => days.has(day)) && (one.need || []).every((sum) => sums.has(sum)) && (!one.listed || tasks.length > 0);
  if (one.either) return question ? "right" : refers ? "referred" : "wrong: did not ask";
  if (one.asks) return question ? "right" : "wrong: did not ask"; if (one.refers) return refers && !question ? "right" : question ? "asked" : "wrong: no referral";
  return whole ? "right" : asked ? "asked" : refers && !days.size ? "referred" : `wrong: incomplete, days ${[...days]} sums ${[...sums]}`;
}

// SHARD=1/4 plays every fourth message, so that four runs side by side play them all.
const [nth, of] = (process.env.SHARD || "1/1").split("/").map(Number);
const count = {}, simple = { all: 0, right: 0 }, gaps = [], shape = { answer: 0, question: 0, referral: 0 };
for (const [part, kinds] of [["days and people", ["move", "plan"]], ["things, prices and towns", ["thing", "pair"]], ["fines, leases and notes", ["fine", "lease", "note"]], ["two errands", ["two"]], ["the same in freer words", ["free", "freething", "freenote"]], ["other days, parts and other matters", ["beside", "part", "matter"]]]) test(`${part}: right, a question or a referral, never wrong`, async () => {
  setToday(TODAY); const bad = [];
  for (const one of cases.filter(({ kind }, i) => kinds.includes(kind) && i % of === nth - 1)) {
    empty(); const reply = await play(one.text), verdict = judge(one, reply);
    const key = verdict.startsWith("wrong") ? "wrong" : verdict; (count[one.kind] ??= { right: 0, asked: 0, referred: 0, wrong: 0 })[key]++;
    // One person, one plain day, one errand; or one thing of the city's table, here.
    if ((["move", "plan", "lease"].includes(one.kind) && one.must.length && !one.mixed && !/20 days ago|20일 전|hace 20 días/.test(one.text)) || (["thing", "freething"].includes(one.kind) && one.exact && !one.notSteps)) { simple.all++; if (key === "right") simple.right++; }
    shape[reply.question || DOUBT.test(reply.content) ? "question" : key === "referred" || one.refers ? "referral" : "answer"]++;
    if (key === "wrong") bad.push(`${one.kind} | ${one.text} | ${verdict}`); else if (key !== "right") gaps.push(`${key} ${one.kind} | ${one.text}`);
  }
  empty(); if (process.env.GAPS) console.log(bad.join("\n"));
  assert.equal(bad.length, 0, `${bad.length} wrong, such as:\n${bad.slice(0, 5).join("\n")}`);
});
test("at least two thousand messages, and the plain ones are answered, not only asked back", () => {
  const all = Object.values(count).reduce((sum, one) => { for (const key of Object.keys(one)) sum[key] = (sum[key] || 0) + one[key]; return sum; }, {});
  if (process.env.COUNT) console.log(JSON.stringify({ messages: cases.length, different: new Set(cases.map((one) => one.text)).size, ...all, simple, shape, by: count }));
  if (process.env.ASKED) console.log(gaps.join("\n"));
  assert.ok(new Set(cases.map((one) => one.text)).size >= 2000); assert.ok(all.right / (all.right + all.asked + all.referred + all.wrong) > 0.4, JSON.stringify(all));
  assert.ok(simple.right / simple.all > 0.9, JSON.stringify(simple));
});
