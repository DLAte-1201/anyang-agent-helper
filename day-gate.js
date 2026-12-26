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
const KO_EVENT = whole([`(?:이사|입주)(?:한 ?|하는 ?)?(?:일|날)(?:이고요?|이며|이에요|예요|이었어요|였어요|이었고|입니다|이요|이라서?|인데요?)`, `(?:이사|입주)(?:일|날)?${DID}`, `전입${DID}`, "(?:이사|입주|전입)(?:일|날|한날|날짜)?(?:은|는|이|가|을|를|일은|날은)?", "이삿날(?:은|이)?"]), KO_SIGN = whole([`(?:계약|서명)(?:한 ?|하는 ?)?(?:일|날)?(?:이고요?|이며|이에요|예요|이었어요|였어요|이었고|입니다|이요|이라서?|인데요?)`, `(?:계약|서명)(?:일|날|서)?${DID}`, "(?:임대차|전세|월세|전월세)?(?:계약|서명)(?:일|날|서|서는|서에)?(?:은|는|이|가|을|를|일은|날은)?"]);
const KO_REPORT = whole(["(?:전입|이사|임대차|전월세|월세|전세|체류지|거소|거소이전|거소변경|체류지변경|주소변경|주소|변경|이전|계약)?신고(?:는|은|를|도|기한|기한은|기한이|마감|마감일|마감일은|해야|해야해요|하면|하나요|해요|일)?", "(?:기한|마감|마감일|마감날|마감날짜|마감기한|마지막날|최종일|주소변경|체류지변경|거소변경|거소이전|주소이전)(?:은|는|이|을)?(?:요|이에요|예요|인가요|언제예요)?"]);
const KO_WORDS = whole([
  "저|저는|제가|나|나는|저희|저희는|우리|우리는", `(?:대한민국|한국)?(?:국민|국적|사람|인)${END}`, "대한민국|한국", `(?:등록|국내거소|거소|재외)?(?:외국인|동포)(?:등록증|등록)?${END}`, `(?:외국인|국내거소|거소|거소신고|국내거소신고)?(?:등록증|거소증|신고증|카드|증)${END}`, `국내거소|등록|arc|f-?4|f|거소증${END}`,
  "있어요|있고요?|있는데요?|있습니다|있음|영어로|한국어로|가지고|갖고|소지|소지자|소지자예요|보유|보유자", "날이에요|날이고|날이었어요|날이었고|날입니다|에|에요|날|날은|날에|일|은|는|이|가|이고요?|이에요|예요|이요|요|입니다|인데요?|이며|일은|자", "날짜|날짜는|날짜가", `언제${ASK}`, `며칠${ASK}`, `몇일${ASK}`, "까지|까지예요|까지인가요|까지요|까지죠|까지야|까지임", "마지막|최종",
  "알려줘요?|알려주세요|알려주실래요|가르쳐줘요?|가르쳐주세요|주세요|줘요?|좀|꼭|해요|해야|해야해요|해야하나요|해야하죠|해야돼요|하나요|하죠|하면|할까요|되나요|돼요|되요|되죠|돼죠|돼|되는지|하는지|합니까|했어요|했습니다|했는데요?|했고요?|한|하는|할|왔어요|왔습니다|왔는데요?|왔고요?|들어왔어요|들어왔습니다|들어가요|들어갑니다|갑니다|가요",
  "안에|이내|이내에|궁금해요|궁금합니다|궁금|문의|질문|부탁드려요|부탁해요|부탁드립니다|안녕하세요|안녕|감사합니다|고마워요|정확히|정확한|계산|계산해|계산해줘요?|계산해주세요|어디서|어디에|어디로|어디|어떻게|무엇|뭐", "안양|안양시|안양으로|안양에|안양시로|만안구|동안구|만안구로|동안구로|새|집|집에|집으로|새집|새집에|새집으로|아파트로|아파트에|아파트|빌라|빌라로|동네로", "자가|자가예요|자가이고요?|자가입니다|월세예요|월세로|월세이고요?|전세예요|전세로|전세이고요?|세입자예요|체크리스트|체크리스트를|체크리스트에|넣어|서류|서류는|준비물|준비물은|목록|목록을|목록에|계획|계획을|만들어|만들어줘요?|만들어주세요|세워줘요?|세워주세요|짜줘요?|짜주세요|정리해줘요?|정리해주세요", "늦었죠|늦은거죠|지났나요|지났어요|지난건가요|늦었나요|늦은건가요|늦나요|넘었나요",
  `(?:${HOME_PLACES})(?:동)?(?:으로|로|에)?`, "이사|신고|기한|기한은|기한이|마감|마감일|변경|체류지|거소|이전|임대차|전월세|월세|전세|전입|주택", "그리고|그럼|그러면|네|예|넵",
]);
const EN_EVENT = whole(["moved?", "moving", "moves"]), EN_SIGN = whole(["signed", "sign", "signing"]), EN_REPORT = whole(["report(?:ed|ing|s)?", "deadline", "due", "register", "registration", "declare", "notify"]);
const EN_WORDS = whole(("i i'm im i've we we're we've am are a an the my our me us korean koreans citizen citizens citizenship national south korea foreign foreigner resident residents registered hold holding have has got with card cards residence arc alien f f-4 f4 domestic lease rental rent contract apartment flat home house place room address addresses new here to in into on of and is are was it it's its this that's what what's which when when's where whom who how many long days last final latest exact exactly date day by do does did must should need can could for please tell know say give hello hi hey thanks thank you anyang city must've have's then so change changed own owner homeowner renting renter tenant make create prepare checklist list add it rented paperwork documents bring stamp fixed-date overseas visa now").split(" "));
const ES_EVENT = whole(["mud[eéo]", "mudamos", "mudaré", "mudar(?:me|nos)?", "mudanza"]), ES_SIGN = whole(["firm[eéo]", "firmamos"]), ES_REPORT = whole(["declar(?:o|ar|arlo|arla|amos|ación)", "avis(?:o|ar)", "plazo", "límite"]);
const ES_WORDS = whole(("yo soy somos estoy tengo tenemos coreano coreana coreanos ciudadano ciudadana ciudadanos nacionalidad residente residentes extranjero extranjera registrado registrada tarjeta residencia nacional f f-4 f4 arc me nos el la los las un una de del en a al y mi mis nuestra nuestro hasta cuándo cuando cuál cual es qué que día dia último ultimo fecha para por favor debo debemos hay lo casa piso apartamento nueva nuevo contrato alquiler vivo vivimos dónde donde cómo como propietario propietaria dueño dueña haz hazme crea prepara lista cuántos cuantos días dias hola gracias anyang corea sur aquí dime decir").split(" "));

