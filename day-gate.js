// When a day may be counted from. The reader in visitor.js knows many ways to say a day; this gate knows few, and only what passes
// both is worked out. A message passes when it holds one plain day, no other number, and no word that is not on the list below.
// The list is a white list: a word it does not know means that the page asks, whatever the word is.

import { HOME_PLACES } from "./data.js";

const MONTHS = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?", MESES = "enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre";
/** The plain ways to write one day. */
const PLAIN_DAY = new RegExp([
  "(?<![\\d-])20[2-3]\\d[01]\\d[0-3]\\d(?![\\d-])", "(?<![\\d.])20\\d\\d ?[-./] ?\\d{1,2} ?[-./] ?\\d{1,2}(?![\\d])\\.?", "(?<!\\d)(?:20\\d\\d년 ?|\\d\\d년 ?|올해 ?|내년 ?)?\\d{1,2}월 ?\\d{1,2}일", "(?<![가-힣])(?:이번 ?달|이달|지난 ?달|다음 ?달) ?\\d{1,2}일", "(?<![\\d./])(?:1[0-2]|0?[1-9])[/.][0-3]?\\d(?![\\d./])",
  "(?<![가-힣])(?:오늘|어제|내일|모레|그저께|그제(?!서))", `\\b(?:${MONTHS})\\.? \\d{1,2}(?:st|nd|rd|th)?(?:,? 20\\d\\d)?\\b`, `\\b\\d{1,2}(?:st|nd|rd|th)?(?: of)? (?:${MONTHS})\\b(?:,? 20\\d\\d\\b)?`, "\\b(?:today|yesterday|tomorrow)\\b",
  `(?<!\\p{L})(?:el )?\\d{1,2} de (?:${MESES})(?: del? 20\\d\\d)?(?!\\p{L})`, "(?<!\\p{L})(?:hoy|ayer|mañana)(?!\\p{L})",
].join("|"), "giu");
/** The day of the week beside its date: "12월 11일(금)", "Friday, December 11". */
const WEEK = [["일", "sun", "domingo"], ["월", "mon", "lunes"], ["화", "tue", "martes"], ["수", "wed", "miércoles"], ["목", "thu", "jueves"], ["금", "fri", "viernes"], ["토", "sat", "sábado"]];
const WEEKDAY = /\(([일월화수목금토])(?:요일)?\)|(?<![가-힣])([일월화수목금토])요일|\b(sun|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?)(?:day)?\b|(?<!\p{L})(domingo|lunes|martes|miércoles|jueves|viernes|sábado)(?!\p{L})/giu;