const languageOf = (text) => (/[가-힣]/.test(text) ? "ko" : /[¿¡ñáéíóú]|\b(?:soy|tengo|mudo|firmo|para|hasta)\b/i.test(text) ? "es" : "en");
const LISTS = { ko: [KO_WORDS, KO_EVENT, KO_SIGN, KO_REPORT], en: [EN_WORDS, EN_EVENT, EN_SIGN, EN_REPORT], es: [ES_WORDS, ES_EVENT, ES_SIGN, ES_REPORT] };
const tokens = (text) => [...text.matchAll(/[\p{L}\p{N}\u0001]+(?:['’-][\p{L}\p{N}]+)*/gu)].map((match) => ({ word: match[0].replace(/’/g, "'"), at: match.index, end: match.index + match[0].length }));

// ---- Which of the two days a text speaks of. Signing and moving are two days, from the first word on.
/** "월세예요", "I rent": how somebody lives says nothing of a day. */
const HOME_ONLY = /(?:월세|전세)(?:예요|이에요|입니다|이고요?|인데요?|로)(?![가-힣])|\bi rent\b/giu;
const SIGN_NAMES = /계약(?!서(?!에? ?서명))|서명|임대차|전월세|전세|월세|\bleas(?:e|es|ed|ing)\b|\bcontracts?\b|\bsign(?:ed|ing|s)?\b|\bcontrato|(?<!\p{L})firm(?:é|a|o|e|ar|amos)(?!\p{L})|合同|合約|契约|签|簽|租约|租赁|hợp đồng|(?<!\p{L})ký(?!\p{L})/iu;
const MOVE_NAMES = /이사|이삿|입주|전입|체류지|거소 ?(?:이전|변경)|들어(?:왔|갔|가|와)|옮겼|\bmov(?:e|es|ed|ing)\b|(?<!\p{L})mud(?:o|é|a|ar|amos|anza)|搬|入住|迁入|chuyển|dọn/iu;
/** Which days a text names by their event: { move, sign }. */
export const eventsNamed = (text) => { const left = text.normalize("NFC").replace(HOME_ONLY, " "); return { move: MOVE_NAMES.test(left), sign: SIGN_NAMES.test(left) }; };
/** "임대차 12월 20일", "Lease date: 2026-12-05": the noun and the day alone name the day of signing. */
const LEASE_DAY = /^\s*(?:(?:the|my|our|el|la)\s+)?(?:임대차|전월세|전세|월세|lease|contract|rental contract|contrato|fecha del? (?:contrato|la firma))(?:\s*(?:계약일|계약|날짜|date|day|signed))?\s*(?:은|는)?\s*(?::|on|is|was|el|es)?\s*\u0001\s*(?:이에요|예요|이요|요|입니다|이고)?[\s.,!]*$/iu;
const leaseDay = (text) => { const { days, left } = plainDays(text); return days.length === 1 && LEASE_DAY.test(left); };
/** What a text with one plain day says the day is of: "move", "sign" or "" when it does not say so for certain. */
export const eventOf = (text, date, today) => (certainDay(text, date, "move", { today }) ? "move" : certainDay(text, date, "sign", { today }) || leaseDay(text) ? "sign" : "");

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
  if (bare && !events.size) return !eventsNamed(text)[role === "move" ? "sign" : "move"];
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

// ---- What moves or counts a day.
const NATIVE = "하루|이틀|사흘|나흘|닷새|엿새|이레|여드레|아흐레|열흘|열하루|열이틀|보름|일주일";
const EARLY_KO = "먼저|일찍|빨리|빨랐|이르게|앞당[겨긴겼]|당[겨긴겼]|전(?!까지|세|입|월|화)", LATE_KO = "뒤|후|늦게|미[뤄뤘룬]|밀[려렸린]";
/** Words that move, count or put right a day. With one of them in the chat no day is offered on a button. */
const MOVES_DAY = new RegExp(`${NATIVE}|(?<![가-힣])(?:[한두세네몇이삼사] ?주|[한두세네몇삼사] ?달)|\\d ?(?:주|달|개월)|\\d+ ?일 ?(?:${EARLY_KO}|${LATE_KO})|먼저|일찍|빨[리랐라]|이르게|당[겨긴겼]|앞당|앞으로|미[뤄뤘룬]|밀[려렸린]|연기|늦[게춰]|다음 ?날|전 ?날|(?<![가-힣])(?:그|바로) ?(?:전|앞|뒤|다음)|(?<=[\\s일달주])전(?=에|이|\\s|$)|(?<=[\\s일달주])[뒤후](?=에|로|\\s|$)|오타|정정|고쳐|틀[렸린]|잘못|실은|사실|다시 ?보니|\\b(?:days?|weeks?|fortnights?|months?) (?:ago|before|after|ahead|earlier|early|later|late|sooner)\\b|\\b(?:day|week) (?:before|after)\\b|\\b(?:earlier|sooner|later|forward|slipped|postponed|delayed|resched\\w*|shift\\w*|eve of|on from|moved back|pushed|put off|next day|following day|typo|actually|sorry|wrong|mistake)\\b|(?<!\\p{L})(?:antes|después|más tarde|hace|retras\\p{L}*|aplaz\\p{L}*|adelant\\p{L}*|perdón|en realidad)(?!\\p{L})`, "iu");
export const movesDay = (text) => MOVES_DAY.test(plainDays(text).left.replace(/마지막 ?날|\blast day\b/giu, " "));
/** The plain days of a text as they are written. */
export const daysWritten = (text) => text.normalize("NFC").match(PLAIN_DAY) || [];