// ---- The words known to be harmless around a day. Each is a whole word with its endings.
const whole = (list) => new RegExp(`^(?:${list.join("|")})$`, "iu");
const END = "(?:이에요|예요|에요|이예요|입니다|인데요?|이고요?|이며|이|가|을|를|은|는|도|의|요|자|로서|이라|이라서)?", DID = "(?:했어요?|했습니다|했는데요?|했고요?|했음|함|하고요?|해요|합니다|하는데요?|하는|할|한|왔어요?|왔습니다|왔는데요?|왔고요?|왔음|와요|가요|갑니다|가는데요?|들어왔어요|들어가요|들어왔습니다)";
const ASK = "(?:까지|까지예요|까지에요|까지인가요|까지죠|까지요|까지야|까지임|까지입니까|까지인지|까지였나요|예요|에요|인가요|인지|죠|야|요|임|인가|입니까|이에요|이죠|이야|였나요)?";
const KO_EVENT = whole([`(?:이사|입주)(?:일|날)?${DID}`, `전입${DID}`, "(?:이사|입주|전입)(?:일|날|한날|날짜)?(?:은|는|이|가|을|를|일은|날은)?", "이삿날(?:은|이)?"]), KO_SIGN = whole([`(?:계약|서명)(?:일|날|서)?${DID}`, "(?:임대차|전세|월세|전월세)?(?:계약|서명)(?:일|날|서|서는|서에)?(?:은|는|이|가|을|를|일은|날은)?"]);
const KO_REPORT = whole(["(?:전입|이사|임대차|전월세|월세|전세|체류지|거소|거소이전|거소변경|체류지변경|주소변경|주소|변경|이전|계약)?신고(?:는|은|를|도|기한|기한은|기한이|마감|마감일|마감일은|해야|해야해요|하면|하나요|해요|일)?", "(?:기한|마감|마감일|마감날|마감날짜|마감기한|마지막날|최종일|주소변경|체류지변경|거소변경|거소이전|주소이전)(?:은|는|이|을)?(?:요|이에요|예요|인가요|언제예요)?"]);
const KO_WORDS = whole([
  "저|저는|제가|나|나는|저희|저희는|우리|우리는", `(?:대한민국|한국)?(?:국민|국적|사람|인)${END}`, "대한민국|한국", `(?:등록|국내거소|거소|재외)?(?:외국인|동포)(?:등록증|등록)?${END}`, `(?:외국인|국내거소|거소|거소신고|국내거소신고)?(?:등록증|거소증|신고증|카드|증)${END}`, `국내거소|등록|arc|f-?4|f|거소증${END}`,
  "있어요|있고요?|있는데요?|있습니다|있음|영어로|한국어로|가지고|갖고|소지|소지자|소지자예요|보유|보유자", "에|에요|날|날은|날에|일|은|는|이|가|이고요?|이에요|예요|이요|요|입니다|인데요?|이며|일은|자", "날짜|날짜는|날짜가", `언제${ASK}`, `며칠${ASK}`, `몇일${ASK}`, "까지|까지예요|까지인가요|까지요|까지죠|까지야|까지임", "마지막|최종",
  "알려줘요?|알려주세요|알려주실래요|가르쳐줘요?|가르쳐주세요|주세요|줘요?|좀|꼭|해요|해야|해야해요|해야하나요|해야하죠|해야돼요|하나요|하죠|하면|할까요|되나요|돼요|되요|되죠|돼죠|돼|되는지|하는지|합니까|했어요|했습니다|했는데요?|했고요?|한|하는|할|왔어요|왔습니다|왔는데요?|왔고요?|들어왔어요|들어왔습니다|들어가요|들어갑니다|갑니다|가요",
  "안에|이내|이내에|궁금해요|궁금합니다|궁금|문의|질문|부탁드려요|부탁해요|부탁드립니다|안녕하세요|안녕|감사합니다|고마워요|정확히|정확한|계산|계산해|계산해줘요?|계산해주세요|어디서|어디에|어디로|어디|어떻게|무엇|뭐", "안양|안양시|안양으로|안양에|안양시로|만안구|동안구|만안구로|동안구로|새|집|집에|집으로|새집|새집에|새집으로|아파트로|아파트에|아파트|빌라|빌라로|동네로", "자가|자가예요|자가이고요?|자가입니다|월세예요|월세로|월세이고요?|전세예요|전세로|전세이고요?|세입자예요|체크리스트|체크리스트를|체크리스트에|넣어|서류|서류는|준비물|준비물은|목록|목록을|목록에|계획|계획을|만들어|만들어줘요?|만들어주세요|세워줘요?|세워주세요|짜줘요?|짜주세요|정리해줘요?|정리해주세요", "지났나요|지났어요|지난건가요|늦었나요|늦은건가요|늦나요|넘었나요",
  `(?:${HOME_PLACES})(?:동)?(?:으로|로|에)?`, "이사|신고|기한|기한은|기한이|마감|마감일|변경|체류지|거소|이전|임대차|전월세|월세|전세|전입|주택", "그리고|그럼|그러면|네|예|넵",
]);
const EN_EVENT = whole(["moved?", "moving", "moves"]), EN_SIGN = whole(["signed", "sign", "signing"]), EN_REPORT = whole(["report(?:ed|ing|s)?", "deadline", "due", "register", "registration", "declare", "notify"]);
const EN_WORDS = whole(("i i'm im i've we we're we've am are a an the my our me us korean koreans citizen citizens citizenship national south korea foreign foreigner resident residents registered hold holding have has got with card cards residence arc alien f f-4 f4 domestic lease rental rent contract apartment flat home house place room address addresses new here to in into on of and is are was it it's its this that's what what's which when when's where whom who how many long days last final latest exact exactly date day by do does did must should need can could for please tell know say give hello hi hey thanks thank you anyang city must've have's then so change changed own owner homeowner renting renter tenant make create prepare checklist list add it rented paperwork documents bring stamp fixed-date overseas visa now").split(" "));
const ES_EVENT = whole(["mud[eéo]", "mudamos", "mudaré", "mudar(?:me|nos)?", "mudanza"]), ES_SIGN = whole(["firm[eéo]", "firmamos"]), ES_REPORT = whole(["declar(?:o|ar|arlo|arla|amos|ación)", "avis(?:o|ar)", "plazo", "límite"]);
const ES_WORDS = whole(("yo soy somos estoy tengo tenemos coreano coreana coreanos ciudadano ciudadana ciudadanos nacionalidad residente residentes extranjero extranjera registrado registrada tarjeta residencia nacional f f-4 f4 arc me nos el la los las un una de del en a al y mi mis nuestra nuestro hasta cuándo cuando cuál cual es qué que día dia último ultimo fecha para por favor debo debemos hay lo casa piso apartamento nueva nuevo contrato alquiler vivo vivimos dónde donde cómo como propietario propietaria dueño dueña haz hazme crea prepara lista cuántos cuantos días dias hola gracias anyang corea sur aquí dime decir").split(" "));

const languageOf = (text) => (/[가-힣]/.test(text) ? "ko" : /[¿¡ñáéíóú]|\b(?:soy|tengo|mudo|firmo|para|hasta)\b/i.test(text) ? "es" : "en");
const LISTS = { ko: [KO_WORDS, KO_EVENT, KO_SIGN, KO_REPORT], en: [EN_WORDS, EN_EVENT, EN_SIGN, EN_REPORT], es: [ES_WORDS, ES_EVENT, ES_SIGN, ES_REPORT] };
const tokens = (text) => [...text.matchAll(/[\p{L}\p{N}\u0001]+(?:['’-][\p{L}\p{N}]+)*/gu)].map((match) => ({ word: match[0].replace(/’/g, "'"), at: match.index, end: match.index + match[0].length }));

/** The plain days of a text, blanked to one mark each. */
function plainDays(text) {
  const days = [], left = text.normalize("NFC").replace(PLAIN_DAY, (hit) => { days.push(hit.toLowerCase().replace(/\s/g, "")); return ` \u0001${" ".repeat(Math.max(0, hit.length - 2))}`.slice(0, Math.max(2, hit.length)); });
  return { days, left };
}
/** Whether every word of a text that names no day is known. */
export const allHarmless = (text) => { const { days, left } = plainDays(text), lists = LISTS[languageOf(text)]; return !days.length && !/\d/.test(left.replace(/f-?4/gi, "")) && tokens(left).every(({ word }) => lists.some((one) => one.test(word))); };

/**
 * Whether `date`, the one day the reader found, may be counted from. `role`: "move" or "sign". `bare`: the message answers our own
 * question for that day, so it need not say what the day is of. `more`: words that are harmless for one errand only.
 */
export function certainDay(text, date, role, { bare = false, more = null, today = 0 } = {}) {
  const lang = languageOf(text), [words, event, sign, report] = LISTS[lang], found = plainDays(text);
  if (found.days.length !== 1) return false;
  // A weekday counts only as the weekday of that very date.
  let wrong = false;
  const left = found.left.replace(/,(?=\s*\u0001)|(?<=\u0001\s*),/gu, (hit, spot, all) => (new RegExp(`(?:${WEEKDAY.source})\\s*$`, "iu").test(all.slice(0, spot)) || new RegExp(`^,\\s*(?:${WEEKDAY.source})`, "iu").test(all.slice(spot)) ? " " : hit)).replace(WEEKDAY, (hit, ...parts) => { const name = parts.slice(0, 4).find(Boolean).toLowerCase(), i = WEEK.findIndex((names) => names.some((one) => one === name || (/^[a-z]/.test(one) && one.length === 3 && name.startsWith(one)))); if (i !== new Date(`${date}T00:00:00Z`).getUTCDay()) wrong = true; return " ".repeat(hit.length); });
  if (wrong || /[~∼–?]\s*\u0001|\u0001\s*[~∼–/?]|[→⇒>=]|\bx\b|ㄴㄴ/iu.test(left)) return false;
  const list = tokens(left.replace(/\buntil(?= when\b)/giu, "     ")), at = list.findIndex(({ word }) => word.startsWith("\u0001")), ahead = Date.parse(date) >= today;
  const planned = (word) => ahead && /^(?:예정|예정이에요|예정입니다|예정인데요?|예정이고요?|will|going|plan|voy|vamos)$/i.test(word);
  if (list.some(({ word }, i) => i !== at && ![words, event, sign, report].some((one) => one.test(word)) && !planned(word) && !more?.test(word))) return false;
  // "이전" is a change of address after 주소, 거소 or 체류지, and "before" everywhere else.
  if (list.some(({ word }, i) => word === "인가" || (/^이전/.test(word) && !/^(?:주소|거소|체류지)$/.test(list[i - 1]?.word || "")))) return false;
  if (more) return true;
  // "Moved by December 20", "for December 20", "to December 20": not the day itself.
  if (/\b(?:by|for|to|of|para|hasta|a)\s*\u0001/iu.test(left) || /^(?:까지|안에|이내|최종|마지막)/.test(list[at + 1]?.word || "")) return false;
  const kinds = list.map(({ word }) => { const plain = word.replace(/^(?:me|nos)$/i, ""); return report.test(plain) && !(lang === "ko" && event.test(plain)) ? "report" : event.test(plain) ? "move" : sign.test(plain) ? "sign" : ""; });
  // "이사 신고", "my move report", "la mudanza ... declarar": the report of a move is no move.
  for (let i = 0; i < kinds.length; i++) if (kinds[i] === "move" && ((lang === "ko" && /^(?:전입|이사)$/.test(list[i].word) && /^신고/.test(list[i + 1]?.word || "")) || (lang === "en" && (kinds[i + 1] === "report" || (/^(?:my|the|our)$/i.test(list[i - 1]?.word || "") && !(/^on$/i.test(list[i + 1]?.word || "") && i + 2 === at && !kinds.slice(0, i).includes("report"))))) || (lang === "es" && /^mudanza$/i.test(list[i].word)))) kinds[i] = "report";
  for (let i = 0; i < kinds.length; i++) if (kinds[i] === "sign" && lang === "ko" && kinds[i + 1] === "report") kinds[i] = "report";
  const events = new Set(kinds.filter((kind) => kind === "move" || kind === "sign"));
  if (bare && !events.size) return true;
  if (events.size !== 1 || !events.has(role)) return false;
  // The word nearest to the day says what it is the day of. A deadline right before it can be the day of the report.
  const cut = (a, b) => /[.?!;,\n]/.test(left.slice(a, b)) || (lang === "ko" ? list.some(({ word, at: from, end }) => from >= a && end <= b && /(?:요|다|고|데|음|함|이며)$/.test(word)) : /\b(?:is|was|es)\b/i.test(left.slice(a, b)) && !/\b(?:day|date|día|fecha)\b/i.test(left.slice(a, b)));
  if (lang === "ko" && /^에$/.test(list[at + 1]?.word || "") && kinds[at + 2] === "report") return false;
  let before = at - 1; while (before >= 0 && !kinds[before]) before--;
  let after = at + 1; while (after < list.length && !kinds[after]) after++;
  const lead = before >= 0 && !cut(list[before].at, list[at].at) ? kinds[before] : "", tail = after < list.length && !cut(list[at].end, list[after].at) ? kinds[after] : "";
  // "I moved into a new home, contract date December 20": a paper between the two words has a day of its own.
  const paper = (a, b) => (role === "move" ? /\b(?:lease|contract|rent(?:al)?|cards?|arc|registered|domestic)\b|(?<!\p{L})(?:contrato|tarjeta|alquiler|registrad[oa])(?!\p{L})|등록|카드|증|월세|전세|임대차/iu : /\b(?:cards?|arc|registered)\b|(?<!\p{L})(?:tarjeta|registrad[oa])(?!\p{L})|등록|카드|증/iu).test(left.slice(a, b));
  return (lead === role && !paper(list[before].end, list[at].at)) || (tail === role && lead !== "report" && !paper(list[at].end, list[after].at));
}

// ---- A day that is moved or counted. It is only ever offered as a button, never counted from without the visitor's press.
const NATIVE = { 하루: 1, 이틀: 2, 사흘: 3, 나흘: 4, 닷새: 5, 엿새: 6, 이레: 7, 여드레: 8, 아흐레: 9, 열흘: 10, 열하루: 11, 열이틀: 12, 보름: 15, 일주일: 7 }, WEEKS = { 한: 1, 두: 2, 세: 3, 네: 4, 일: 1, 이: 2, 삼: 3, 사: 4 };
const COUNT = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fourteen: 14, fifteen: 15, twenty: 20, un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20 };
const sino = (word) => { const digit = "일이삼사오육칠팔구", at = word.indexOf("십"); return at < 0 ? digit.indexOf(word) + 1 : (at ? digit.indexOf(word[0]) + 1 : 1) * 10 + (word[at + 1] ? digit.indexOf(word[at + 1]) + 1 : 0); };
const N_EN = `(\\d{1,2}|${Object.keys(COUNT).join("|")})`, LINK = "(?=(?: the)? ?\\u0001)";
const EARLY_KO = "먼저|일찍|빨리|빨랐|이르게|앞당[겨긴겼]|당[겨긴겼]|전(?!까지|세|입|월|화)", LATE_KO = "뒤|후|늦게|미[뤄뤘룬]|밀[려렸린]";
/** Each way: the pattern, the days it moves, and what it has to be counted from: "day" the named day, "today", or "" either. */
const WAYS = [
  [`(?<![가-힣])(${Object.keys(NATIVE).sort((a, b) => b.length - a.length).join("|")}) ?(?:을|를|이|은|는)? ?(?:(${EARLY_KO})|(${LATE_KO}))`, (m) => NATIVE[m[1]] * (m[2] ? -1 : 1), (m) => (/^전/.test(m[2] || "") ? "near" : "")],
  [`(?<![가-힣\\d])(\\d{1,2}|(?:이|삼)?십[일이삼사오육칠팔구]?|[이삼사오육칠팔구]) ?일 ?(?:을|를|이|은|는)? ?(?:(${EARLY_KO})|(${LATE_KO}))`, (m) => (Number(m[1]) || sino(m[1])) * (m[2] ? -1 : 1), (m) => (/^전/.test(m[2] || "") ? "near" : "")],
  [`(?<![가-힣\\d])(\\d|[한두세네일이삼사]) ?주(?:일)? ?(?:을|를|이|은|는)? ?(?:(${EARLY_KO})|(${LATE_KO}))`, (m) => (Number(m[1]) || WEEKS[m[1]]) * (m[2] ? -7 : 7), (m) => (/^전/.test(m[2] || "") ? "near" : "")],
  ["지 ?(\\d{1,2}) ?일(?:이|은)? ?(?:됐|되었|지났)", (m) => -m[1], () => "today"],
  ["(?<![가-힣])(다다음|다음) ?날", (m) => (m[1] === "다음" ? 1 : 2), () => "day"], ["(?<![가-힣])전 ?날", () => -1, () => "day"],
  [`\\b${N_EN} (day|week)s? ago\\b`, (m) => -COUNT_OF(m[1]) * unit(m[2]), () => "today"], [`\\b(?:a|one) fortnight (?:(before|ahead of) ?${LINK}|(earlier))`, () => -14, () => "day"],
  [`\\b${N_EN} (day|week)s? (?:(?:before|ahead of) ?${LINK}|earlier\\b|early\\b|sooner\\b)`, (m) => -COUNT_OF(m[1]) * unit(m[2]), () => "day"], [`\\b${N_EN} (day|week)s? (?:after ?${LINK}|later\\b|late\\b)`, (m) => COUNT_OF(m[1]) * unit(m[2]), () => "day"],
  [`\\bbrought forward (?:by )?${N_EN} (day|week)s?\\b`, (m) => -COUNT_OF(m[1]) * unit(m[2]), () => "day"], [`\\b(?:slipped|postponed|delayed|put off) (?:by )?${N_EN} (day|week)s?\\b`, (m) => COUNT_OF(m[1]) * unit(m[2]), () => "day"],
  [`\\bthe day before ?${LINK}`, () => -1, () => "day"], [`\\bthe day after ?${LINK}`, () => 1, () => "day"], ["\\bthe (?:next|following) day\\b", () => 1, () => "day"],
  [`(?<!\\p{L})hace ${N_EN} (d[ií]a|semana)s?(?!\\p{L})`, (m) => -COUNT_OF(m[1]) * unit(m[2]), () => "today"], [`(?<!\\p{L})${N_EN} (d[ií]a|semana)s? antes(?: del? ?${LINK}|(?! del?(?!\\p{L})))`, (m) => -COUNT_OF(m[1]) * unit(m[2]), () => "day"], [`(?<!\\p{L})${N_EN} (d[ií]a|semana)s? (?:después|más tarde)(?: del? ?${LINK}|(?! del?(?!\\p{L})))`, (m) => COUNT_OF(m[1]) * unit(m[2]), () => "day"],
];
const COUNT_OF = (word) => Number(word) || COUNT[word.toLowerCase()], unit = (word) => (/^(?:week|sem)/i.test(word) ? 7 : 1);
const NAMED_DAY = /크리스마스(?! ?이브)|성탄절|\bchristmas(?! eve)(?: day)?\b|\bnavidad\b/giu;
/** Words that move, count or put right a day. Beside one of them the bare day is no day to offer. */
const MOVES_DAY = new RegExp(`${Object.keys(NATIVE).join("|")}|(?<![가-힣])(?:[한두세네몇이삼사] ?주|[한두세네몇삼사] ?달)|\\d ?(?:주|달|개월)|\\d+ ?일 ?(?:${EARLY_KO}|${LATE_KO})|먼저|일찍|빨[리랐라]|이르게|당[겨긴겼]|앞당|앞으로|미[뤄뤘룬]|밀[려렸린]|연기|늦[게춰]|다음 ?날|전 ?날|(?<![가-힣])(?:그|바로) ?(?:전|앞|뒤|다음)|(?<=[\\s일달주])전(?=에|이|\\s|$)|(?<=[\\s일달주])[뒤후](?=에|로|\\s|$)|오타|정정|고쳐|틀[렸린]|잘못|실은|사실|다시 ?보니|\\b(?:days?|weeks?|fortnights?|months?) (?:ago|before|after|ahead|earlier|early|later|late|sooner)\\b|\\b(?:day|week) (?:before|after)\\b|\\b(?:earlier|sooner|later|forward|slipped|postponed|delayed|resched\\w*|shift\\w*|eve of|on from|moved back|pushed|put off|next day|following day|typo|actually|sorry|wrong|mistake)\\b|(?<!\\p{L})(?:antes|después|más tarde|hace|retras\\p{L}*|aplaz\\p{L}*|adelant\\p{L}*|perdón|en realidad)(?!\\p{L})`, "iu");
export const movesDay = (text) => MOVES_DAY.test(plainDays(text).left.replace(/마지막 ?날|\blast day\b/giu, " "));
/** The same without the words that only put a day right: "정정", "typo". What is left moves or counts a day. */
export const shiftsDay = (text) => movesDay(text.replace(/오타|정정|고쳐|틀[렸린]|잘못|실은|사실|다시 ?보니|\b(?:typo|actually|sorry|wrong|mistake)\b|\bor (?:on )?the day after\b|(?<!\p{L})(?:perdón|en realidad)(?!\p{L})/giu, " "));
/** The plain days of a text as they are written. */
export const daysWritten = (text) => text.normalize("NFC").match(PLAIN_DAY) || [];
/** Whether the sentence that holds the one day has no unknown word, so that this day can be offered alone. */
export function knownAround(text) {
  const { days, left } = plainDays(text), lists = LISTS[languageOf(text)]; if (days.length !== 1) return false;
  const part = left.split(/(?<=[.?!;\n])\s+/).find((one) => one.includes("\u0001")).replace(WEEKDAY, " ");
  return tokens(part).every(({ word }) => word.startsWith("\u0001") || lists.some((one) => one.test(word)) || /^(?:예정\S*|will|going|plan|voy|vamos)$/i.test(word));
}
/**
 * One date, one plain amount and one word for earlier or later: { by, from, words, denied }. `from`: the date as written, or "" for today.
 * null for anything more or less. The page offers the day it gives beside the unmoved one and asks.
 */
export function movedDay(text) {
  const hits = [], mark = (hit) => { hits.push(hit); return `\u0001${" ".repeat(hit.length - 1)}`; }, whole = text.normalize("NFC");
  const bare = whole.replace(PLAIN_DAY, mark).replace(NAMED_DAY, mark).replace(WEEKDAY, (hit) => " ".repeat(hit.length)).replace(/마지막 ?날|\blast day\b/giu, (hit) => " ".repeat(hit.length)).replace(/\u0001 +/g, "\u0001 ");
  if (hits.length > 1) return null;
  let found = null, left = bare;
  for (const [pattern, by, from] of WAYS) left = left.replace(new RegExp(pattern, "giu"), (...match) => { found = found ? "more" : { by: by(match), from: from(match), at: match.at(-2), words: match[0].trim() }; return " \u0002 "; });
  if (!found || found === "more" || /쯤|정도|경에|(?<=\u0001\s*)(?:이나|인가)|또는|아니면|혹은|아마|\b(?:about|around|maybe|perhaps|or|roughly|almost|between)\b|(?<!\p{L})(?:unos|quizás?|casi|entre|o)(?!\p{L})/iu.test(left) || movesDay(left.replace(/\u0001/g, " ").replace(/틀[렸린]\S*|잘못\S*|실은|사실|다시 ?보니|정정|\b(?:sorry|actually|wrong|mistake)\b/giu, " ")) || /\d/.test(left.replace(/f-?4/gi, ""))) return null;
  const spot = bare.indexOf("\u0001"), near = /^(?:오늘|어제|내일|모레|그저께|그제|today|yesterday|tomorrow|hoy|ayer|mañana)$/i.test(hits[0] || ""), denied = /말고|아니|아닌|\bnot\b|n['’]t\b|(?<!\p{L})no(?!\p{L})/iu.test(left), points = /(?:그|그날|그것|that)(?:보다|의|에서)? *$/iu.test(bare.slice(0, found.at)) || /\bthat\b/i.test(left);
  if (!hits.length || (near && denied && !points)) return found.from === "day" || (hits.length === 0 && !/전|ago|hace|뒤|후|지 ?\d/.test(found.words)) ? null : { by: found.by, from: "", words: found.words, denied: true };
  if (found.from === "today" || (denied && !points)) return null;
  // "전" beside a date can count from today, unless it stands right behind the date or points at it.
  if (found.from === "near" && !points && !/^\u0001 *(?:에서|보다|의|부터|에)? *$/.test(bare.slice(spot, found.at))) return null;
  return { by: found.by, from: hits[0], words: found.words, denied };
}
