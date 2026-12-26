// What the visitor said, read by code. Each detail comes out as certain, or as a question with the answers that are possible.
// Nothing is chosen for the visitor: what can be read in two ways is asked back.

import { STATIONS } from "./data.js";
import { allHarmless, certainDay, daysWritten, eventOf, eventsNamed, movesDay } from "./day-gate.js";
import { cityIn, leavesAnyang, namesHome, strangePlace, townOf } from "./desk.js";
import { mentions, setAside } from "./things.js";

const DAY = 86_400_000;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const WEEKDAYS = [["sunday", "일요일", "domingo"], ["monday", "월요일", "lunes"], ["tuesday", "화요일", "martes"], ["wednesday", "수요일", "miércoles"], ["thursday", "목요일", "jueves"], ["friday", "금요일", "viernes"], ["saturday", "토요일", "sábado"]];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";

export const visitor = {
  /** The visitor's messages in this chat, oldest first. null outside a chat turn: the page's own buttons need no check. */
  messages: null,
  /** Set by the page: shows a question and resolves to true only for the yes button. */
  confirm: null,
  /** The turn in which the visitor pressed no. Nothing is written until their next message. */
  declined: "",
  /** How many messages there were at the last no. What was asked for up to there is over. */
  vetoed: 0,
  /** The question the last answer ends with: { slot, options }. Each option is the whole sentence its button sends. */
  question: null,
  /** Which messages came while a question of ours was open. null: not known, as in a test of the reader alone. */
  replies: null,
  /** What the question before this message was about, or "". Only "do you rent?" and its like can be answered with a no. */
  asked: "",
  /** Which messages answered our question for a day: the place of the message, and "moveDay" or "signed". */
  dayAnswers: new Map(),
  /** Which messages stood behind our question for a day, whether they answered it or not. */
  dayAsked: new Map(),
  /** The two years of a signing day when the last answer took this one. */
  years: null,
  /** Which messages told the year of a signing day, as the sentence of its button. */
  yearAnswers: new Map(),
  /** A button of the question sent this message. */
  sent: false,
};

/** Names the running turn: the same words sent again later are another turn. */
export const turnKey = () => (visitor.messages ? `${visitor.messages.length} ${visitor.messages.at(-1)}` : "");
/** Words that take a wish back, at the start or at the end of a message. */
const NO_FIRST = /^\s*(?:no+(?! (?:soy|somos|estoy|estamos|tengo|tenemos|vivo|vivimos|sé|puedo|encuentro|hay|me|nos|es|deposit|card|arc|printer|landlord)(?!\p{L}))|nope|nah|don['’]?t|dont|please don['’]?t|stop|cancel|never ?mind|forget (?:it|the|that)|아니(?:요|에요|오|야|다)?|아뇨|안 ?돼요?|싫(?:어|다)요?|됐(?:어|고|다|습니다)요?|괜찮(?:아|습니다)요?|하지 ?마(?:세요|요)?|취소(?! ?(?:신청|방법|했|됐|된|하면|수수료))(?:해 ?(?:줘|주세요)?요?|할래요?|요)?|그만|déjalo|déjala|olvídalo|olvidalo|olvídate|cancela(?:lo)?|mejor no)(?!\p{L})/iu;
const TAKES_BACK = /하지 ?마|하지 ?말|(?<!\p{L})(?:됐(?:어|고|습)|싫(?:어|다)|취소|그만|괜찮)|그냥 ?(?:둬|두세|놔)|필요 ?없|\b(?:stop|cancel|never ?mind|forget (?:it|the|that)|leave (?:it|my|the)|don['’]?t|dont|anything|nothing)\b|\b(?:no quiero|cancela|mejor no|nada|no,? gracias|no hagas|no lo hagas)\b|(?<!\p{L})(?:déjal[oa]|olv[ií]dalo|olvídate|cancela)/iu;
const NO_LAST = /(?:하지 ?마(?:세요|요|라)?|하지 ?말\S*|됐어요?|그만(?:해|둬)\S*|그냥 ?(?:둬|두세요|놔둬\S*)|\bleave it(?: as it is)?|\bnever ?mind|\bforget it|\b(?:but )?(?:please )?don['’]?t(?: do (?:it|that))?|déjalo(?: así)?|\bno lo hagas)[\s.!,]*$/iu;
const BUT = /\b(?:but|though)\b|(?<!\p{L})(?:pero|aunque)(?!\p{L})|는데|은데|인데|지만|안 ?(?:할|해|하)/iu;
/** A no typed in words is the no button, also with other words around it. A message that itself asks for a list or a note is a new wish. "No, I own it" answers an open question. */
export function saysNo(text, open = false) {
  if (FIXED.has(text.trim()) || (!NO_FIRST.test(text) && !NO_LAST.test(text))) return false;
  if (notesIn(text, 0).notes.length || (PLAN.test(text) && !KEEP.test(text) && !TAKES_BACK.test(text))) return false;
  // "아니 의자요", "no, the desk", "아니 3리터요": with a thing, a size or a place behind it the no corrects, it does not take back.
  const rest = text.replace(NO_FIRST, " ");
  if (NO_LAST.test(text) && setAside(text).gone.length) return false;
  if (NO_FIRST.test(text) && !TAKES_BACK.test(rest) && !KEEP.test(text) && (OTHER_DAY.test(rest) || mentions(rest).length || setAside(rest).gone.length || cityIn(rest) || namesHome(rest) || strangePlace(rest) || /\d ?(?:인용|리터|센티|인|일|월|cm|l)(?![a-z])|\bthe \d{1,2}(?:st|nd|rd|th)\b|\bel \d{1,2}\b|\b(?:both|single|double|seat)/i.test(rest))) return false;
  return !open || (open === "but" && BUT.test(text)) || TAKES_BACK.test(text) || !tellsDetail(text.replace(NO_FIRST, " "), 0);
}
/** "아니 그 전날", "no, the day before": the day is put right, nothing is taken back. */
const OTHER_DAY = /^[\s,.!]*(?:(?:그|바로) ?)?(?:전 ?날|다음 ?날|이틀|사흘|나흘|하루)|^[\s,.!]*(?:it was )?(?:the|a) day (?:before|after)|^[\s,.!]*(?:fue )?(?:el|un) día (?:antes|después|anterior|siguiente)/iu;
/** With no wish for the list before it, "no, I have an ARC" corrects a detail and takes nothing back. */
function typedNo() {
  const texts = visitor.messages || []; if (!texts.length) return false;
  const wished = texts.slice(visitor.vetoed < texts.length ? visitor.vetoed : 0, -1).some((text) => PLAN.test(text) || CLEARS.test(text) || notesIn(text, 0).notes.length > 0);
  return saysNo(texts.at(-1), !wished || (["home", "status", "town"].includes(visitor.asked) && "but"));
}
export const saidNo = () => !!visitor.messages && (visitor.declined === turnKey() || typedNo());
export const noteNo = () => { visitor.declined = turnKey(); visitor.vetoed = visitor.messages?.length || 0; };

const SPANISH = new Set("el los las un una unos unas de del que qué cómo como dónde donde cuándo cuando cuánto en con para por mi mis tengo tiro tirar vivo soy me puedo hay está es y mudo mudé mude alquilo lista viejo vieja al se ya cuánto cuanto precio multa plazo mudanza extranjero extranjera registrado registrada coreano coreana tarde casero alquiler hasta soy no reportar declarar aviso avisar firmé firmo hola buenos buenas días gracias haz añade nos sello fecha gratis quiero nada olvídalo cancela eso si pagar antes piso agua".split(" "));
/** "No" and "me" are English too: where English little words are as many, the message is English. */
const ENGLISH = new Set("the is are was i my your you to of for from with and or how much what when where do does did can have has in on at it this that not don t if we our be will report move moved throw".split(" "));
/** Little words of other languages. Without one of them, plain letters are read as English: what is not understood gives no fact. */
const FOREIGN = /\b(?:wie|ich|der|das|den|dem|ein|eine|einen|und|ist|wo|kann|mein|meine|nicht|comment|je|les|une|pour|dans|mon|il|gli|della|dove|posso|uma|onde|como posso|saya|bagaimana|cara|dan|hoe|een|het|waar|jak|gdzie|toi|lam|sao)\b/i;
const NOT_SPANISH = /[ãõçàèìòùâêîôûäöüßøåœ]|(?<!\p{L})(?:não|você|uma|meu|minha|são|onde fica|il|gli|della|perché|sono|le|les|des|une|est|je|où|amb|els|què)(?!\p{L})/iu;

/** "ko", "en", "es" or "other". The first three are answered from fixed wording. */
export function languageOf(text) {
  const count = (script) => (text.match(new RegExp(`\\p{Script=${script}}`, "gu")) || []).length;
  const [hangul, latin] = [count("Hangul"), count("Latin")];
  if (hangul > latin) return "ko";
  if (latin && !NOT_SPANISH.test(text)) {
    const own = new Set(text.toLowerCase().match(/[a-zà-ÿ]+/g) || []), spanish = [...own].filter((word) => SPANISH.has(word)).length, english = [...own].filter((word) => ENGLISH.has(word)).length;
    if (english && english >= spanish && !/[¿¡ñ]/i.test(text)) return "en";
    if (/[¿¡ñ]/i.test(text) ? spanish > 0 || latin < 12 : spanish >= 2 || (/[áéíóú]/i.test(text) && mentions(text, true).length > 0 && !FOREIGN.test(text))) return "es";
  }
  if ((text.match(/\p{L}/gu) || []).length > (hangul + latin) * 1.2 || /[à-öø-ÿ\u0100-\u024f\u1e00-\u1eff]/i.test(text)) return "other";
  return FOREIGN.test(text) ? "other" : "en";
}

const iso = (y, m, d) => {
  const time = Date.UTC(y, m - 1, d);
  return new Date(time).getUTCMonth() === m - 1 && d > 0 ? new Date(time).toISOString().slice(0, 10) : null;
};

const SPOKEN = Object.fromEntries("primero dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve treinta".split(" ").map((word, i) => [word, i + 1]));
// The tense says on which side of today a day without a year lies.
const BEHIND = /\b(?:moved|signed|arrived|came|was|were|did|got|since|already|bought|started|ago)\b|(?:이사|전입|계약|입주|서명)(?:를|을)? ?(?:했|하였|왔|갔|한 ?(?:지|날|뒤|후)|마쳤|끝냈)|(?:왔|갔|했|됐|었|았)(?:어|는데|습니다|고|지만|네|다)|(?:^|[^\p{L}])(?:me mud[eé]|nos mudamos|firmé|firmamos|llegué|ya)(?!\p{L})/iu;
const AHEAD = /\b(?:will|going to|gonna|plan to|want to|about to)\b|['’]ll\b|\b(?:i|we) (?:move|sign)\b|\b(?:am|are|is|['’]m|['’]re) (?:also )?(?:moving|signing)\b|^\s*(?:moving|move)\b(?! (?:date|day|was)\b)|(?:이사|전입|계약|입주)(?:를|을)? ?(?:해요|합니다|할|하려|갈|가요|갑니다|예정|들어가|하는데|하고)|\b(?:me mudo|nos mudamos el|firmo|voy a|vamos a)\b/iu;
/** Every day a text names, with its place in the text. A date without a year follows the tense of its clause; with none, it is the next one, or one up to 60 days ago. */
function daysAt(text, today) {
  const spoken = text, clauses = clausesOf(text.replace(/\b(\d{1,2}),? (?=20\d\d\b)/g, (all) => all.replace(",", " ")));
  const tenseAt = (at) => { const [a, b] = clauses.find(([from, to]) => from <= at && at < to) || [0, spoken.length], clause = spoken.slice(a, b); return BEHIND.test(clause) ? (AHEAD.test(clause) ? 0 : -1) : AHEAD.test(clause) ? 1 : 0; };
  const year = new Date(today).getUTCFullYear();
  const found = [], bad = [];
  const put = (date, match) => { if (date) found.push({ date, from: match.at(-2), to: match.at(-2) + match[0].length }); };
  /** So many days before or after some day. From today only when no other day and no "그", "that" stands there: see below. */
  const shifts = [], shift = (match, more) => shifts.push({ more, from: match.at(-2), to: match.at(-2) + match[0].length });
  const add = (match, y, m, d) => {
    if (!iso(Number(y) || year, m, d) && !iso(year + 1, m, d)) { bad.push({ from: match.at(-2), to: match.at(-2) + match[0].length }); return; }
    const time = Date.parse(iso(year, m, d) || iso(year + 1, m, d)), tense = y ? 0 : tenseAt(match.at(-2));
    const more = y ? 0 : tense < 0 ? (time > today ? -1 : 0) : tense > 0 ? (time < today ? 1 : 0) : time < today - 60 * DAY ? 1 : 0;
    const date = iso(Number(y) || year + more, m, d); put(date, match); if (date && !y) found.at(-1).yearless = true;
    // Without a year, a day more than half a year away can as well be the one of the year next to it.
    if (date && !y && Math.abs(Date.parse(date) - today) > 183 * DAY) found.at(-1).twin = iso(year + more + (Date.parse(date) > today ? -1 : 1), m, d);
  };
  // What was read is blanked out at the same length, so that every place in the text stays right.
  const all = (pattern, use) => { text = text.replace(new RegExp(pattern, "giu"), (...match) => { use(match); return "\u0001".repeat(match[0].length); }); };
  const month = (name) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1, mes = (name) => MESES.indexOf(name.toLowerCase()) + 1;
  const day = (match, more) => { put(new Date(today + more * DAY).toISOString().slice(0, 10), match); found.at(-1).near = true; };
  all("(?<!\\d)(20\\d\\d)[-./] ?(\\d{1,2})[-./] ?(\\d{1,2})(?!\\d)", (m) => add(m, m[1], +m[2], +m[3]));
  all("(?<![\\d-])(20[2-3]\\d)([01]\\d)([0-3]\\d)(?![\\d-])", (m) => add(m, m[1], +m[2], +m[3]));
  // "26.12.15", "26년 12월 15일" and "12/15" are read in Korean text only: elsewhere the day may stand first.
  if (/[가-힣]/.test(text)) {
    all("(?<![\\d.])(\\d\\d)(?:[./-]|년) ?(\\d{1,2})(?:[./-]|월) ?(\\d{1,2})(?:일)?(?![\\d.])", (m) => add(m, `20${m[1]}`, +m[2], +m[3]));
    if (/이사|전입|입주|계약|서명|신고/.test(text)) all("(?<![\\d./])(1[0-2]|0?[1-9])[./]([0-3]?\\d)(?![\\d./]|\\s?(?:m|cm|km|kg|l|톤|미터|센티|평|만|천|백|억|원|%|배|인|층|장|개|대)(?![a-z]))", (m) => add(m, 0, +m[1], +m[2]));
    const digit = "일이삼사오육칠팔구", month = (word) => ({ 유: 6, 시: 10, 십: 10, 십일: 11, 십이: 12 })[word] || digit.indexOf(word) + 1;
    all("(?<![가-힣])(십이|십일|십|시|유|일|이|삼|사|오|육|칠|팔|구)월 ?((?:이|삼)?십)?([일이삼사오육칠팔구])?일(?!요일)", (m) => add(m, 0, month(m[1]), (m[2] ? (m[2].length > 1 ? digit.indexOf(m[2][0]) + 1 : 1) * 10 : 0) + (m[3] ? digit.indexOf(m[3]) + 1 : 0)));
  }
  // "이달 십오일", "지난달 20일", "12월 초하루", "열흘 전".
  const KO_DAY = "(\\d{1,2}|(?:이|삼)?십[일이삼사오육칠팔구]?|[일이삼사오육칠팔구])", koDay = (word) => { if (Number(word)) return Number(word); const digit = "일이삼사오육칠팔구", at = word.indexOf("십"); return at < 0 ? digit.indexOf(word) + 1 : (at ? digit.indexOf(word[0]) + 1 : 1) * 10 + (word[at + 1] ? digit.indexOf(word[at + 1]) + 1 : 0); };
  const ofMonth = (m, word, d) => { const now = new Date(today), more = /지난|저번/.test(word) ? -1 : /다음|내달/.test(word) ? 1 : 0, first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + more, 1)); add(m, first.getUTCFullYear(), first.getUTCMonth() + 1, d); };
  all(`(이달|이번 ?달|지난 ?달|저번 ?달|다음 ?달|내달) ?${KO_DAY}일(?!요일)`, (m) => ofMonth(m, m[1], koDay(m[2])));
  all("(이달|이번 ?달|지난 ?달|저번 ?달|다음 ?달|내달) ?(초하루|보름|스무날)(?:날)?", (m) => ofMonth(m, m[1], { 초하루: 1, 보름: 15, 스무날: 20 }[m[2]]));
  all("(\\d{1,2})월 ?(초하루|스무날)", (m) => add(m, 0, +m[1], m[2] === "초하루" ? 1 : 20));
  // 하루 … 아흐레, 열흘, 열하루 … 열아흐레, 스무날, 스무하루 …: how days are counted in speech.
  const ONES = "하루 이틀 사흘 나흘 닷새 엿새 이레 여드레 아흐레".split(" "), TALLY = Object.fromEntries([...ONES.map((word, i) => [word, i + 1]), ["열흘", 10], ["보름", 15], ["스무날", 20], ...ONES.flatMap((word, i) => [[`열${word}`, i + 11], [`스무${word}`, i + 21]])]), tally = Object.keys(TALLY).sort((a, b) => b.length - a.length).join("|");
  all(`(이달|이번 ?달|지난 ?달|저번 ?달|다음 ?달|내달) ?초?(${tally})(?:날)?(?! ?(?:전|뒤|후))`, (m) => ofMonth(m, m[1], TALLY[m[2]]));
  all(`(\\d{1,2})월 ?초?(${tally})(?:날)?(?! ?(?:전|뒤|후))`, (m) => add(m, 0, +m[1], TALLY[m[2]]));
  all(`(?<![가-힣])(?<!(?:이사|입주|전입|계약)(?: ?날)? ?)(하루|이틀) ?(전|뒤|후)(?!입)`, (m) => shift(m, TALLY[m[1]] * (m[2] === "전" ? -1 : 1)));
  // "크리스마스 이브", "새해 첫날", "지난달 마지막 날": days with a name.
  all("크리스마스 ?이브|성탄(?:절)? ?전야|\\bchristmas eve\\b|\\bnochebuena\\b", (m) => add(m, 0, 12, 24)); all("크리스마스(?: ?날| ?당일)?|성탄절|\\bchristmas(?: day)?\\b|(?:\\bel día de )?\\bnavidad\\b", (m) => add(m, 0, 12, 25)); all("새해 ?첫날|\\bnew year['’]?s day\\b|\\b(?:día de )?año nuevo\\b", (m) => add(m, year + 1, 1, 1));
  all("(이달|이번 ?달|지난 ?달|저번 ?달|다음 ?달|내달) ?(첫|마지막) ?날", (m) => { if (m[2] === "첫") return ofMonth(m, m[1], 1); const now = new Date(today), more = /지난|저번/.test(m[1]) ? -1 : /다음|내달/.test(m[1]) ? 1 : 0; put(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + more + 1, 0)).toISOString().slice(0, 10), m); });
  all("(?<!(?:아니면|이나|또는|거나|인가|혹은) ?)(?:그|바로)?\\s*(다다음|다음) ?날(?!짜)", (m) => shift(m, { 다다음: 2, 다음: 1 }[m[1]]));
  all(`(?<![가-힣])(${tally}|일주일|\\d{1,2} ?일|한 ?주|이 ?주|두 ?주|\\d ?주)(?:은|는|을|를|이|가|만)? ?(먼저|일찍|빨리|앞당|당겨|늦|미뤄|미루|밀려|밀렸|지나고|지나서|더 ?있다)`, (m) => shift(m, (TALLY[m[1]] || (/주/.test(m[1]) ? 7 * (parseInt(m[1]) || { 이: 2, 두: 2 }[m[1][0]] || 1) : parseInt(m[1]))) * (/먼저|일찍|빨리|당/.test(m[2]) ? -1 : 1)));
  all(`(?<![가-힣])(${tally}) ?(전|뒤|후)(?!입)`, (m) => { if (!/^(?:하루|이틀)$/.test(m[1])) shift(m, TALLY[m[1]] * (m[2] === "전" ? -1 : 1)); });
  all(`(?<![가-힣\\d])((?:이|삼)?십[일이삼사오육칠팔구]?|[삼사오육칠팔구])일 ?(전|뒤|후)(?!입)`, (m) => shift(m, koDay(m[1]) * (m[2] === "전" ? -1 : 1)));
  all("(내년|올해|작년) ?(\\d{1,2})월 ?(\\d{1,2})일", (m) => add(m, year + { 내년: 1, 올해: 0, 작년: -1 }[m[1]], +m[2], +m[3]));
  all("(?:(20\\d\\d)년 ?)?(\\d{1,2})월 ?(\\d{1,2})일", (m) => add(m, m[1], +m[2], +m[3]));
  all(`\\b(\\d{1,2}) de (${MESES.join("|")})(?:,? (?:de |del )?(20\\d\\d))?`, (m) => add(m, m[3], mes(m[2]), +m[1]));
  // "January 4 or 5" names two days.
  all(`\\b${MONTH} (\\d{1,2})(?:st|nd|rd|th)? ?(?:or|and|to|-|–) ?(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\d| ?(?:am|pm|:))(?:,? (20\\d\\d))?`, (m) => { add(m, m[4], month(m[1]), +m[2]); add(m, m[4], month(m[1]), +m[3]); });
  all(`\\b${MONTH} (\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? (20\\d\\d))?`, (m) => add(m, m[3], month(m[1]), +m[2]));
  const ORDINALS = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth twenty-first twenty-second twenty-third twenty-fourth twenty-fifth twenty-sixth twenty-seventh twenty-eighth twenty-ninth thirtieth thirty-first".split(" "), nth = [...ORDINALS].sort((a, b) => b.length - a.length).join("|");
  all(`\\b${MONTH} (?:the )?(${nth})\\b(?:,? (20\\d\\d))?`, (m) => add(m, m[3], month(m[1]), ORDINALS.indexOf(m[2].toLowerCase()) + 1));
  all(`\\b(${nth}) (?:of )?${MONTH}\\b(?:,? (20\\d\\d))?`, (m) => add(m, m[3], month(m[2]), ORDINALS.indexOf(m[1].toLowerCase()) + 1));
  all(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MONTH}\\b(?:,? (20\\d\\d))?`, (m) => add(m, m[3], month(m[2]), +m[1]));
  const NUMBER = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20 }, count = `(\\d{1,2}|${Object.keys(NUMBER).join("|")})`, number = (word) => Number(word) || NUMBER[word.toLowerCase()];
  const RULE = "(?! (?:that )?(?:i |we |you |the |my |our |a )?(?:mov|sign|tomorrow|yesterday|arriv|report))";
  all(`\\b(?:by )?${count} (day|week)s? (later|after(?:wards?)?|before|earlier|early|late)(?: that| then)?\\b${RULE}`, (m) => shift(m, number(m[1]) * (/week/i.test(m[2]) ? 7 : 1) * (/before|earl/i.test(m[3]) ? -1 : 1)));
  all(`(?<!\\bor (?:on )?)\\bthe (?:very )?(day|week) (after|before)(?: that| then)?\\b${RULE}`, (m) => shift(m, (/week/i.test(m[1]) ? 7 : 1) * (/before/i.test(m[2]) ? -1 : 1)));
  all("(?<!\\bor (?:the |on the )?)\\b(?:next|following) day\\b", (m) => shift(m, 1));
  all(`\\b(?:slipped|moved|pushed|delayed|postponed) (?:back )?by ${count} (day|week)s?`, (m) => shift(m, number(m[1]) * (/week/i.test(m[2]) ? 7 : 1)));
  all(`(?<!\\p{L})(?:(\\d{1,2}|un|una|${Object.keys(SPOKEN).join("|")}) (d[ií]as?|semanas?)|(?:el|al) (d[ií]a)) (despu[eé]s|m[aá]s tarde|antes|siguiente)(?: de eso)?(?! de )`, (m) => shift(m, (m[1] ? Number(m[1]) || { un: 1, una: 1, ...SPOKEN }[m[1].toLowerCase()] : 1) * (/sem/i.test(m[2] || "") ? 7 : 1) * (/antes/i.test(m[4]) ? -1 : 1)));
  all(`\\b${count} (day|week)s? ago\\b`, (m) => day(m, -number(m[1]) * (/week/i.test(m[2]) ? 7 : 1)));
  all(`\\bin ${count} (day|week)s?\\b`, (m) => day(m, number(m[1]) * (/week/i.test(m[2]) ? 7 : 1)));
  all(`\\bhace (\\d{1,2}|un|una|${Object.keys(SPOKEN).join("|")}) (d[ií]as?|semanas?)(?!\\p{L})`, (m) => day(m, -(Number(m[1]) || { un: 1, una: 1, ...SPOKEN }[m[1].toLowerCase()]) * (/sem/i.test(m[2]) ? 7 : 1)));
  all(`\\b(?:been|is) ${count} (day|week)s? since\\b`, (m) => day(m, -number(m[1]) * (/week/i.test(m[2]) ? 7 : 1)));
  all("(\\d{1,2}) ?(일|주)(?:이|가)? ?(?:됐|되었|된|지났|지난)", (m) => day(m, -m[1] * (m[2] === "주" ? 7 : 1)));
  all("일주일 ?(뒤|후|전)(?!입)", (m) => shift(m, m[1] === "전" ? -7 : 7));
  all("(\\d{1,2}) ?(일|주) ?(뒤|후|전)(?!입)", (m) => shift(m, m[1] * (m[2] === "주" ? 7 : 1) * (m[3] === "전" ? -1 : 1)));
  all(`\\b(${Object.keys(SPOKEN).join("|")}) de (${MESES.join("|")})(?:,? (?:de |del )?(20\\d\\d))?`, (m) => add(m, m[3], mes(m[2]), SPOKEN[m[1].toLowerCase()]));
  all("\\bday before yesterday\\b|그저께|그제(?!서)|\\banteayer\\b|\\bantes de ayer\\b", (m) => day(m, -2)); all("글피", (m) => day(m, 3));
  all("\\bday after tomorrow\\b|모레|\\bpasado mañana", (m) => day(m, 2));
  all("\\btomorrow\\b|내일|(?<!\\bla |\\bpor la )\\bmañana(?![\\p{L}])", (m) => day(m, 1));
  all("\\byesterday\\b|어제|\\bayer\\b", (m) => day(m, -1));
  const named = found.length;
  all("\\btoday\\b|오늘|\\bhoy\\b", (m) => { day(m, 0); if (named) found.at(-1).today = true; });
  // A count of days hangs on another day when one stands there or "그", "that" points at one. Then it is never counted from today:
  // the day it can mean is offered, and asked for. Alone it is counted from today, and "two days later" alone from a day nobody named.
  const calendar = found.filter((one) => !one.near), moved = [];
  for (const one of shifts) {
    const lead = spoken.slice(0, one.from), own = spoken.slice(one.from, one.to), points = /그\s*$/.test(lead) || /^\s*그|that|eso/i.test(own), alone = /(?:전|뒤|후)$/.test(own) || /^오늘/.test(spoken.slice(Math.max(0, one.from - 4), one.from).trim());
    const anchor = calendar.filter((other) => other.to <= one.from).at(-1) || calendar[0];
    if (!anchor && !points && alone) { found.push({ date: new Date(today + one.more * DAY).toISOString().slice(0, 10), from: one.from, to: one.to, near: true }); continue; }
    moved.push(one.more); bad.push({ from: one.from, to: one.to, guess: anchor ? new Date(Date.parse(anchor.date) + one.more * DAY).toISOString().slice(0, 10) : "", anchor: anchor?.date || "" });
  }
  found.sort((a, b) => a.from - b.from);
  // "Not today but ten days ago", "어제 말고 열흘 전에": the day that is denied is no day of the message, once another one stands there.
  const denied = (one) => DENIED_AFTER.test(spoken.slice(one.to)) || DENIED_BEFORE.test(spoken.slice(0, one.from)), kept = found.filter((one) => !denied(one));
  // Every day that stands there is denied and the right one cannot be read: a day to ask about, never the denied one.
  if (found.length && !kept.length) { bad.push(...found.map(({ from, to }) => ({ from, to }))); found.length = 0; }
  if (kept.length && kept.length < found.length) {
    // Only the day and the word that denies it go. The verb between them still says what the days are of.
    const blank = (part) => part.replace(/\bnot\b|n['’]?t\b|(?<!\p{L})no(?!\p{L})|(?:이|가|은|는)?\s*(?:말고|말구|아니고|아니라|아니구|아니에요|아니었)|\b(?:but|sino)\b/giu, (hit) => " ".repeat(hit.length));
    for (const one of found) if (!kept.includes(one)) { const from = spoken.slice(0, one.from).search(DENIED_BEFORE), tail = DENIED_AFTER.exec(spoken.slice(one.to))?.[0] || "", start = from < 0 ? one.from : from; text = text.slice(0, start) + blank(text.slice(start, one.from)) + " ".repeat(one.to - one.from) + blank(tail) + text.slice(one.to + tail.length); }
    text = text.replace(/(?<!\p{L})no(?= (?:me|nos) mud)/giu, "  ");
    found.splice(0, found.length, ...kept);
  }
  return { text, moved, bad, found: found.sort((a, b) => a.from - b.from) };
}
/** What follows a day that is not meant. */
/** What stands before a day that is not meant: "not", "I didn't move", "it wasn't", "no me mudé". */
const DENIED_BEFORE = /\b(?:not|(?:did|was)(?:n['’]?t| not)(?: (?:move|sign)(?: in)?)?) (?:on )?(?:the )?$|(?<!\p{L})no (?:me |nos )?(?:mudé|mudamos|fue|firmé|firmamos) (?:el )?$/iu;
const DENIED_AFTER = /^\s*(?:에|날)?\s*(?:(?:이사|전입|입주|계약|서명|옮)[가-힣]{0,3} ?(?:게|건|것|거|날)?)?(?:(?:이|가|은|는)?\s*(?:말고|말구|아니고|아니라|아니구|아니에요|아니었)|,?\s*(?:but|sino)(?!\p{L}))/iu;
/** The calendar dates a text names. */
export const datesIn = (text, today) => [...new Set(daysAt(text, today).found.map((one) => one.date))];

// ---- Which day is which. The day a lease was signed is not the day somebody moves.

const SPLIT = /[.!?;,\n]|\b(?:and|but|then|while|y|pero|luego)\b|(?<=[가-힣](?:(?<!신)고|며|는데|은데|지만|어서|아서|해서))\s/giu;
/** The pieces of a text that each say one thing, with their places. */
function clausesOf(text) {
  const parts = [];
  let from = 0;
  for (const match of text.matchAll(SPLIT)) { parts.push([from, match.index]); from = match.index + match[0].length; }
  parts.push([from, text.length]);
  return parts.filter(([a, b]) => text.slice(a, b).trim());
}
const ROLE = new RegExp([
  "(?<sign>\\bsign(?:ed|ing|s)?\\b|\\bcontract(?:ed)?\\b|계약|서명|\\bfirm(?:é|e|ó|ado|amos|ar|o)(?!\\p{L})|\\bcontrato\\b)",
  "(?<move>\\bmov(?:e|ed|ing|es)\\b|이사|입주|전입|(?:방|집|짐) ?(?:바꿨|옮겼)|(?:거소|주소|체류지)(?:를)? ?이전(?:한|했)|\\bm[eu]?\\s?mud(?:o|é|e|a|ar|amos)(?!\\p{L})|\\bmud(?:o|é|e|a|ar|arme|amos|anza)(?!\\p{L}))",
  "(?<other>\\breport(?:ed|ing|s)? (?:my |the |this )?mov\\w*|\\breport\\w*|신고|\\bdeclar\\p{L}*|\\bexpir\\w*|\\bvalid\\b|\\bborn\\b|\\bbirthday\\b|\\bvisit\\w*|\\btrip\\b|\\bstart(?:s|ed)?\\b|\\bbegins?\\b|\\bends?\\b|\\bremind\\b|\\bcall\\b|\\bdeliver\\w*|\\bmarr(?:y|ied|iage)\\b|\\bwedding\\b|\\bbirth\\b|\\bnaci(?:ó|miento)|\\bcasa(?:mos|rme|ron)\\b|결혼|출생|태어|출산|\\bthrow\\w*|\\bdispos\\w*|\\brecycl\\w*|버리|버려|버릴|내놓|배출|\\btir(?:o|ar)\\b|만료|생일|시작|끝나|\\bvence\\b|\\bempieza\\b)",
].join("|"), "giu");
const rolesIn = (text) => [...text.matchAll(ROLE)].map((match) => ({ at: match.index, role: Object.entries(match.groups).find(([, hit]) => hit)[0] }));

/** "잔금은 12월 30일 이사는 1월 2일": a noun right before a day says what the day is. An unknown noun makes it a day of something else. */
function topicOf(lead, second) {
  const word = /((?:[가-힣]+ )?날(?:은|는)?|[가-힣]+)\s*$/.exec(lead)?.[1] || "", marked = /(?:은|는|일|날)$/.test(word), first = /^\s*[가-힣]/.test(lead);
  if (!word || (!marked && !first) || new RegExp(`^(?:저|나|제가|우리|저희|지금|이제|오늘|다음|이번|오는|내년|올해|혹시|그럼|${KIN_KO})`).test(word) || new RegExp(`${KIN_KO}(?:은|는)$`).test(word)) return null;
  const role = rolesIn(word)[0];
  return role || (marked || (second && !/(?:요|다|고|에|서|로|며|데)$/.test(word)) || /만료|잔금/.test(word) ? { role: "other" } : null);
}
/** The days of a text by what they are: the move, the signing, something else, or not said. */
function daysOf(text, today) {
  const { text: plain, found } = daysAt(text, today);
  const clauses = clausesOf(plain), whole = new Set(rolesIn(plain).map((one) => one.role));
  const days = { move: [], sign: [], other: [], open: [], signs: whole.has("sign") };
  const spots = [];
  for (const { date, from, to, today: now } of found) {
    if (/\bnot (?:on )?(?:the )?$/i.test(plain.slice(0, from)) || /^(?:이|가)? ?아니(?:고|라|에|야|요)/.test(plain.slice(to))) continue;
    const [a, b] = clauses.find(([start, end]) => start <= from && from < end) || [0, plain.length];
    const roles = rolesIn(plain.slice(a, b)), before = roles.filter((one) => one.at + a < from), after = roles.filter((one) => one.at + a >= to);
    // Korean puts the verb last, English and Spanish mostly before the date.
    const korean = /[가-힣]/.test(plain.slice(a, b)), topic = korean && !(/^\s*(?:에|날)?\s*(?:이사|전입|입주|계약)/.test(plain.slice(to)) && !/(?:은|는|일|날)\s*$/.test(plain.slice(a, from)) && found.some((one) => one.from >= a && one.from < from)) && topicOf(plain.slice(a, from), found.some((one) => one.from >= a && one.from < from));
    const near = topic ? topic : korean ? (after[1] && after[1].at - after[0].at <= 4 && !/마감|기한|언제|며칠|몇 ?일|날짜|까지/.test(plain.slice(to, b)) ? after[1] : after[0]) || before.at(-1) : before.at(-1) || after[0];
    // "Today" beside other days counts only where it is the day of an act of its own: "I signed today and move on January 20".
    if (now && (!["sign", "move"].includes(near?.role) || found.some((one) => !one.today && one.from >= a && one.from < b))) continue;
    spots.push([date, near?.role]);
  }
  const known = spots.some(([, role]) => role === "move");
  for (const [date, near] of spots) {
    // Once a day is said to be the moving day, a day of something else is no second one.
    const role = near || (whole.size === 1 && !known ? [...whole][0] : "open");
    if (!days[role].includes(date)) days[role].push(date);
  }
  return days;
}

/** The days a weekday name can mean, or [] when none is named. "Last Friday" is the one before today. */
function weekdaysIn(text, today) {
  return WEEKDAYS.flatMap((names, i) => {
    const hit = new RegExp(`(last |지난 ?주? ?)?(?:\\b${names[0]}\\b|${names[1]}|\\b${names[2]}(?!\\p{L}))( pasado)?`, "iu").exec(text);
    if (!hit) return [];
    const ahead = (i - new Date(today).getUTCDay() + 7) % 7, back = hit[1] || hit[2];
    return (back ? [ahead - 7] : [ahead, ahead + 7, ahead + 14].slice(ahead ? 0 : 1, ahead ? 2 : 3)).map((more) => new Date(today + more * DAY).toISOString().slice(0, 10));
  });
}

// ---- Who the visitor is. Only what they say of themselves counts, and "not a foreigner" is no foreigner.

const STATUS = {
  // A card that is still to come, lost or run out: nobody can say from here which rule holds.
  pending: /거소 ?신고(?:를|는)? ?(?:아직 ?)?(?:안|못)|(?:등록|거소증|등록증|카드|비자)(?:을|를|은|이|가)? ?(?:신청 ?중|신청했|신청하고|만료(?!\s*(?:는|일|예정))|분실|잃어)|\b(?:no|without|w\/o)(?: an?| my)? (?:arc|(?:residence|registration|alien registration) card)|\b(?:arc|card|registration)\b[^.?!]{0,20}\b(?:pending|expired|lost)\b|\b(?:applied|applying|waiting) for (?:my |an? |the )?(?:arc|residence card|registration card|alien registration)|\boverstay\w*|\bsin (?:la |mi )?tarjeta\b/giu,
  // On a short visit, or not registered: Article 36 of the Immigration Act speaks of registered foreigners only.
  visitor: /\b[ABC]-?[1-9]\b(?! ?(?:paper|size|sheet))|\b(?:tourist|short[- ]term) visa\b|\btourists?\b|\bvisa[- ]?(?:free|waiver)\b|\bK-?ETA\b|\b(?:not|never|un)[- ]?(?:yet )?registered(?: (?:as a foreign\w*(?: resident)?|foreign\w*(?: resident)?|in korea|with immigration|yet|resident))?(?=\s*(?:$|[.,;!?]|\b(?:and|but|so)\b))|미등록|(?:외국인 ?)?등록(?:을|이|은)? ?(?:아직 ?)?(?:안 ?(?:했|한|돼|되)|하지 않|되지 않|못 ?했)|관광 ?비자|단기 ?비자|관광객|\bturistas?\b|\bvisado de turista\b|\bno (?:estoy|estamos) registrad[oa]s?\b/giu,
  overseas: /\bF-?4\b|domestic residence (?:card|report)|(?:overseas|ethnic) koreans?|foreign[- ]national(?:ity)? koreans?|korean (?:with|of|who has) (?:a |an )?(?:foreign|other|another|us|american) (?:nationality|passport|citizenship)|거소|재외동포|외국국적|외국 국적 동포|corean[oa] (?:con|de) (?:nacionalidad|pasaporte) (?:extranjer[oa]|estadounidense)/giu,
  foreigner: /\bforeign(?:ers?| residents?| nationals?)?\b(?! (?:citizen|currency|language))|\bexpats?\b|\bresidence card|alien registration|\bARC\b|\b(?:[DEGH]-?\d{1,2}|F-?[1-356])(?= ?(?:visa|card|비자))|\b(?:[DEGH]-\d{1,2}|F-[1-356])(?!\d)|외국인|외국 ?사람|외국 ?국적(?! ?동포)|\bextranjer[oa]s?\b|tarjeta de residencia/giu,
  citizen: /(?<=\b(?:wife|husband|son|daughter|partner|mother|father|spouse) is (?:a )?)korean\b(?![- ](?:american|canadian|chinese|russian))|(?<=(?:^|[,.;])\s*)korean(?=\s*(?:$|[,.;?]))|\bkorean (?:citizens?|nationals?|citizenship)\b(?! of)|\bnacionalidad (?:sur)?coreana\b|\bcitizens? of (?:south )?korea\b|\b(?:i['’]?m|i am|we are|we['’]re) (?:not )?(?:a |both )?(?:south )?korean\b(?![- ](?:american|canadian|australian|chinese|russian|with (?:an? )?\w+ (?:nationality|passport|citizenship)|by|descent|adoptee|language|speaker))|내국인|한국인|대한민국 국민|한국 ?국적|한국 사람|\bciudadan[oa]s? (?:sur)?corean[oa]s?|\bsoy (?:sur)?corean[oa]\b(?! (?:con|de|estadounidense))/giu,
};
const KIN_KO = "(?:아내|부인|와이프|남편|배우자|여자친구|남자친구|친구|룸메이트|집주인|임대인|부모님?|어머니|아버지|가족|아이|아들|딸|자녀|동생|언니|오빠|누나|형)";
const HOME = {
  owns: /\b(?:i|we) (?:now |already )?(?:do not |don['’]?t )?own\b|\bown(?:ed)? (?:it|the|my|our)\b|\bmy own (?:home|house|flat|apartment|place)\b|homeowner|\b(?:bought|buying|purchased) (?:(?:it|this|a|the|my|our|new|own) ?)*(?:home|house|flat|apartment|place|condo)\b|자가|매매|집을 ?(?:샀|사서)|\b(?:casa|piso|apartamento) propi[oa]\b|\b(?:soy|es|somos) (?:el |la )?(?:dueñ[oa]|propietari[oa])\b|(?:^|\bsoy\b[^.;?!]{0,30})\s*\bpropietari[oa]s?\s*$|\bcasa propia\b|\bcompr(?:é|amos|ado) (?:la|una|mi|el|un) (?:casa|piso|apartamento)/giu,
  rents: /세를 ?들|\brent(?:s|ed|ing|al|er)?\b|\blease\b|\b(?:am|i['’]?m|as) (?:a|the) tenant\b|jeonse|wolse|월세|월셋|전세|전셋|임대(?!인)|임차|세 ?들|\balquil\w*|\barrend\w*|\barriendo\b|\binquilin[oa]\b/giu,
};
const NOT_BEFORE = /(?:\bnot\b|\bno(?! (?:i|i['’]m|we|it)\b)|n['’]t\b|\bdont\b|\bnever\b|\bneither\b|\bnor\b|\bwithout\b|\bsin\b|\bni\b|\btampoco\b)(?:\s+[\p{L}'’-]+){0,4}\s*$/iu;
/** "Not a citizen or a foreigner" denies both. */
const NOT_OR = /(?:\bnot\b|n['’]t\b|\bneither\b|\bno (?:soy|somos|tengo)\b|\bni\b)[^.;!?]*\b(?:or|nor|ni|o)\s+(?:an?\s+|the\s+|un[ao]?\s+|on\s+)?(?:registered\s+)?$/iu;
const BOTH_AFTER = /^\s*(?:도|이나|이거나)\s[^.!?]*(?:아니|아닌|아닙|아녜)/;
const NOT_AFTER = /^어? ?살지 ?않|^\s*(?:카드|비자|동포|자격|신분|국적|계약)?(?:이|가|은|는|도|로)?\s*(?:아니|아닌|아닙|아녜|아녀|없|안 )/;
const PAST = /\b(?:was|were|used to be|formerly|former|ex|era)\b(?:\s+[\p{L}'’-]+){0,3}\s*$/iu;
const IF = /\bif\b|\bwhether\b|\bfor\b(?! me)|만약|라면|이면|\bsi\b/i;
const PERSON = /(?<!\bwith )\b(?:my|his|her|their|our|the|a) (?:[a-z]+ ){0,2}?(?:wife|husband|spouse|partner|girlfriend|boyfriend|friend|landlord|landlady|roommate|flatmate|boss|mother|father|mom|dad|parents|son|daughter|brother|sister|cousin|colleague|neighbou?r|child|kids?|children|owner|agent)\b|\b(?:he|she|they)\b|(?:아내|남편|친구|집주인|임대인|부모님|어머니|아버지|와이프|배우자|룸메이트|아이|아들|딸|자녀|동생|언니|오빠|누나|형)(?:는|은|가|이|도)(?=\s)|(?<!con )\bmi (?:esposa|esposo|marido|mujer|pareja|amig[oa]|caser[oa]|madre|padre|hij[oa]|herman[oa])\b/giu;
/** Everybody a message can name beside its writer. */
const PEOPLE = new RegExp([
  "\\b(?:wife|husband|hubby|spouse|partner|girlfriend|boyfriend|fianc[eé]e?|friend|roommate|flatmate|housemate|mother|father|mom|mum|dad|parent|son|daughter|brother|sister|sibling|cousin|nephew|niece|uncle|aunt|grand(?:ma|pa|mother|father|parent|son|daughter|child)|colleague|coworker|co-worker|neighbou?r|child|children|kid|baby|toddler|family|families|in-laws?|relative)s?(?:['’]s?)?\\b(?!['’]?s? (?:toilet|bed|chair|desk|bike|crib))",
  "\\b(?:he|she|both of us|one of us|all of us|we both|we all|the other)\\b|\\bthey (?:have|has|hold|are|move|moved|live)\\b",
  "(?<![가-힣])(?:우리 ?|제 ?|내 ?)?(?:아내|집사람|부인|와이프|남편|신랑|배우자|여자 ?친구|남자 ?친구|여친|남친|친구|룸메(?:이트)?|부모|어머니|아버지|엄마|아빠|장모|장인|시어머니|시아버지|시부모|할머니|할아버지|이모|고모|삼촌|조카|사촌|가족|식구|아이(?=[는가도들와랑의만한 ,.]|$)|애(?=[는가도들만랑] ?|\\s)|아기(?=[는가도와랑의만 ])|아들|딸(?=[은이도과이들만 ])|자녀|동생|여동생|남동생|언니|오빠|누나|형(?=[은이도님제과 ])|손자|손녀|며느리|사위|동료)",
  "(?<!(?:과태료|벌금|기한|신고|비용|값|정산|요금)(?:을|를|은|는)? ?)둘 ?다|둘이|각자",
  "(?<!\\p{L})(?:espos[oa]|marido|mujer|pareja|novi[oa]|amig[oa]|padre|madre|papá|mamá|hij[oa]|herman[oa]|suegr[oa]|cuñad[oa]|abuel[oa]|tí[oa]|prim[oa]|sobrin[oa]|niet[oa]|compañer[oa]|bebé|niñ[oa]|familia)s?(?!\\p{L})|\\b(?:los dos|las dos|ambos|ambas|ella)\\b",
].join("|"), "iu");
/** These move nowhere. They count only when the message says a status of theirs. */
const OTHERS = /\b(?:landlord|landlady|owner|agent|boss|employer|teacher|tenant)\b[^.;!?]*?\b(?:is|has|holds|from)\b|집주인|임대인|사장님|부동산|(?<!\p{L})(?:caser[oa]|jef[ea]|dueñ[oa])(?!\p{L})/iu;
/** A card or a registration that is still to come, lost, run out or not there. */
const UNSURE = [
  /외국인 ?등록(?:을|이|은|만)?\s*(?:준비|예약|심사|진행|접수)|\btramitando\b[^.?!,;]{0,30}(?:tarjeta|registro)|\b(?:arc|registration) appointment\b|\bundocumented\b|\bsin papeles\b|\bindocumentad[oa]|불법 ?체류|(?:등록증|거소증|카드)(?:이|가|은|는)?[^.?!,]{0,14}(?:나온|나올|나와|받을|받으면|올 ?예정)/iu,
  /(?:등록증|거소증|거소 ?신고증?|외국인 ?등록|카드|비자|(?<!전입 ?)(?<!임대차 ?)(?<!번호 ?)등록)(?:만|을|를|이|가|은|는|도)*\s*(?:신청|발급|갱신|재발급|신고|준비|예약|심사|진행|접수)?(?:을|를|이|가|은|는|도)?\s*(?:만 ?해|아직|없|대기|처리|분실|잃|만료(?!\s*(?:는|일|예정))|기다|안 ?(?:나|했|한|받|됐|된|되|왔|돼)|못 ?(?:받|했|한)|전(?:이|에|인|입|$|\s)|중(?:이|인|입|$|\s)|했는데 ?아직)/u,
  /아직[^.?!,]{0,14}(?:외국인 ?등록|등록증|거소증|거소 ?신고|카드)|(?:카드|등록증)[^.?!,]{0,6}(?:도 ?)?(?:없|아직)/u,
  /\b(?:registration|arc|(?:residence|alien|registration|foreigner) card|(?<=my )card|visa|residency)\b[^.?!,;]{0,30}(?:\b(?:pending|still|process\w*|wait\w*|not|expired?|lost|stolen|coming|yet)\b|n['’]t\b)/i,
  /\b(?:wait\w*|applied|applying|appl(?:y|ication)|lost|expired|before)\b[^.?!,;]{0,30}\b(?:arc|card|(?<!lease )(?<!address )registration|registered|visa)\b/i,
  /(?:\b(?:not|never|no|without|w\/o|neither|nor|used to|formerly)\b|n['’]t\b|\bdont\b)[^.?!,;]{0,24}\b(?:(?:un)?registered(?! (?:my|our|the|it|this|that|mail))|arc|(?:residence|alien registration|registration|foreigner) card|\bcard)\b/i,
  /(?:(?<!\p{L})(?:sin|no (?:tengo|tenemos|tiene|estoy|estamos|está)|todavía no|aún no|esperando|perd[ií]|solicit(?:é|ado|ando))(?!\p{L}))[^.?!,;]{0,40}(?:tarjeta|registrad[oa]|registro|visado|extranjero|\bARC\b)/iu,
  /(?:tarjeta|registro|visado|\bARC\b)[^.?!,;]{0,30}(?:(?<!\p{L})(?:trámite|pendiente|caducad[oa]|perdid[oa]|todavía|aún)(?!\p{L}))/iu,
];
/** Said by the visitor of themselves alone, with "registered", a card or a citizenship: the word "foreigner" beside an F-4 card names the same person. */
const ONLY_WORD = /\bforeign(?:er|er resident| resident| national)\b|(?<!등록 ?)외국인(?! ?등록)|(?<!\p{L})extranjer[oa](?! registrad)|^expats?\b|외국 ?(?:사람|국적)/iu;
const PLAIN_KOREAN = /(?<![가-힣])국민(?=\s*(?:인데|이고|이에요|입니다|전입|이사|지난|,|\.))|(?:^|[.;,!?]\s*)korean (?=(?:here|tenant|homeowner|owner|renter|and|with a lease)\b)|\bas a korean\b|(?:^|[^\p{L}])(?:sur)?corean[oa](?=\s*[,.])/giu;

const SELF = /\bI\b|\bi['’]?m\b|\bwe\b|\bme\b(?! mud)|(?:^|\s)(?:저|나|제가|내가|저희|우리)(?:는|도|가)?(?=\s)|\byo\b|\bsoy\b/giu;

/** A subject this page has no word for: "my nephew is", "조카는". What follows is said of that person. */
const SOMEONE = /\b(?:my|our|his|her|their|the) (?:\w+ )?(?!(?:status|visa|card|nationality|citizenship|passport)\b)\w+ (?=(?:is|has|holds|was)\b)|(?<![가-힣])(?!(?:저|나|제|내|우리|저희|본인|비자|카드|국적|신분|자격|상태|지금|현재|이제|이번|원래|여기|체류|이사|신고)[은는이가도])[가-힣]{1,6}(?:은|는|이|가|께서)(?= ?(?:등록|외국|한국|F-?4|재외|대한|내국|국내|거소|동포))/giu;
/** Somebody else is or has it: "Minho is Korean". "My status is" and "there is" are no persons. */
const THIRD = /(?<!\b(?:status|visa|card|nationality|citizenship|passport|it|this|that|there|here|which|what|who) )\b(?:is|has|holds|carries)\b|(?<!\p{L})(?:es|tiene|son|tienen)(?!\p{L})/iu;
/** A nationality word that none of the patterns for the visitor's own took. */
const LEFTOVER = /\bkoreans?\b(?! (?:language|speaker|lease|address|law|rules?|phone|won|bank|government|name|immigration|community|only|text|age|style|landlord))|한국 ?(?:인|사람|국적)|내국인|(?<!\p{L})(?:sur)?corean[oa]s?(?!\p{L})/iu;

/** Which kinds a text says of the visitor and which it denies. */
function claims(text, kinds) {
  const yes = new Set(), no = new Set(); let other = "";
  for (const [a, b] of clausesOf(text)) {
    let clause = text.slice(a, b);
    // Who rents is told anew in each sentence: "My wife is a foreigner. We rent."
    if (/[.!?\n]\s*$/.test(text.slice(0, a))) other = "";
    const people = [...[...clause.matchAll(PERSON), ...clause.matchAll(SOMEONE)].map((match) => [match.index, match[0].trim()]), ...[...clause.matchAll(SELF)].map((match) => [match.index, ""])].sort((x, y) => x[0] - y[0]), before = other;
    for (const [kind, pattern] of Object.entries(kinds)) {
      for (const match of [...clause.matchAll(pattern)]) {
        // The match may hold the "I" itself.
        const about = people.filter(([at]) => at <= match.index).at(-1), who = about ? about[1] : before, lead = clause.slice(0, match.index), tail = clause.slice(match.index + match[0].length);
        if (who || supposed(lead, tail)) continue;
        (denies(lead, match[0], tail) ? no : yes).add(kind);
      }
      clause = clause.replace(pattern, (hit) => "\u0001".repeat(hit.length));
    }
    if (people.length) other = people.at(-1)[1];
  }
  return { yes, no };
}
const supposed = (lead, tail) => IF.test(lead) || /^(?:이|인)?(?:라면|면(?=\s|$))/.test(tail) || PAST.test(lead) || /^이?었|^였/.test(tail);
const denies = (lead, hit, tail) => NOT_BEFORE.test(lead) || NOT_OR.test(lead) || BOTH_AFTER.test(tail) || /\bnot\b|n['’]t\b|\bdont\b/i.test(hit) || NOT_AFTER.test(tail);

/**
 * What one message says of status. This is the only place where a status can become the visitor's own, and it does so only
 * when the message names one person and one status and leaves no doubt about it. { kind }: that one. { mixed }: more than
 * one person or status, or one that is denied, pending, supposed or somebody else's. { people }: others are named, without
 * a status. { none }: the visitor says that they are not registered.
 */
export function statusIn(text) {
  const kinds = new Set(), people = PEOPLE.test(text); let doubt = UNSURE.some((one) => one.test(text)), rest = text, else_ = false;
  if (new RegExp(STATUS.pending.source, "iu").test(text) || PENDING(text)) doubt = true;
  const none = new RegExp(STATUS.visitor.source, "iu").test(text); rest = rest.replace(STATUS.visitor, " ");
  for (const [a, b] of clausesOf(rest)) {
    let clause = rest.slice(a, b);
    for (const [kind, pattern] of [["overseas", STATUS.overseas], ["citizen", STATUS.citizen], ["citizen", PLAIN_KOREAN], ["foreigner", STATUS.foreigner]]) {
      for (const match of [...clause.matchAll(pattern)]) {
        const lead = clause.slice(0, match.index), tail = clause.slice(match.index + match[0].length);
        if (supposed(lead, tail) || denies(lead, match[0], tail)) doubt = true;
        kinds.add(kind === "foreigner" && ONLY_WORD.test(match[0] + tail.slice(0, 14)) && !/등록|registered/i.test(match[0]) && !/(?:등록 ?|registered )$/i.test(lead) ? "word" : kind);
        if (OTHERS.test(clause) || clause.search(SOMEONE) >= 0 || THIRD.test(lead)) else_ = true;
      }
      clause = clause.replace(pattern, (hit) => "\u0001".repeat(hit.length));
    }
    if (LEFTOVER.test(clause)) { else_ = true; if (!kinds.size) kinds.add("citizen"); }
  }
  // "Foreigner" alone, or a visa without a card, does not say which rule holds.
  if (kinds.has("word")) { kinds.delete("word"); if (!kinds.size || kinds.has("citizen")) { kinds.add("foreigner"); else_ = true; } }
  if (!kinds.size && !doubt && !none && !ENDED.test(text)) return people ? { people } : {};
  // A visa, studies or the word "foreigner" say nothing of a registration. The rule of the registered holds only for a card in hand or a
  // registration that is said to be done, the rule of the F-4 only for a card or a domestic residence report.
  const over = ENDED.test(text) && !kinds.has("citizen") && !/지금은 ?(?:등록|외국인등록)|\bnow registered\b|\bregistered now\b/i.test(text), shown = kinds.size === 1 && (kinds.has("citizen") || (kinds.has("overseas") ? REPORTED : REGISTERED).test(text));
  if (people || else_ || doubt || none || over || !shown || kinds.size > 1) return { mixed: true, people, pending: !people && !kinds.has("citizen") && (over ? "ended" : PENDING(text) && (kinds.has("overseas") ? "ended" : "pending")), none: none && !people && !kinds.has("citizen") && !kinds.has("overseas") };
  return { kind: [...kinds][0] };
}
/** A card in hand, or a registration said to be done. */
const REGISTERED = /등록 ?외국인|외국인 ?등록증|(?<!미)등록증(?:이|을|도|은)? ?(?:있|가지|갖|소지|받|들고|보유)|외국인 ?등록(?:을|은|이|도)? ?(?:했|햇|있|하고 ?살|한 ?(?:사람|상태)|돼|되어|된|완료|마쳤|마친|끝)|등록(?:을|은|이)? ?(?:완료|마쳤|마친|했)|\bregistered\b|\b(?:arc|(?:residence|alien registration|registration|foreigner) card)\b|\bregistrad[oa]s?\b|\btarjeta (?:de )?(?:residencia|registro|extranjer)|\bcarné de extranjer/iu;
const REPORTED = /거소증|거소 ?신고(?:증|자|(?:를|는|도)? ?(?:했|한|하고|완료|마쳤|마친|해 ?놨|돼|된))|국내 ?거소|\bdomestic residence (?:card|report)|\bF-?4 (?:\w+ )?card\b|F-?4 ?카드|\btarjeta (?:F-?4|de residencia)|거소 ?(?:이전|변경)/iu;
/** A card or a registration that has ended, was refused, given back or is only booked. */
const ENDED = /(?:외국인 ?등록|등록증|거소증|거소 ?신고|(?<!전입 ?)(?<!임대차 ?)(?<!번호 ?)등록|체류 ?자격|외국인 ?카드)(?:을|를|이|가|은|는|도)?[^.?!,]{0,10}(?:취소|말소|반납|없어[졌지]|거절|거부|불허|무효|소멸|연장 ?(?:심사|신청)|날짜만|예약|나오는 ?중|안 ?만들)(?! ?(?:안 ?했|하지|않|못))|(?:체류 ?기간|비자)(?:이|가)? ?(?:끝|지났|만료(?!일|\s*(?:는|예정)))|지문[^.?!]{0,8}(?:찍|등록)|출입국[^.?!]{0,16}(?:예약|날짜|약속)|우편으로 ?(?:온|받|올)|\b(?:registration|arc|(?:residence|registration|alien registration) card|card|status|visa)\b[^.?!,;]{0,24}\b(?:cancel\w*|revoked|rejected|refused|denied|expired|withdrawn|returned|back|comes by mail|in the mail|ended)\b|\b(?:cancel\w*|revoked|rejected|refused|returned|gave|handed|surrendered)\b[^.?!,;]{0,24}\b(?:registration|arc|card)\b|\bfingerprints?\b|\b(?:immigration|registration) (?:appointment|interview)\b|\bappointment\b[^.?!,;]{0,24}\b(?:card|immigration|registration)\b|\bvisa sticker\b|(?:registro|tarjeta|visado)[^.?!,;]{0,24}(?:cancel|anul|caduc|deneg|rechaz|venci)|(?:cancel|anul|rechaz|deneg|entregu|devolv)\p{L}*[^.?!,;]{0,24}(?:registro|tarjeta|visado)|\bcita\b[^.?!,;]{0,20}\binmigraci|\bhuellas\b/iu;
/** A registration that has begun and is not finished: neither registered nor a tourist. Two ways to see it: a phrase that says so, or a card or registration that was applied for with nothing that says it has come. */
const PENDING = (text) => UNDER_WAY.test(text) || (/외국인 ?등록|등록증|거소 ?신고|거소증|\barc\b|\b(?:residence|registration|foreigner) card\b|\b(?:alien|foreigner) registration\b|tarjeta (?:de )?(?:residencia|registro|extranjer)|registro de extranjer/iu.test(text) && /(?:등록|등록증|거소증|거소 ?신고|카드)(?:을|를|은|는|이|가|만|도)? ?(?:발급 ?)?(?:신청|접수|예약|심사)|(?:수령|발급|받기) ?전|(?:등록증|거소증|카드)[^.?!]{0,16}(?:못 ?받|안 ?(?:나왔|왔|나와)|기다)|\bappl(?:ied|ying|ication)\b|\bwaiting\b|\bpending\b|hasn['’]?t (?:come|arrived)|\b(?:solicit|tramit|esper)\p{L}+|aún no|todavía no/iu.test(text) && !/(?<!못 ?)(?<!안 ?)(?:받았|나왔|수령했)(?!던)|등록 ?(?:은 |을 )?(?:완료|마쳤|끝났)|\balready (?:have|got)\b|\bgot (?:it|my card)\b/iu.test(text));
const UNDER_WAY = /(?:외국인 ?등록|등록증|거소 ?신고|거소증)(?:을|를|이|가|은|는|만|도)?\s*(?:발급 ?)?(?:신청|준비|예약|심사|진행|접수|대기|처리|발급)[^.?!]{0,6}(?:중|만|했|놨|기다|전)|(?:등록증|거소증|카드)(?:이|가|은|는)?[^.?!,]{0,12}(?:아직 ?안 ?나|나온대|나올|받을 ?예정)|\b(?:arc|(?:residence|registration|alien registration) card|registration)\b[^.?!,;]{0,30}\b(?:pending|process\w*|appointment|not (?:arrived|come|ready)|hasn['’]?t)\b|\b(?:wait\w*|appl(?:ied|ying)|haven['’]t got)\b[^.?!,;]{0,30}\b(?:arc|card|registration)\b|(?:tarjeta|registro)[^.?!,;]{0,30}trámite|\b(?:tramitando|esperando|solicit(?:é|ado|ando))\b[^.?!,;]{0,30}(?:tarjeta|registro)|준비 ?중[^.?!]{0,4}외국인 ?등록/iu;
/** One entry of a schedule, a list or a reminder that somebody wants gone. It rescinds no lease and books nothing off. */
const UNPLAN = /(?:(?!(?:랑|하고|와|과|(?<!신)고) )[^.,?!])*?(?:일정|예약|할 ?일|체크 ?리스트|목록|알림)[^.,?!]{0,14}(?:취소|지워|지우|빼|삭제)[가-힣]*|\b(?:cancel|remove|delete)\b[^.?!]{0,60}\b(?:schedule|appointment|reminder|list|calendar)\b|\b(?:cancel|quit|borr)\p{L}*[^.?!]{0,50}\b(?:cita|recordatorio|lista|agenda)\b/iu;
/** "영어로 알려 주세요", "in English please": the language of the answer, when it is asked for. */
const wantedLanguage = (text) => (/영어로|\bin english\b|\ben inglés\b/iu.test(text) ? "en" : /한국어로|\bin korean\b|\ben coreano\b/iu.test(text) ? "ko" : /스페인어로|\bin spanish\b|\ben español\b/iu.test(text) ? "es" : "");
/** "I have not signed the lease yet", "no lease yet": the day of signing is open. It says nothing against renting. */
const UNSIGNED = new RegExp([
  String.raw`\b(?:(?:have|has|had|did|is|was)(?:n['’]?t| not)|not|never|no(?= (?:lease|tenancy|contract|rental)))\b(?:(?!\b(?:i|we)\b)[^.?!,;\d]){0,24}?\bsign(?:ed)?\b(?!-)(?:[^.?!,;]{0,14}?\b(?:lease|tenancy|(?:rental )?(?:contract|agreement))\b)?`,
  String.raw`\b(?:do|have|did|is|has)(?:n['’]?t| not)\b(?:(?! yet\b)[^.?!,;]){0,14}?\b(?:lease|tenancy|(?:rental )?(?:contract|agreement))\b yet\b`, String.raw`\bno (?:lease|tenancy|contract|rental contract) yet\b`, String.raw`\b(?:still|yet) (?:have |got )?no (?:lease|tenancy|rental contract)\b`,
  String.raw`(?<!\p{L})no(?!\p{L})[^.?!,;\d]{0,20}?(?<!\p{L})firm\p{L}+(?:[^.?!,;]{0,10}?\bcontrato\b(?: de alquiler)?)?`, String.raw`(?<!\p{L})(?:todavía|todavia|aún|aun)(?!\p{L}) (?:no tengo|sin)(?: el| un)? contrato(?: de alquiler)?`, String.raw`\bno tengo(?: el| un)? contrato(?: de alquiler)? (?:todavía|todavia|aún|aun)(?!\p{L})`, String.raw`\bcontrato(?: de alquiler)? sin firmar\b`,
].join("|"), "giu"), UNSIGNED_KO = /(?:계약|서명)[가-힣]*[^.?!,]{0,10}(?:안 ?(?:했|햇|썼|맺)|못 ?(?:했|썼)|(?:하|쓰|맺)지 ?(?:않|못)|아직(?:이|요|$)|전이(?:에|다|야|라))|아직[^.?!,]{0,14}(?:계약|서명)[^.?!,]{0,10}(?:안 ?|못 ?|전이|없|(?:하|쓰)지)|계약[가-힣]* ?아직 ?없/u;
/** The message without a clause that only says so. Such a clause takes back a day of signing and says nothing of the move. */
const withoutUnsigned = (text) => { const parts = text.split(/((?<=[.!?;,\n])\s+|\s+(?:and|but|y|pero)\s+)/iu), alone = (part) => unsignedIn(part) && !/\d/.test(part) && !eventsNamed(part).move; return parts.some((part) => alone(part)) ? parts.filter((part) => !alone(part)).join("").trim().replace(/^(?:and|but|y|pero)\s+|[,\s]+$/giu, "") : text; };
const unsignedIn = (text) => text.search(UNSIGNED) >= 0 || (UNSIGNED_KO.test(text) && !/신고/.test(text));
/** The newest thing the visitor said of their home, or null when they said nothing, denied it or said two things at once. "Not renting" is enough to leave the lease out. "I do not own it" does not say that they rent. */
export function homeOf(texts) {
  const denied = new Set();
  for (const typed of texts.toReversed()) {
    const text = typed.replace(UNSIGNED, " ");
    // "임대차 신고는 필요없어", "no lease": the lease is out of the list, and of its preview.
    if (/임대차 ?(?:신고)?(?:는|은|를)? ?(?:필요 ?없(?!나|는지|죠)|빼|제외|말고|됐)|\bno (?:lease|tenancy)\b(?! (?:change|report))|\bwithout (?:a |the |any )?lease\b|\bsin (?:contrato|alquiler)\b/iu.test(text)) return "owns";
    const { yes, no } = claims(text, HOME);
    for (const kind of yes) if (denied.has(kind)) yes.delete(kind);
    const value = yes.size > 1 ? null : yes.size ? [...yes][0] : no.has("rents") ? "owns" : undefined;
    if (value !== undefined) return value;
    for (const kind of no) denied.add(kind);
  }
  return null;
}

// A request for a plan or a list needs a word that asks for one: "what is on my list?" does not ask for a change.
const PLAN = /\bplan (?:it|this|that|my|the|our|everything)\b|\b(?:make|create|prepare|fill|build|start|write|draw|put|add|set|give|get|update|redo|replace|change|remake)\b[^.?!]{0,60}\b(?:plan|check ?list|list|to-?dos?)\b|\b(?:need|want|like) (?:a|an|the|my) (?:[\w-]+ ){0,3}(?:plan|check ?list|list)\b|\borgani[sz]e (?:my|the|it|this)\b|\bremind me\b|\btrack (?:my|it|the)\b|(?:계획|체크리스트|목록|리스트)[^.?!]{0,20}(?:세워|짜|만들|넣|추가|정리|작성|바꿔|변경|부탁)|(?:만들어|짜|정리해|세워) ?(?:줘|주)|\b(?:haz|hazme|crea|créame|prepara|prepárame|pon|ponlo|añade|agrega)(?!\p{L})[^.?!]{0,60}\b(?:lista|plan)\b/iu;
const KEEP = new RegExp([
  "\\b(?:do not|don['’]?t|never|must not|mustn['’]t|without|no need to|not to)\\s+(?:\\w+\\s+){0,2}?(?:chang|touch|alter|modif|edit|updat|replac|overwrit|delet|clear|remov|add|put|mak|creat|writ|fill|sav)\\w*\\b[^.?!]{0,60}\\b(?:check ?list|lists?|anything|plan|tasks?)\\b",
  "\\b(?:do not|don['’]?t|dont|never|please not|without|no need to|not to)\\s+(?:(?:please|ever|just|yet|you|also)\\s+)*(?:add|prepar|remind|write|note|save|creat|plan(?! (?:to|on)))\\w*\\b",
  "\\b(?:do not|don['’]?t|dont|never)\\s+(?:make|put|start|fill|do|set)\\b[^.?!]{0,40}\\b(?:check ?list|list|plan|one|that|it on)\\b",
  "\\b(?:do not|don['’]?t|dont) (?:want|need|like)\\b[^.?!]{0,20}\\b(?:check ?list|list|plan)\\b", "(?:체크리스트|목록|리스트|계획)[^.?!]{0,8}(?:필요 ?없|말고|됐)", "\\bno (?:quiero|necesito) (?:una |la |ninguna |un |el )?(?:lista|plan)\\b",
  "\\bno (?:me |lo |la |le )?(?:prepares?|hagas?|crees?|pongas?|apuntes?|anotes?|escribas?|guardes?)(?![a-zñ])",
  "\\b(?:do not|don['’]?t|never|without) (?:chang|touch|edit|alter)\\w* (?:it|that|this)\\b", "\\b(?:leave|keep) (?:my |the )?(?:check ?)?list\\b", "\\bno (?:changes?|check ?list)\\b",
  "(?:바꾸|건드리|고치|수정하|변경하|추가하|넣|지우|만들|적|작성하|준비하|세우|짜|기록하|저장하|메모하|올리|쓰)지 ?(?:마|말|않|못)", "(?:목록|리스트)[^.?!]{0,8}그대로",
  "\\bno (?:cambies?|modifiques?|toques?|añadas?|agregues?|borres?)(?![a-zñ])", "(?:変え|変更し|触ら|追加し|消さ)ない",
].join("|"), "i");
const CLEARS = /^\s*(?:아니\S* )?(?:전부|모두|다) ?(?:지워|삭제|비워)|\b(?:delete|clear|empty|erase|remove|wipe)\b|지워|삭제|비워|\b(?:borra|elimina|vacía)(?!\p{L})/iu;

/** Whether the visitor's latest word on it is to leave the checklist alone. It holds until they ask for a change themselves. */
export function keepsList(texts = visitor.messages) {
  for (const text of (texts || []).toReversed()) {
    const { notes, denied } = notesIn(text, 0);
    if (notes.length) return false;
    if (denied || KEEP.test(text)) return true;
    if (PLAN.test(text) || CLEARS.test(text)) return false;
  }
  return false;
}

// ---- A note for the list. It is the visitor's own clause, whole, with every "not", "and" and day in it.

const LIST = "(?:check ?list|list|to-?dos?|plan)", ADDS = /\b(?:please |also |just |can you |could you )*(add|remind me to|remind me|write down|note down|put(?! (?:it|this|that|them) )(?=[^.!?\n]*\b(?:check ?list|list|to-?dos?)\b))\s+|(?<!\p{L})(añade|añádeme|agrega|agrégame|apunta|anota|recuérdame|pon(?=[^.!?\n]*\blista\b))\s+/giu;
/** A wish for a note is an order: nothing but these words stands before it. "Can I add my son to the report?" is a question. */
const ORDER = /(?:^|[,;:]|(?<!\p{L})(?:only|solo|sólo|solamente|and|then|also|please|just|but|instead|you|y|pero|también|por favor|no))\s*["'“]?$/iu, ONLY = /^(?:only|just|solo|sólo|solamente|nada más)\s+/iu;
const NOT_ADD = /(?:\b(?:do not|don['’]?t|dont|never|not|no need to|without|no)\s+(?:\w+\s+){0,2})$/i;
const PLANNISH = /^(?:(?:please|my|our|the|all|both|these|those|a|new|moving|move|things|for|mudanza|mis?|las?|los?|이사|이사하는|제|내|관련|신고|모든) ?)*(?:plan|tasks?|deadlines?|dates?|checklist|list|it|this|that|them|these|those|everything|things|tareas|plazos|fechas|todo|esto|eso|계획|할 ?일|기한|일정|날짜|이것|이거|그거|전부|모두|다|좀)?$/iu;
const trimNote = (text) => text.replace(/^[\s,;:]+/, "").replace(/^(["'“‘])(.*)["'”’]\s*$/u, "$2").replace(/(?:[\s,;:]+(?:and|but|then|y|pero|please|instead|por favor))*[\s,;:.!?]*$/iu, "").trim();

/** The notes a message asks for, and whether it denies one. `unsure`: it asks for a note this page cannot cut out for certain. */
export function notesIn(text, today) {
  const notes = [], spans = [];
  let denied = false, unsure = false;
  const put = (raw, from, to) => {
    const note = trimNote(raw.trim().replace(ONLY, ""));
    if (/^(?:nothing|nada)$/i.test(note)) { denied = true; spans.push([from, to]); return; }
    if (!note || PLANNISH.test(note)) return;
    if (/^(?:it|this|that|them|these)\b|\b(?:no wait|wait no|I mean|scratch that)\b/i.test(note)) { unsure = true; spans.push([from, to]); return; }
    spans.push([from, to]);
    const { found, text: left } = daysAt(note, today), days = new Set(found.map((one) => one.date));
    // The day of a move is not the last day of its report: "12월 30일 이사 전입신고" is saved without a day.
    const reportsMove = /전입|신고|\b(?:report|register|registration|filing)\b|\bdeclara/i.test(note) && /이사|입주|전입 ?(?:일|날)|\b(?:mov(?:e|ed|ing))\b|\bmud/i.test(note) && !/까지|기한|마감|\b(?:by|before|due|deadline|until|hasta|antes)\b/i.test(note);
    notes.push({ text: note, due: !reportsMove && days.size === 1 && Date.parse([...days][0]) >= today && !found.some((one) => BESIDE.test(note.slice(0, one.from)) || /(?:\bnot(?: on)?|\bno(?: el)?)\s*$/i.test(note.slice(0, one.from)) || /^\s*(?:에는?\s*)?(?:전|이전|이후|후|부터|말고)(?!입|월|세|화|기|에 ?살)/.test(note.slice(one.to))) && !LOOSE.test(left) && !choicesIn(left, found).length && !weekdaysIn(left, today).length ? [...days][0] : "" });
  };
  for (const match of text.matchAll(/[^.!?\n]+(?:[.](?=\d)[^.!?\n]*)*[.!?]*/g)) {
    const sentence = match[0], hits = [...sentence.matchAll(ADDS)].filter((hit) => !/\p{L}$/u.test(sentence.slice(0, hit.index)));
    hits.forEach((hit, i) => {
      if (NOT_ADD.test(sentence.slice(0, hit.index))) { denied = true; const stop = sentence.slice(hit.index).search(/[,;.!?]/); spans.push([match.index + hit.index, match.index + (stop < 0 ? sentence.length : hit.index + stop)]); return; }
      if (!ORDER.test(sentence.slice(0, hit.index))) return;
      const from = hit.index + hit[0].length, rest = sentence.slice(from, hits[i + 1]?.index ?? sentence.length);
      const list = new RegExp(`[, ]*(?:\\b(?:and )?(?:please )?put (?:it|this|that) )?\\b(?:to|on|onto|in|into|a|en) (?:my |the |our |mi |la )?(?:\\w+ )?(?:${LIST}|lista)\\b`, "i").exec(rest);
      const front = /^(?:to|on|a|en) (?:my|the|mi|la) (?:check ?list|list|lista)[:,]? /i.exec(rest);
      const wish = front ? rest.slice(front[0].length) : list ? rest.slice(0, list.index) : rest;
      // Without "to my list" nobody can say where the note ends and the next question begins.
      if (!list && !front && /\b(?:how|when|what|where|which|tell me|can i|do i|cómo|cuándo|cuánto|dónde|dime)\b/iu.test(wish)) { unsure = true; return; }
      // "Add my wife to the lease" is no wish for the list, and a word taken back leaves the note open.
      if (!list && !front && /\b(?:to|on|in) (?:the|my|our) [\w ]*(?:lease|report|form|contract|registration|address|house|household|card)\b/i.test(wish)) return;
      const only = ONLY.test(wish.trim()) || /(?<!\p{L})(?:only|just|solo|sólo|solamente)\s*$/iu.test(sentence.slice(0, hit.index)) || /\b(?:only|just)\b/i.test(hit[0]);
      const others = only && /^[\s,;]*(?:and |but |y |pero )?(?:not?|sin)\s+(?!wait|no\b|that|today|tomorrow|on\b|el\b)[^\d]*$/iu.test(rest.slice(list ? list.index + list[0].length : rest.length));
      if (list && !others && /^[\s,;]*(?:no\b|not\b|but\b|wait|actually|or\b|I mean)|\d/i.test(rest.slice(list.index + list[0].length))) { unsure = true; spans.push([match.index + hit.index, match.index + sentence.length]); return; }
      put(wish, match.index + hit.index, match.index + from + (list ? list.index + list[0].length : rest.length));
    });
    const colon = /^\s*(?:내 |제 )?(?:체크 ?리스트|목록|리스트|할 ?일)에? ?(?:추가|넣어|적어)[^:]{0,6}[:：]\s*(.+)$/su.exec(sentence);
    if (colon) { put(colon[1], match.index, match.index + sentence.length); continue; }
    const ko = /^(?<lead>.*?)(?:추가|넣어|적어|메모해|기록해|올려)(?<tail>.*)$/su.exec(sentence);
    if (ko && /목록|리스트|할 ?일|추가|메모|기록|(?:말고|빼고)[^.?!]*만 ?(?:넣|적)|만 ?(?:넣|적)[^.?!]*(?:말고|빼고)/.test(sentence)) {
      if (/^[^,]*(?:안 |않|말|못|마세요|마요|지 ?마|필요 ?없)/.test(ko.groups.tail) || /(?:안|못) $/.test(ko.groups.lead)) { denied = true; spans.push([match.index, match.index + sentence.length]); continue; }
      let raw = ko.groups.lead.replace(/(?:^|\s)(?:(?:제|내|저의|나의|이사) ?)?(?:체크 ?리스트|목록|리스트|할 ?일)(?:에다가?|에|으로|로)?(?=\s|$)/u, " ").replace(/\s+/g, " ").trim().replace(/(?<=[가-힣])(?:을|를|도|좀)$/u, "");
      // "세탁은 말고 청소만": only the one that stays. "1월 9일 이사, 월세 내기 1월 5일": the move is no part of the note.
      raw = raw.replace(/^.*(?:말고|빼고),? (?=\S)/su, "").replace(/(?<=[가-힣])(?<!그)만$/u, "").replace(/(?<=\d일)(?:자로|에|로)$/u, "").trim();
      const pieces = raw.split(/,\s*/);
      while (pieces.length > 1 && (statusIn(pieces[0]).kind || homeOf([pieces[0]]) || (rolesIn(pieces[0]).some((one) => one.role === "move") && daysAt(pieces[0], today).found.length))) pieces.shift();
      raw = pieces.join(", ");
      if (/(?:고|며|는데|은데|니까|어요|아요|에요|예요|니다),? /.test(raw)) { if (!PLAN.test(sentence) || !/이사|계획/.test(raw)) unsure = true; continue; }
      put(raw, match.index, match.index + sentence.length);
    }
  }
  let left = text;
  for (const [from, to] of spans.toReversed()) left = left.slice(0, from) + " " + left.slice(to);
  return { notes, denied, unsure, left };
}

// ---- One day, or a question.

/** Day words that were not read as a date: "the 9th", "9일", "next month", "around". With one of them the day is not certain. */
const LOOSE = new RegExp(`\\b(?:last|next) year\\b|작년|재작년|내년|\\b(?:año pasado|próximo año)\\b|\u0001 ?(?:week|주\\b)|주차|째 ?주|\\b\\d{1,2}(?:st|nd|rd|th)\\b|(?<!\\d)\\d{1,2}일(?! ?(?:안|이내|내|동안|간|까지|만|째))|\\bel (?:d[ií]a )?\\d{1,2}\\b|\\b(?:or|o)\\s+\\d{1,2}\\b(?! ?(?:seat|person|people|plaza))|\\b(?:around|early|late in|mid|maybe|perhaps|probably|not sure|or so|sometime)\\b|쯤|경에|초에|말에|중순|아마|\\b(?:quizás?|tal vez|alrededor|principios|finales|mediados)\\b|\\b(?:last|next|this) (?:week|weekend|month)\\b|\\b(?:a|\\d+|two|three) months? ago\\b|\\d+ ?(?:개월|달) ?전|(?:지난|다음|이번) ?(?:주|달)(?! ?[월화수목금토일]요일)|\\b(?:semana|mes) (?:pasad[oa]|que viene|próxim[oa])|\\bpróxim[oa] (?:semana|mes)|\\b\\d{1,2}[/.]\\d{1,2}\\b|\\b(?:in|en) ${MONTH}|\\b(?:en|de) (?:${MESES.join("|")})\\b|\\d{1,2}월|며칠 ?(?:뒤|후|전)|(?:이|그) ?주(?=[에은는 ])|(?<!뭐|무엇|어디|어디서|언제|거)부터|사이에|이후|거꾸로|헷갈|기억(?:이|은)? ?안|\\b(?:some ?time|a few days|several days|the week|that week(?:end)?|later that|slipped|postponed|delayed|rescheduled)\\b|밀렸|밀려|미뤄|미뤘|앞당|(?<!\\p{L})(?:unos días|varios días|más tarde|se retrasó|se aplazó)(?!\\p{L})`, "iu");
/** Words of a question for a last day. They name no day of the visitor's. */
const ASKS_DAY = /마지막 ?날|(?:며칠|몇 ?일) ?(?:안|이내|까지)|\blast day\b|\bhow many days\b/giu;
const sentencesOf = (text) => { const parts = []; let from = 0; for (const match of text.matchAll(/[.!?\n](?=\s|$)/g)) { parts.push([from, match.index]); from = match.index + 1; } parts.push([from, text.length]); return parts; };


/** "내일이나 모레", "between", "or the day after": the days beside such a word are choices, never one day. */
const WEEKDAY = `(?:\\s*\\(?(?:${WEEKDAYS.flat().join("|")}|[월화수목금토일]\\))\\)?)?`;
const OR_AFTER = new RegExp(`^${WEEKDAY}(?:에|날)?\\s*(?:(?:이나|이든|이거나|거나|인가|인지|나(?=\\s)|아니면|또는|혹은)|(?:였|이었)(?:나|던가|는지)|\\s*(?:아님|아니(?=\\s|,|야,))|,?\\s*(?:no,? (?:wait|sorry|the\\b)|wait\\b|or rather|i mean|digo|mejor dicho|no,? perdón)|(?:에서|부터)? ?[~∼–-] ?\\d|에서\\s*\\d|[^.!?\\n]{0,6}사이|,?\\s*(?:or|o|u|maybe|possibly|quizás?|tal vez)(?![\\p{L}])|\\s*/\\s*\\d)`, "iu");
const OR_BEFORE = /(?:이나|이든|거나|인가|인지|(?<=\s|\u0001)나|아니면|또는|혹은|(?<!\p{L})(?:or|o|u|either|between|entre|maybe|quizás?))\s*(?:(?:on|the|el|la|it['’]s) )*$/iu;
const NEXT_DAY = new RegExp(`^${WEEKDAY}(?:이나|에)?,?\\s*(?:(?:or|o|아니면|또는|혹은|maybe|on|el|al|the|그)\\s*)*(?:day after|next day|following day|다음 ?날|(?:día )?siguiente)`, "iu");
/** The days that stand beside an "or", each with the day after it when that is the other choice. */
const choicesIn = (text, found) => found.filter((one, i) => [found[i - 1], found[i + 1]].some((other) => other && other.date !== one.date && /^[\s,·]*$/.test(text.slice(Math.min(one.to, other.to), Math.max(one.from, other.from)))) || OR_AFTER.test(text.slice(one.to)) || OR_BEFORE.test(text.slice(0, one.from)) || NEXT_DAY.test(text.slice(one.to))).map((one) => ({ ...one, dates: [one.date, ...(NEXT_DAY.test(text.slice(one.to)) ? [new Date(Date.parse(one.date) + DAY).toISOString().slice(0, 10)] : [])] }));

/** Before or after a day is another day. */
const BESIDE = /\b(?:before|after|until|since|from|between|antes del?|después del?|desde el|hasta el)\s+(?:the )?$/i, BESIDE_AFTER = /^\s*(?:전|이전|이후|후|까지|부터)(?!입|월|세|화|기)/;
/** The days of one message by role. A role holds `sure` (one day) or `ask` (the days it can be, maybe none). null: the message names no day for it. */
function readDays(text, today) {
  // "On Sunday, February 14" is one phrase.
  text = text.replace(/(?<=\b(?:sun|mon|tues|wednes|thurs|fri|satur)day|\b(?:domingo|lunes|martes|miércoles|jueves|viernes|sábado)),/giu, " ");
  const days = daysOf(text, today), { text: left, found, bad } = daysAt(text, today), out = { move: null, sign: null }, clauses = clausesOf(left);
  const roles = (part) => new Set(rolesIn(part).map((one) => one.role)), whole = roles(left);
  const anchors = new Set(), doubt = { move: new Set(), sign: new Set() }, doubted = { move: false, sign: false };
  const raise = (part, more) => { const has = roles(part); for (const role of ["move", "sign"]) if (has.has(role) || (!has.size && (!whole.size || whole.has(role)))) { doubted[role] = true; for (const day of more) if (day) doubt[role].add(day); } };
  for (const [a, b] of sentencesOf(left)) {
    const part = left.slice(a, b), here = found.filter((one) => one.from >= a && one.from < b && !one.today);
    for (const one of here) {
      const [from, to] = clauses.find(([start, end]) => start <= one.from && one.from < end) || [a, b], lead = left.slice(from, one.from);
      if (BESIDE.test(lead) || BESIDE_AFTER.test(left.slice(one.to)) || (/\b(?:not|never)\b|n['’]t\b|\bno (?:me|nos)\b/i.test(lead) && roles(lead).has("move"))) raise(left.slice(from, to), here.map((other) => other.date));
    }
    // The thirtieth of February: the visitor means some other day.
    const wrong = bad.filter((one) => one.from >= a && one.from < b), hung = wrong.filter((one) => one.guess);
    if (wrong.length) { raise(part, hung.length ? hung.map((one) => one.guess) : here.map((one) => one.date)); for (const one of hung) anchors.add(one.anchor); }
    for (const one of choicesIn(left, found).filter((one) => one.from >= a && one.from < b)) {
      const [from, to] = clauses.find(([start, end]) => start <= one.from && one.from < end) || [a, b], [c, d] = roles(left.slice(from, to)).size ? [from, to] : [a, b];
      raise(left.slice(c, d), [...one.dates, ...here.filter((other) => other.from >= c && other.from < d).map((other) => other.date)]);
    }
    const twins = here.filter((one) => one.twin);
    if (twins.length) raise(part, twins.flatMap((one) => [one.date, one.twin]));
    if (LOOSE.test(part.replace(ASKS_DAY, (hit) => " ".repeat(hit.length)))) {
      raise(part, here.map((one) => one.date));
    } else {
      const wanted = weekdaysIn(part, today), names = weekdayNumbers(part);
      if (names.length && here.length && !here.every((one) => names.includes(new Date(Date.parse(one.date)).getUTCDay()))) raise(part, here.map((one) => one.date));
      if (names.length && !here.length) raise(part, wanted.filter((day) => (BEHIND.test(part) && !AHEAD.test(part) ? Date.parse(day) <= today : Date.parse(day) >= today)));
    }
  }
  if (!days.move.length && whole.has("move") && (days.open.length || days.other.length)) doubted.move = true;
  if (doubted.move) for (const day of [...days.open, ...days.other]) doubt.move.add(day);
  const named = { move: days.move.length ? days.move : days.signs ? [] : days.open, sign: days.sign };
  for (const role of ["move", "sign"]) {
    if (doubted[role] || named[role].length > 1) out[role] = { ask: [...new Set([...named[role].filter((day) => !anchors.has(day)), ...doubt[role]])].sort().slice(0, 4) };
    else if (named[role].length) out[role] = { sure: named[role][0] };
  }
  return out;
}
const weekdayNumbers = (text) => WEEKDAYS.flatMap((names, i) => (new RegExp(`\\b${names[0]}\\b|${names[1]}|\\b${names[2]}(?!\\p{L})`, "iu").test(text) ? [i] : []));

// ---- The sentences the buttons send. Each says one thing, so the answer to a question is never read in two ways.

/** The day with its weekday, so that a wrong weekday is seen at once. */
const longDay = (date, lang) => { const [y, m, d] = date.split("-").map(Number), week = WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()][{ en: 0, ko: 1, es: 2 }[lang]]; return lang === "ko" ? `${y}년 ${m}월 ${d}일 ${week}` : lang === "es" ? `${week}, ${d} de ${MESES[m - 1]} de ${y}` : new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", year: "numeric", month: "long", day: "numeric" }); };
/** The days a text names, each with the words around it. */
export const daysNamed = (text, today) => (daysAt(text, today).bad.length ? [] : daysAt(text, today).found).map(({ date, from, to }) => ({ date, lead: text.slice(0, from), tail: text.slice(to) }));
export const SAY = {
  day: (date, lang) => longDay(date, lang),
  moveDay: (date, lang) => ({ en: `I move on ${longDay(date, lang)}.`, ko: `이사하는 날은 ${longDay(date, lang)}이에요.`, es: `Me mudo el ${longDay(date, lang)}.` })[lang],
  signed: (date, lang) => ({ en: `I signed the lease on ${longDay(date, lang)}.`, ko: `계약한 날은 ${longDay(date, lang)}이에요.`, es: `Firmé el contrato el ${longDay(date, lang)}.` })[lang],
  both: (move, sign, lang) => `${SAY.moveDay(move, lang)} ${SAY.signed(sign, lang)}`,
  status: { en: ["I am a Korean citizen.", "I am a registered foreign resident.", "I have an F-4 card.", "I am not registered in Korea."], ko: ["저는 대한민국 국민이에요.", "저는 등록외국인이에요.", "저는 F-4 카드가 있어요.", "저는 외국인등록을 안 했어요."], es: ["Soy ciudadano coreano.", "Soy residente extranjero registrado.", "Tengo la tarjeta F-4.", "No estoy registrado en Corea."] },
  home: { en: ["I rent.", "I do not rent."], ko: ["세를 들어 살아요.", "세를 들어 살지 않아요."], es: ["Vivo de alquiler.", "No vivo de alquiler."] },
  town: { en: ["Yes, in Anyang.", "No, not in Anyang."], ko: ["네, 안양이에요.", "아니요, 안양이 아니에요."], es: ["Sí, en Anyang.", "No, no en Anyang."] },
  fine: { en: ["I mean a late report of the move.", "I mean a late report of the lease.", "I mean another report."], ko: ["늦은 전입신고를 말해요.", "늦은 임대차신고를 말해요.", "다른 신고를 말해요."], es: ["Hablo de la declaración de la mudanza.", "Hablo de la declaración del contrato de alquiler.", "Hablo de otra declaración."] },
};
const FIXED = new Set(Object.values(SAY).flatMap((one) => (typeof one === "function" ? [] : Object.values(one).flat())));
/** A message that only answers a question of ours: a button's sentence, or a few words with a detail and no wish of their own. */
export const isAnswer = (text, asked = true) => FIXED.has(text.trim()) || ["en", "ko", "es"].some((lang) => [SAY.moveDay, SAY.signed, (day, lang) => SAY.both(day, day, lang)].some((say) => new RegExp(`^${say("2027-01-01", lang).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/2027|January|enero|Friday|금요일|viernes|(?<!\d)1(?!\d)/g, "[\\p{L}\\d]+")}$`, "u").test(text.trim())))
  || (asked && !CLEARS.test(text) && !/일정|목록|취소|보여|\b(?:show|list)\b/i.test(text) && text.split(/\s+/).length <= 12 && !/[?？]|\b(?:how|what|when|where|make(?! (?:that|it)\b)|add|delete)\b|어떻게|언제|얼마|어디|추가|만들|신고(?:는|도)요|\b(?:cómo|cuándo|cuánto|dónde|haz|añade)\b/iu.test(text) && !mentions(text).length);

/** An errand of its own, said openly while a question of ours stood there: "쓰레기봉투 가격", "임대차 마감은요". It is a new request and no answer. */
const NEW_TOPIC = /(?:봉투|마대)[^.?!]{0,12}(?:가격|값|얼마|비용|파는|어디)|(?:가격|값|얼마)[^.?!]{0,8}봉투|(?:수도|가스|전기)[^.?!]{0,10}(?:정산|요금|번호)|(?:임대차|전입|체류지|거소|확정일자)[^.?!]{0,8}(?:마감|기한|신고|수수료)(?:은|는|이|가)?(?:요|\?|$| ?(?:언제|며칠|어떻))|\b(?:how much|what does)\b[^.?!]{0,30}\bbags?\b|\bbags?\b[^.?!]{0,12}\b(?:price|cost)|\bcu[aá]nto\b[^.?!]{0,20}\bbolsas?\b/iu;
const newTopic = (text) => !FIXED.has(text.trim()) && (NEW_TOPIC.test(text) || (/버리|버려|버릴|폐기|\bthrow|\bget rid|\btir(?:o|ar)\b/i.test(text) && mentions(text).length > 0));
/** "Sorry, the 14th", "no, I have an F-4 card": a detail for the question before it. */
const tellsDetail = (text, today) => OTHER_DAY.test(text.replace(NO_FIRST, " ")) || BARE_DAY.test(text) || AMOUNT.test(text) || daysAt(text, today).found.length > 0 || daysAt(text, today).moved.length > 0 || SHIFTED.test(text) || !!statusIn(text).kind || !!statusIn(text).mixed || !!homeOf([text]);
/** "안양 아니에요", "not in Anyang": like the button. */
const NOT_HOME = /안양(?:시)?(?:이|은|에)? ?(?:아니(?:에요|요|야|다|고)|아닌|아닙)|\bnot (?:in )?anyang\b|\bno (?:es |está |estoy )?(?:en )?anyang\b/iu;
/** A day that moved, with no new one. */
const SHIFTED = /밀렸|밀려|미뤄|미뤘|앞당|당겨|바뀌|\b(?:postponed|delayed|rescheduled|slipped)\b|se (?:retrasó|aplazó)/iu, OTHER_ERRAND = /정산|수도|가스|버리|버려|수거|확정|\b(?:water|gas|throw|pickup|stamp)\b|\b(?:agua|tirar|sello)\b/iu;
/** The days of a button: { move, sign }, one of them or both, or null. */
function dayButton(text, today) {
  const dates = daysAt(text, today).found.map((one) => one.date);
  for (const lang of ["en", "ko", "es"]) {
    if (dates.length === 2 && SAY.both(...dates, lang) === text.trim()) return { move: dates[0], sign: dates[1] };
    if (dates.length === 1) for (const [role, say] of [["move", SAY.moveDay], ["sign", SAY.signed]]) if (say(dates[0], lang) === text.trim()) return { [role]: dates[0] };
  }
  return null;
}
/** An amount of time or a day of the week: beside a day, somewhere in the chat, it can move that day. */
const AMOUNT = /\d ?(?:일|주|달|개월|days?\b|weeks?\b|months?\b|d[ií]as?\b|semanas?\b)|(?<![가-힣])(?:하루|이틀|사흘|나흘|닷새|엿새|이레|여드레|아흐레|열흘|보름|일주일|[한두세네] ?(?:주|달))|[월화수목금토일]요일|\b(?:days?|weeks?|months?) (?:ago|before|after|later|earlier)\b|\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b/iu;
/** "10일이요", "the 14th": a day of the month alone. */
const BARE_DAY = /(?<!\d|월 ?)\d{1,2}일(?! ?(?:전|뒤|후|안|이내|내|동안|간|만|째|까지|먼저|늦|일찍))|\bthe \d{1,2}(?:st|nd|rd|th)\b|\bel (?:d[ií]a )?\d{1,2}\b(?! de)/iu;
/** A word that takes something back or puts it right. */
const PUTS_RIGHT = /아니|아닌|아녜|틀[렸려린]|잘못|정정|수정|고쳐|고칠|바꿔|바꿀|바뀌|변경|취소|말고|착각|오타|다시|실은|사실|그날|날짜|헷갈|미뤄|밀려|당겨|\b(?:wrong|mistake\w*|correct\w*|actually|sorry|not|chang\w*|typo|no|wait|instead|oops|rather|earlier|later|date|day)\b|n['’]t\b|(?<!\p{L})(?:mal|equivoc\p{L}*|realidad|perdón|mejor dicho|cambi\p{L}*|día|fecha)(?!\p{L})/iu;
const ERRANDS = /수도|가스|전기|공과금|버리|버려|수거|폐기|확정|과태료|벌금|봉투|마대|지하철|체크 ?리스트|목록|\b(?:water|gas|electric\w*|throw|pick ?up|stamp|fines?|penalty|bags?|sack|subway|station|check ?list|list|plan)\b|\b(?:agua|luz|tirar|sello|multas?|bolsas?|metro|lista|plan)\b/iu;
/** A piece of a day that nobody can finish from here: "the 3rd", "3일", "20号", "ngày 3", "on Friday", "last month". It names a day, and the page has not understood it. */
const PIECE = new RegExp(`${BARE_DAY.source}|\\b\\d{1,2}(?:st|nd|rd|th)\\b|\\b(?:on|the|el|día) \\d{1,2}\\b(?! ?(?:won|cm|kg|l|m|liters?|seat))|(?<!\\d)\\d{1,2} ?[号號日]|[一二三四五六七八九十廿]+[号號日]|\\d{1,2} ?月|ngày|tháng|hôm|\\bthe (?:first|second|third|(?:four|fif|six|seven|eigh|nin|ten|eleven|twelf|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twentie|thirtie)th|twenty-?\\w+|thirty-?first)\\b|(?:월|화|수|목|금|토|일)요일|\\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\\b|星期|周[一二三四五六日天]|昨天|前天|今天|明天|后天|초하루|보름|그믐|그날|그때|그 ?(?:전|다음|주|달)|(?<![가-힣])(?:삼|사|오|육|칠|팔|구|십[일이삼사오육칠팔구]?|이십[일이삼사오육칠팔구]?|삼십일?)일(?=[은에이도요 ,.]|$)`, "iu");
/** A word that denies, corrects or renames what was said before. */
const DISPUTES = /그 ?날은|아니|아녜|아닌|아닙|말고|말구|그건|그거|그게|이건|이거 ?말|틀[렸려린]|잘못|정정|수정|고쳐|착각|헷갈|오타|실은|사실|다시 ?보니|취소|바꿔|바뀌|변경해|\b(?:no|nope|nah|not|never|neither|wrong|incorrect|inaccurate|mistaken|mistake\w*|actually|sorry|oops|wait|instead|rather|typo|i mean\w*|i meant|scratch|hold on|that(?:['’]s| is| was)|it(?:['’]s| was)|correct(?:ion|ed)?|chang\w*)\b|n['’]t\b|(?<!\p{L})(?:no|perdón|realidad|digo|dicho|es[eoa]|equivoc\p{L}*|error|sino)(?!\p{L})|不|没|沒|那|错|錯|而是|搞混|không|nhầm|sai|đó|ý tôi|xin lỗi|chứ/iu;
const DISPUTE_WORDS = /아니[가-힣]*|아닌[가-힣]*|\b(?:no|nope|nah|not|sorry|actually|it['’]s|that['’]s)\b|n['’]t\b|(?<!\p{L})(?:no|perdón)(?!\p{L})/giu;
/** Words of a request. "임대차신고는요?" asks for the other report, "계약일이요" says what the day before was. */
const REQUESTS = /신고|기한|마감|언제|며칠|몇 ?일|서류|준비물|확정 ?일|체크 ?리스트|목록|계획|알려|어디|어떻게|얼마|[?？]|\b(?:report|register|deadline|when|last day|how|what|where|list|plan|stamp|paperwork|due|tell)\b|(?<!\p{L})(?:declar\p{L}*|plazo|cuándo|cuándo|cómo|qué|dónde|lista|sello)(?!\p{L})/iu;
/** Nothing but the name of a report, asked about: "전입신고는요?", "And the lease report?". The whole message, so that "전입신고한 날이에요" is none. */
const OTHER_REPORT = /^\s*(?:(?:그럼|그러면|그리고|또|and|what about|how about|y|¿y)\s+)*(?:(?:전입|이사|임대차|주택임대차|전월세|체류지 ?변경|거소 ?이전) ?신고(?:는|도)?(?:요)?|(?:the |my |la |el )?(?:move(?:-in)?|moving|lease) report)\s*[?？.]*\s*$/iu;
/** What is asked about a thing. A thing that is only mentioned, "I misread the paper", is no errand. */
const ABOUT_A_THING = /버릴|배출|내놓|비용|가격|수수료|\b(?:dispos\w*|discard|get rid|recycl\w*|collect\w*|fees?|prices?|costs?|much)\b|(?<!\p{L})(?:desech\p{L}*|recicl\p{L}*|cuánto|precio|tarifa)(?!\p{L})/iu;
/** The two days exchanged: "backwards", "the other way round", "바뀌었어요", "반대로", "거꾸로". It leads to a question, never to an exchange of our own. */
const SWAPS = /\bbackwards?\b|\bswap\w*|\bswitch\w*|\brevers\w*|\bthe (?:other|wrong) way (?:a?round|about)\b|\bvice versa\b|\bmixed (?:them |it |the \w+ |the two \w+ |up)|\bexchang\w*|반대|거꾸로|뒤바[뀌뀐꿔꼈]|(?<!주소가? ?|주소도 ?|집이? ?|번호가? ?|이름이? ?)바(?:뀌었|뀐|뀜|꿔 ?(?:말|적|썼|쓴|넣))|(?<!\p{L})(?:al revés|cambiad[ao]s|invertid[ao]s|confundí)(?!\p{L})/iu;
/** The words that may stand beside such a word when it is the two days that were exchanged. Any other word is an object of its own: "I switched phones". */
const OF_AN_EXCHANGE = /^(?:i|i'm|i've|we|you|my|our|the|a|an|got|get|had|have|has|put|gave|wrote|said|told|typed|entered|was|were|is|are|am|be|been|it|its|it's|they|they're|them|these|those|this|that|both|two|2|all|in|to|of|for|with|and|or|other|each|around|just|think|must|may|might|oh|ah|oops|no|sorry|actually|yes|wait|please|by|mistake|accident|accidentally|completely|totally|order|up|dates?|days?|lease|contract|signing|signed|sign|moving|moved|move|when|first|제가|내가|저|저는|나|나는|아|앗|아니|아니요|죄송해요|죄송합니다|미안해요|사실|실은|두|둘|둘이|둘을|둘 ?다|개|개를|개가|개의|서로|완전히|다|순서|순서가|순서를|그게|그거|이게|것|거|같아요|같습니다|했어요|했네요|했습니다|말|말을|말했[가-힣]*|적었[가-힣]*|썼[가-힣]*|봤[가-힣]*|알았[가-힣]*|넣었[가-힣]*|예요|이에요|네요|(?:두)?(?:날짜|일자|날)(?:가|를|이|을|는|은|도)?|(?:계약|이사|서명|입주|임대차)(?:일|날|한|날짜)?(?:과|와|이랑|랑|하고|이|가|을|를|은|는)?|yo|he|puse|dije|di|las?|los|el|me|se|es|está|están|son|fechas?|días?|dos|firma|mudanza|contrato|y|de|perdón)$/iu;
/** A "switch" or a "swap" that is a thing: "I have a Switch", "the light switch", "they need a swap". */
const SWAP_NAMED = /\b(?:a|an|the|my|our|your|his|her|their|this|that|one|two|both|any|some|new|old|have|has|got|get|need|want|on|off) (?:switch(?:es)?|swaps?|exchanges?|reverse)\b(?! (?:the|them|those|these|both|order)\b)|\b(?:switches|exchanges)\b/iu;
/** Whether a clause has a word for an exchange and no object of its own beside it. That alone does not say what was exchanged. */
const swapsAlone = (text) => SWAPS.test(text) && [...text.replace(new RegExp(`(?:${SWAPS.source})[가-힣]*`, "giu"), " ").replace(/’/g, "'").matchAll(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu)].every(([word]) => OF_AN_EXCHANGE.test(word));
/** What was exchanged: the days or dates by name, or both events. */
const TWO_DAYS = /날짜|일자|두 ?날|\b(?:days|dates|day|date)\b|(?<!\p{L})(?:fechas?|días?)(?!\p{L})/iu;
/** "They are swapped", "I had them backwards", "둘이 바뀌었어요": it counts only when nothing but the days was spoken of. */
const THE_TWO = /\b(?:they|those|these|both|the two)(?: \w+)? (?:are|were|got|have been|had been)\b|\bthey['’]re\b|\b(?:them|those two|the two|both)\b|(?<![가-힣])(?:둘|두 ?개|서로)|(?<!\p{L})las(?!\p{L})/iu;
const swapIn = (text, evidence) => [text, ...partsOf(text).map((part) => part.text)].some((part) => swapsAlone(part) && !SWAP_NAMED.test(part) && evidence(part));
const saysDays = (text) => { const named = eventsNamed(text); return TWO_DAYS.test(text) || (named.move && named.sign); };
/** Whether a text says that the two days were exchanged. In doubt it does not: the page then asks for the day and offers no exchange. */
const exchanges = (text) => swapIn(text, saysDays);
/** A change of some other thing: "I switched phones", "휴대폰을 바꿨어요". */
const CHANGES = /\b(?:swap|switch|revers|exchang|chang)\w*|(?:뒤)?바[뀌뀐뀜꿔꿨꾼꼈][가-힣]*|반대[가-힣]*|거꾸로|(?<!\p{L})cambi\p{L}*/giu;
/** Words about days or about the list. An errand with one of them in it may speak of the kept day. */
const OF_DAYS = /날짜|일자|\b(?:days?|dates?)\b|(?<!\p{L})(?:días?|fechas?)(?!\p{L})/iu;
const LISTS_IT = /체크 ?리스트|목록|\b(?:check ?)?lists?\b|\bplan\b|(?<!\p{L})lista(?!\p{L})/iu;
/** Words that say nothing of a day, beside those of the gate. */
const FILLERS = /(?<!\p{L})(?:ok|okay|yes|yeah|yep|great|good|you|your|sure|would|like|want|help|question|also|too|just|see|show|put|get|start|delete|clear|remove|read|open|print|hey|there|with|deadlines?|sí|vale|quiero|también|ayuda|ver|crear|haz|hazme|crea|prepara|mi|la|lista|por favor|응|아|저기요|혹시|또|보여|보여줘요?|보여주세요|싶어요?|싶습니다|만들고|해줘요?|해주세요|뽑아줘요?)(?!\p{L})/giu;
const THING_WORDS = /(?<!\p{L})(?:old|big|small|broken|used|two|three|some|one|un|una|dos|viej[oa]s?|rot[oa]s?|하나|한|두|세|개|대|개요|대요|낡은|오래된|고장난|큰|작은|throw(?:ing)?|away|dispos\w*|discard|toss|tir(?:o|ar)|버려요?|버리는|버리나요|버릴까요)(?!\p{L})|\d+ ?(?:개|대)?/giu;
/** "No thanks", "아니요 괜찮아요": a no that takes nothing back. */
const NO_THANKS = /^\s*(?:(?:no|nope|아니요?|아뇨|không|不|不用)[\s,.!]*)?(?:(?:many )?thanks?(?: you)?|that['’]?s all|that is all|괜찮아요?|괜찮습니다|됐어요|됐습니다|없어요|없습니다|고마워요?|고맙습니다|감사합니다|(?:muchas )?gracias|nada más|cảm ơn|不用了?|谢谢)[\s!.]*$/iu;
/** Where one clause ends and the next begins: marks, joining words, a Korean verb's end, and the first word of a request. */
const CLAUSE_END = /[.!;,\n。，！；]|[?？]|(?<!\p{L})(?:and|but|then|while|so|plus|because|though|however|y|pero|luego|porque|그리고|그런데|근데|그래서|그러니까|하지만)(?!\p{L})|(?<=[가-힣](?:(?<!신)고|며|는데|은데|인데|던데|지만|니까|네|죠|요|습니다|입니다|[았었했됐]음|[아어여해라]서))\s|\s(?=(?:make|how|when|where|what|can|could|please|show|give|tell|haz|dime|cómo|cuándo|cuánto|dónde)(?!\p{L}))/giu;
const ONLY_NO = /^\s*(?:no|nope|nah|sorry|oops|actually|아니(?:요|오|야)?|아뇨|perdón)\s*$/iu;
/** The clauses of a message, each with its question mark. A "no" before a comma belongs to what follows it: "No, I own it". Before a full stop it stands for itself. */
function partsOf(text) {
  const parts = []; let from = 0, lead = "", joined = false;
  const push = (end, mark, next) => { const own = text.slice(from, end); if (own.trim()) { if (ONLY_NO.test(own) && /^[,，\s]$/.test(mark) && mark !== "\n") lead += `${own.trim()}${mark.trim()} `; else { parts.push({ text: `${lead}${own.trim()}${/[?？]/.test(mark) ? "?" : ""}`.trim(), joined }); lead = ""; } joined = false; } if (/^(?:and|y|그리고)$/i.test(mark)) joined = true; from = next; };
  for (const hit of text.matchAll(CLAUSE_END)) push(hit.index, hit[0], hit.index + hit[0].length);
  push(text.length, "", text.length); if (lead.trim()) parts.push({ text: lead.trim(), joined: false });
  return parts;
}
const harmless = (text) => allHarmless(text.replace(FILLERS, " "));
/** A clause without the things it names and the words that belong to a thing. Only the name goes: "misread" in "I misread papers" stays. */
const besideNames = (text) => mentions(text).filter((one) => one.to > one.from).map((one) => { const at = text.slice(one.from, one.to).toLowerCase().lastIndexOf(String(one.said).toLowerCase()); return at < 0 ? one : { from: one.from + at, to: one.from + at + String(one.said).length }; }).toSorted((a, b) => b.from - a.from).reduce((left, one) => `${left.slice(0, one.from)} ${left.slice(one.to)}`, text).replace(THING_WORDS, " ").replace(/(?<=\s)(?:은|는|이|가|을|를|도|랑|하고|요|이요)(?=\s|$)/gu, " ");
/**
 * Whether a message is proven to leave the kept days alone. Anything else drops them, and this is the only place that decides it. Every
 * clause has to be proven by itself: an errand the page knows excuses its own clause and none beside it.
 */
function leavesDay(text) {
  if (FIXED.has(text.trim()) || OTHER_REPORT.test(text) || NO_THANKS.test(text)) return true;
  const plain = text.replace(ASKS_DAY, " ");
  if (PIECE.test(plain) || LOOSE.test(plain)) return false;
  const parts = partsOf(text);
  // "When must I report my move and my lease": the second noun belongs to the request before it.
  return parts.every((part, i) => clauseLeaves(part.text) || (part.joined && i > 0 && REQUESTS.test(parts[i - 1].text) && !LISTS_IT.test(parts[i - 1].text) && /^(?:(?:the|my|our|la|el|mi) )?(?:move|lease|contract|mudanza|contrato)(?: report)?\??$/i.test(part.text)));
}
/** "My unit is 2025", "저는 2025호예요", "Piso 2025": the number of a home, and nothing else in the clause. */
const HOME_NUMBER = /^\s*(?:(?:i live in|i'm in|i am in|it's|my|our|the|we live in|저는|우리는|저희는|우리 ?집은|집은|vivo en|estoy en|mi|el|la|nuestro|我住|我的|我家是?|tôi ở|nhà tôi(?: là)?)\s*)*(?:(?:(?:unit|room|apartment|flat|suite|apt\.?|house|door)(?: number| no\.?)?(?: is|:)?|(?:piso|apartamento|habitación|departamento|puerta|número)(?: es| número)?|房间号?是?|房号是?|(?:phòng|căn hộ)(?: số)?)\s*#?\d{1,5}(?:호)?|\d{1,5}(?:동 ?\d{1,5})?호(?:예요|이에요|입니다|에 살아요|에 삽니다|요)?|\d{1,5} ?(?:号房间?|室))[\s.!]*$/iu;
/** "The lease number is 2025", "보증금은 2025만원이에요": a number or a sum of the lease, and nothing else in the clause. */
const LEASE_TERMS = /^\s*(?:(?:the|my|our)\s+)?(?:(?:lease|contract|rent|deposit|monthly rent)(?: number| no\.?| deposit| price)?(?: is|:| costs)?(?: for)?(?: (?:unit|room|flat|apartment))?\s*[#₩]?\d[\d,]*(?: ?(?:won|krw|million won|dollars))?|(?:(?:el|la|mi) )?(?:contrato|alquiler|fianza|depósito|renta)(?: número)?(?: es)?(?: (?:de|por))?\s*₩?\d[\d.,]*(?: ?wones?)?|(?:보증금|월세|전세금?|계약 ?번호|계약금)(?:은|는|이|가)? ?\d[\d,]*(?:천|백|십)?(?:만|억)? ?원?(?:이에요|예요|입니다|이고요?|요)?)[\s.!]*$/iu;
/**
 * One clause. With a word that disputes something it may speak only of the home, the status or a thing, in words the gate knows. Without
 * one it is made of known words and does not merely name one of the two events, or it is an errand or a detail of its own with no word
 * about days in it.
 */
function clauseLeaves(text) {
  if (OTHER_REPORT.test(text) || NO_THANKS.test(text) || HOME_NUMBER.test(text) || LEASE_TERMS.test(text)) return true;
  const named = eventsNamed(text), event = named.move || named.sign, home = !!homeOf([text]) || !!statusIn(text).kind || !!statusIn(text).mixed, things = mentions(text).length > 0;
  if (swapsAlone(text)) return false;
  if (DISPUTES.test(text)) return !event && !AMOUNT.test(text) && ((home && harmless(text.replace(DISPUTE_WORDS, " "))) || (!ONLY_NO.test(text.split(/[,，]/)[0]) && mentions(text.replace(DISPUTE_WORDS, " ")).length > 0 && harmless(besideNames(text.replace(DISPUTE_WORDS, " ")))));
  if (event && !REQUESTS.test(text) && !ERRANDS.test(text)) return false;
  if (harmless(text)) return true;
  if (AMOUNT.test(text) || PUTS_RIGHT.test(text) || OF_DAYS.test(text.replace(ASKS_DAY, " "))) return false;
  if (things && harmless(besideNames(text))) return true;
  // The list is made from the days: a wish for it is known word by word.
  if (LISTS_IT.test(text) && !things) return false;
  return ERRANDS.test(text) || stationsIn(text).length === 2 || (things && (REQUESTS.test(text) || ABOUT_A_THING.test(text))) || (!event && home);
}
/** "그건", "That is": points at the one day named before. */
const POINTS_BACK = /^\s*(?:(?:아니요?|아|no|oh|sorry)[\s,]+)?(?:그건|그거는|그날은|그 날은|그게|이건|that(?: is|['’]s| was)|it(?: is|['’]s| was)|es[ea] (?:es|era|fue))(?=\s)/iu;
const quiet = (part) => leavesDay(part) && !AMOUNT.test(part) && !movesDay(part) && !LOOSE.test(part.replace(ASKS_DAY, " "));
/**
 * What each message says of the two days: { move, sign, days, clear, button }. A role holds its day, "" when the message names the event and
 * its day stays open, or nothing. `clear`: the gate knows every word and each day stands with its own event. `days`: every day that stands there.
 */
/** A year as a word of its own, with a Korean ending or without. "2025호", "2025동" and "2025-3" are none. */
const YEAR_WORD = /^(20\d\d)(?:(?:년|年)(?:에|도|이요|요|이에요|예요|이었어요|이었습니다|입니다|이|은|이고|이라고|이야)?|요|이요|이에요|예요)?$/u;
/** The words that may stand beside a year when it alone is told. */
const BESIDE_YEAR = /^(?:yes|no|nope|sorry|oops|actually|oh|ah|it|that|was|in|the|year|of|not|but|rather|네|아니|아니요|아뇨|아|죄송해요|그건|그거|그게|말고|아니라|아니고|sí|perdón|fue|era|en|el|año|sino|是|不是|而是|là|năm|không|phải|mà)$/iu;
/** And when the signing is named with it: "the lease is from 2025", "계약은 2025년이에요". */
const BESIDE_SIGNING = /^(?:i|we|my|our|a|is|'s|from|on|to|back|signed|sign|signing|lease|contract|rental|제가|저는|저희|계약|계약은|계약을|계약도|계약일은|계약한|계약했어요|계약했습니다|계약했고|했어요|해는|건|날은|서명|서명은|서명한|서명했어요|임대차|임대차는|임대차계약은|전세|전세계약은|월세계약은|firmé|firmamos|firma|la|del?|es|contrato|alquiler|lo|签|签的|签了|合同|租约|我|的|ký|hợp|đồng|tôi)$/iu;
/**
 * The year a text tells for the signing, or 0. Every word of it has to be known here: a bare year, or a year with a word of the signing. A unit,
 * a room, a street, a price or a phone beside it means that the number is no year, and any word unknown here means that nothing is changed.
 */
function yearTold(text, today, bare = true) {
  const now = new Date(today).getUTCFullYear(); if (/[?？#$₩€]|\d[-–/.,:]\d|\d\s*[-–/]\s*\d/u.test(text)) return 0;
  const plain = text.normalize("NFC").replace(/\blast year\b|작년(?:이요|이에요|요|에)?|지난해|(?<!\p{L})(?:el )?año pasado|去年|năm (?:ngoái|trước)/giu, ` ${now - 1} `).replace(/\bthis year\b|올해(?:예요|요|에)?|금년|(?<!\p{L})este año|今年|năm nay/giu, ` ${now} `).replace(/(不是|而是|是|合同|签的|签了|签|我|的)/gu, " $1 ").replace(/(20\d\d(?:년|年)?)(?:이|은)? ?(말고|아니라|아니고)/gu, "$1 $2").replace(/[’']s\b/g, " 's");
  const words = plain.match(/'s|[\p{L}\p{M}\p{N}]+/gu) || [], years = words.filter((word) => YEAR_WORD.test(word)), rest = words.filter((word) => !YEAR_WORD.test(word)), signs = eventsNamed(plain).sign;
  if (!years.length || years.length > 2 || eventsNamed(plain).move || !rest.every((word) => BESIDE_YEAR.test(word) || (signs && BESIDE_SIGNING.test(word))) || !(signs || bare)) return 0;
  // "Not 2026 but 2025", "2026년 말고 2025년": the year that is denied goes.
  const of = (word) => Number(YEAR_WORD.exec(word)[1]), left = words.flatMap((word, i) => (!YEAR_WORD.test(word) || /^(?:not|不是|phải)$/i.test(words[i - 1] || "") || (/^in$/i.test(words[i - 1] || "") && /^not$/i.test(words[i - 2] || "")) || (/^no$/i.test(words[i - 1] || "") && years.length === 2 && i < words.length - 1) || /^(?:말고|아니라|아니고)$/.test(words[i + 1] || "") ? [] : [of(word)]));
  return left.length === 1 ? left[0] : 0;
}
/** The answer to the question for the year. The same day with its year is one, too. Another day is none. */
export function yearAnswer(at, years, lang, today, only = false) {
  const text = visitor.messages[at], told = yearTold(text, today), day = told && years.find((date) => Number(date.slice(0, 4)) === told); if (day) { visitor.yearAnswers.set(at, SAY.signed(day, lang)); return; }
  if (only) return;
  const { found } = daysAt(text, today); if (found.length === 1 && years.some((date) => date.slice(5) === found[0].date.slice(5))) visitor.dayAnswers.set(at, "signed");
}
const THIS_YEAR = /올해|\bthis year\b|(?<!\p{L})este año/iu;
function dayLabels(spoken, today) {
  const labels = [];
  for (const given of spoken) {
    const button = dayButton(given, today); if (button) { labels.push({ ...button, days: Object.values(button), clear: true, button: true }); continue; }
    const last = labels.findLast((one) => one.days.length)?.days || [], written = (date) => { const [, m, d] = date.split("-").map(Number); return /[가-힣]/.test(given) ? `${m}월 ${d}일` : /\b(?:es[ea]|fue|era)\b/i.test(given) ? `${d} de ${MESES[m - 1]}` : `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${d}`; };
    // "그건 계약일이고", "20일은 계약일이고": the day that was named in full before.
    let points = false, text = last.length === 1 ? given.replace(POINTS_BACK, (hit) => { points = true; return (/[가-힣]/.test(hit) ? `${written(last[0])}은` : `${written(last[0])} is`); }) : given;
    text = text.replace(/^\s*(?:(?:아니(?:요|오|야|에요)?|아|no|nope|sorry|oops|actually|perdón)[\s,.!]+)+(?=\S)/iu, "");
    const { found, bad, moved, text: left } = daysAt(text, today), days = [...new Set(found.map((one) => one.date))], bareIn = (part) => BARE_DAY.test(daysAt(part, today).text), open = BARE_DAY.test(left), one = { days, points: points ? last[0] : "", clear: false, twin: found.some((day) => day.twin), yearless: weekdayNumbers(given).length || THIS_YEAR.test(given) ? [] : found.filter((day) => day.yearless && Date.parse(day.date) <= today).map((day) => day.date) };
    labels.push(one);
    if (bad.length || moved.length || one.twin || !days.length) continue;
    const give = (list) => { const roles = list.map(([, role]) => role); if (roles.every(Boolean) && new Set(roles).size === roles.length) { for (const [date, role] of list) one[role] = date; one.clear = true; } };
    if (days.length === 1 && !open) { give([[days[0], eventOf(text, days[0], today)]]); continue; }
    const parts = text.split(/(?<=[.?!;\n])\s+/), dated = parts.filter((part) => daysAt(part, today).found.length || bareIn(part));
    if (!parts.every((part) => dated.includes(part) || quiet(part))) continue;
    if (days.length === 1) {
      // "12월 20일은 계약일이고 3일에 입주했어요": one day is placed, the month of the other is not said.
      const clauses = clausesOf(text).map(([a, b]) => text.slice(a, b)), whole = clauses.filter((part) => daysAt(part, today).found.length), bare = clauses.filter(bareIn);
      const role = whole.length === 1 && bare.length === 1 && whole[0] !== bare[0] ? eventOf(whole[0], days[0], today) : "", other = role === "move" ? "sign" : "move", named = role && eventsNamed(bare[0]);
      if (role && named[other] && !named[role]) { one[role] = days[0]; one[other] = ""; one.clear = true; }
    } else if (days.length === 2 && found.length === 2 && !open) {
      if (dated.length === 2) { const spots = dated.map((part) => daysAt(part, today).found.map((day) => day.date)); if (spots.every((list) => list.length === 1)) give(dated.map((part, i) => [spots[i][0], eventOf(part, spots[i][0], today)])); continue; }
      // Two days in one sentence: every place where it can be cut in two has to give the same two events.
      const [a, b] = daysAt(dated[0], today).found, ways = new Map();
      for (const cut of dated[0].matchAll(/[\s,]+/g)) if (cut.index >= a.to && cut.index < b.from) { const roles = [eventOf(dated[0].slice(0, cut.index), a.date, today), eventOf(dated[0].slice(cut.index + cut[0].length), b.date, today)]; if (roles[0] && roles[1] && roles[0] !== roles[1]) ways.set(roles.join(), roles); }
      if (ways.size === 1) { const [roles] = ways.values(); give([[a.date, roles[0]], [b.date, roles[1]]]); }
    }
  }
  return labels;
}
/** A day with no event beside it, in answer to our question or not. */
const bareDay = (text, label, today) => !label.clear && !label.twin && label.days.length === 1 && ["move", "sign"].every((role) => certainDay(text, label.days[0], role, { bare: true, today }));
/** The bare day at `i` can be either: both events are spoken of and neither has a day yet. */
function eitherDay(spoken, labels, i) {
  const named = spoken.slice(0, i + 1).map(eventsNamed), asked = [...visitor.dayAnswers].filter(([at]) => at <= i).map(([, slot]) => slot);
  return named.some((one) => one.sign) && (named.some((one) => one.move) || asked.includes("moveDay")) && !labels.some((one) => one.move || one.sign);
}
/** The answers to our question for a day that do not say what the day is of. One that a later message gives to the other event is taken back. */
function answeredDays(spoken, labels, today) {
  return labels.map((label, i) => {
    const role = { moveDay: "move", signed: "sign" }[visitor.dayAnswers.get(i)]; if (!role || label.clear || label.twin || label.days.length !== 1 || eitherDay(spoken, labels, i) || !certainDay(spoken[i], label.days[0], role, { bare: true, today })) return null;
    const other = role === "move" ? "sign" : "move", date = label.days[0];
    return { role: labels.slice(i + 1).some((one) => one[other] === date && one[role] !== date) ? "" : role, date };
  });
}
/** The year a message tells for the signing without a day: { year, alone }. `alone`: nothing else stands in it. `open`: a signing day without its year was told before, so "that was last year" speaks of it. */
function signYearIn(text, today, open) {
  const whole = yearTold(text, today, open); if (whole) return { year: whole, alone: true };
  for (const { text: part } of partsOf(text)) { const year = daysAt(part, today).found.length ? 0 : yearTold(part, today, false); if (year) return { year, alone: false }; }
  return null;
}
/** A lease is signed some weeks before the move, or soon after it. A signing day without its year is one of this year when that puts it at most 120 days before the known moving day or 30 after it. Then nobody is asked, and the answer says which year was taken. */
function yearByMove(sign, move) {
  if (!sign.year || !move.sure) return sign;
  const before = (Date.parse(move.sure) - Date.parse(sign.ask[0])) / DAY;
  return before <= 120 && before >= -30 ? { sure: sign.ask[0], at: sign.at, newest: sign.newest, assumed: sign.ask } : sign;
}
/**
 * The one place where a day becomes one that is counted from. The messages are read in their order, and the last word on an event counts.
 * A message keeps the day of before only when it is proven to leave it alone (leavesDay). Every other message drops it first, for both
 * events, and puts back only what it says fully and surely: a pressed button, an answer to our question, or a day that stands with its own
 * event among words the gate knows. A day of the other event is none of this one, wherever it stands. So a reading that fails leads to a
 * question. `loose` is what the reader makes of the chat, for a day that was never sure. `at`: the message the day stands in.
 */
function oneDay(role, loose, spoken, today, labels = dayLabels(spoken, today)) {
  const other = role === "move" ? "sign" : "move", answers = answeredDays(spoken, labels, today); let kept, at = -1, dropped = "", droppedAt = -1, doubted = -1, grave = false, offer = "", open = false, told = 0;
  const set = (date, i) => { kept = date; at = i; doubted = -1; offer = ""; open = role === "sign" && !!labels[i].yearless?.includes(date); if (open && told) { kept = `${told}${date.slice(4)}`; open = false; } }, drop = (i, own = true) => { offer = ""; if (kept) { dropped = kept; droppedAt = i; grave = false; } grave ||= own && !ofTheOther(spoken[i], role) && (disputesDay(spoken[i]) || labels[i].days.length > 0); if (kept !== undefined || marksNew(spoken[i], role)) doubted = i; if (kept !== undefined) kept = ""; };
  for (const [i, text] of spoken.entries()) {
    const one = labels[i], answer = answers[i];
    if (one.button) { if (role in one) set(one[role], i); continue; }
    // "I signed in 2025", "that was last year": the year alone. It belongs to the signing day that is told without one, before or after it.
    const year = role === "sign" ? signYearIn(text, today, open) : null;
    if (year) { told = year.year; if (kept && open) { set(`${told}${kept.slice(4)}`, i); open = false; continue; } if (year.alone) continue; }
    const disputes = DISPUTES.test(text);
    if (one.clear) {
      const before = kept; if (disputes) drop(i, role in one);
      if (!(role in one)) continue;
      if (!one[role]) { drop(i); kept = ""; continue; }
      // "그건 이사일이고": the day is told by pointing at one of before. It is offered, never counted from.
      if (one.points === one[role]) { drop(i); kept = ""; offer = one[role]; continue; }
      const settles = disputes || visitor.dayAnswers.has(i) || other in one;
      // A second day for the same event with nothing that corrects the first, and a first day after an amount of time nobody could place: asked.
      if (!settles && ((before && before !== one[role]) || (before === undefined && spoken.slice(0, i).some((past, k) => !labels[k].clear && !answers[k] && AMOUNT.test(past))) || (!labels.some((label) => label[other]) && loose.ask && loose.sure !== one[role]))) { drop(i); kept = ""; offer = one[role]; } else set(one[role], i);
    } else if (answer) { if (disputes) drop(i); if (answer.role === role) set(answer.date, i); }
    else if (one.days.length || !leavesDay(text)) drop(i);
  }
  // What the newest message does to the day: it settles it, puts it in question, or says nothing of it.
  const end = spoken.length - 1, newest = kept && at === end ? kept : doubted === end ? "?" : "";
  if (kept && !open) return { sure: kept, at, newest };
  // Asked before the list was wanted does not count: the day is asked for once more when the list is made, and then no more.
  const asked = [...visitor.dayAsked].some(([place, slot]) => slot === (role === "move" ? "moveDay" : "signed") && place >= Math.max(doubted, open ? at + 1 : 0) && spoken.slice(0, place).some((text) => PLAN.test(text)));
  // "I signed on November 21": it can be the one of last year as well. The year is asked for before a last day is counted.
  if (kept) return { ask: [kept, `${Number(kept.slice(0, 4)) - 1}${kept.slice(4)}`], year: true, lost: !asked, newest, at };
  const left = { ask: offer ? [offer] : plainlySaid(role, spoken, labels, answers, today), lost: !asked && ((kept === "" && doubted >= 0) || (kept === undefined && labels.some((one, i) => one.twin && eventsNamed(spoken[i])[role]))), dropped, droppedAt, doubted, still: grave ? "" : dropped, newest };
  if (kept === "" || loose.sure || loose.ask) return left;
  return role === "move" && labels.some((one) => one.days.length) && movesDay(spoken.join(". ")) && !spoken.some((text) => rolesIn(text).some((one) => one.role === "sign")) ? left : { ...loose, newest };
}
/**
 * The day that may stand on a button: the one day of the whole chat, written plainly as the day of the event, in a sentence that the gate
 * knows word by word, with no other sentence that counts, moves, puts right or names a day. Anything else gives no button: the page asks
 * for the actual day and the date box takes it. A day that is worked out, spoken in part or stands beside another one is never offered.
 */
function plainlySaid(role, spoken, labels, answers, today) {
  const parts = spoken.flatMap((text, i) => ((labels[i].clear && !(role in labels[i])) ? [] : text.split(/(?<=[.?!;\n])\s+/).map((part) => ({ part, bare: answers[i]?.role === role }))));
  const names = ({ part }) => { const { found, bad, moved } = daysAt(part, today); return found.length || bad.length || moved.length || daysWritten(part).length; }, here = parts.filter(names);
  if (here.length !== 1 || !parts.every((one) => one === here[0] || quiet(one.part))) return [];
  const { found, bad, moved } = daysAt(here[0].part, today);
  return found.length === 1 && !bad.length && !moved.length && !found[0].twin && certainDay(here[0].part, found[0].date, role, { bare: here[0].bare, today }) ? [found[0].date] : [];
}
/** A bare day while both events are open: it is asked back with its two meanings. */
function whichDay(spoken, labels, today) {
  const i = labels.findLastIndex((one) => one.days.length);
  return i >= 0 && bareDay(spoken[i], labels[i], today) && eitherDay(spoken, labels, i) && spoken.slice(i + 1).every(quiet) ? labels[i].days[0] : "";
}
/** Whether a message that drops the days speaks of them. One that is only not understood does not, and the page asks whether the day of before still holds. */
function disputesDay(text) {
  const named = eventsNamed(text), other = text.replace(ASKS_DAY, " "), bare = partsOf(text).some((part) => swapsAlone(part.text)), plain = bare || OF_DAYS.test(other) ? other : other.replace(CHANGES, " ");
  return named.move || named.sign || bare || [DISPUTES, PUTS_RIGHT, OF_DAYS, AMOUNT, PIECE, LOOSE].some((one) => one.test(plain));
}
/** "No, I moved on the 20th": it tells the day of one event and says nothing of the other, whose day is offered back. "That was the move" is none of these. */
function ofTheOther(text, role) {
  const named = eventsNamed(text), other = role === "move" ? "sign" : "move";
  return named[other] && !named[role] && !partsOf(text).some((part) => swapsAlone(part.text)) && !/그건|그거|그게|그 ?날|이건|\b(?:that|it|this)\b|(?<!\p{L})(?:es[eoa]|fue|era)(?!\p{L})/iu.test(text) && [PIECE, LOOSE, AMOUNT].some((one) => one.test(text));
}
const DISPUTES_ALL = new RegExp(`(?:${DISPUTES.source})[가-힣]*`, "giu");
/** "Both days are incorrect", "두 날짜 다 틀렸어요": both are asked for again. */
const BOTH_WRONG = /\b(?:both|the two|two|all)(?: of)?(?: the| my| these| those| two)* (?:days|dates)\b|\b(?:days|dates)\b[^.?!]{0,12}\bboth\b|(?:두|양쪽) ?(?:날짜|날|일자)|(?<!(?:배송|배달|근무|여행|예약|방문|수거|출근|시험) ?)(?:날짜|날|일자)[^.?!]{0,8}(?:둘|두 ?개|모두|다(?= ))|(?<!\p{L})(?:ambas|las dos) fechas/iu;
const bothWrong = (text) => partsOf(text).some(({ text: part }) => BOTH_WRONG.test(part) && DISPUTES.test(part) && !swapsAlone(part) && !PIECE.test(part));
/**
 * Whether a message in a new chat puts the day of a list saved before in question. There the days were not spoken of, so it takes a clause
 * that disputes a day or an event, says that they were exchanged, or names this event without being understood.
 */
function marksNew(text, role) {
  const other = role === "move" ? "sign" : "move";
  return partsOf(text).some(({ text: part }) => {
    const plain = part.replace(ASKS_DAY, " "), own = [...plain.replace(DISPUTES_ALL, " ").matchAll(/[\p{L}\p{N}]+/gu)].every(([word]) => OF_AN_EXCHANGE.test(word) || /^(?:on|list|checklist|saved|above|here|right|correct|too|also|틀렸[가-힣]*|잘못[가-힣]*|됐[가-힣]*|다|모두|체크리스트[가-힣]*|목록[가-힣]*)$/iu.test(word)), piece = PIECE.test(plain) || LOOSE.test(plain); if (clauseLeaves(part) && !piece) return false;
    const named = eventsNamed(part), event = named.move || named.sign, disputes = DISPUTES.test(part) || PUTS_RIGHT.test(part.replace(OF_DAYS, " "));
    return exchanges(part) || bothWrong(part) || (disputes && (event || piece || (own && OF_DAYS.test(plain)))) || (named[role] || (event && !named[other]));
  });
}
/** "I got the dates backwards": both days fell with the last word on them, and that word says they were exchanged. The exchanged pair is asked for. A lease is not signed on a day to come. */
const onlyDays = (spoken, at) => spoken.slice(0, at + 1).every((text) => !mentions(text).length && !ERRANDS.test(text.replace(PLAN, " ").replace(new RegExp(LISTS_IT.source, "giu"), " "))) && partsOf(spoken[at]).every((part) => swapsAlone(part.text) || clauseLeaves(part.text));
function exchanged(spoken, move, sign, today) {
  const at = move.droppedAt ?? -1;
  return at >= 0 && sign.droppedAt === at && move.doubted === at && sign.doubted === at && (exchanges(spoken[at]) || (swapIn(spoken[at], (text) => THE_TWO.test(text)) && onlyDays(spoken, at))) && move.dropped !== sign.dropped && Date.parse(move.dropped) <= today ? { move: sign.dropped, sign: move.dropped } : null;
}
/** Which day to ask for after "both days are wrong", as long as nothing but answers came behind it: "moveDay", then "signed", then "". */
function reopens(spoken, move, sign) {
  const at = spoken.findLastIndex(bothWrong), asked = (slot) => [...visitor.dayAsked].some(([place, one]) => one === slot && place > at); if (at < 0) return "";
  if (!spoken.slice(at + 1).every((text) => daysWritten(text).length || leavesDay(text))) return "";
  return !move.sure && !asked("moveDay") ? "moveDay" : !sign.sure && !asked("signed") ? "signed" : "";
}
let read = { key: "", words: null };
/** Everything the checks need, read from the visitor's words. null when there is no chat turn. */
export function said(today) {
  if (!visitor.messages?.length) return null;
  const key = JSON.stringify([today, visitor.vetoed, visitor.replies && [...visitor.replies], [...visitor.dayAnswers], visitor.tongued, visitor.messages]);
  if (read.key !== key) read = { key, words: readAll(today) };
  return read.words;
}
function readAll(today) {
  const every = visitor.messages, texts = every.slice(-6);
  if (visitor.vetoed > every.length) visitor.vetoed = 0;
  const last = texts.at(-1);
  // Answers to our questions belong to the message they answer. After a no, an older wish is over.
  let start = texts.length - 1;
  while (start > 0 && !newTopic(texts[start]) && isAnswer(texts[start], texts.slice(Math.max(0, start - 3), start).some((text) => /\bmov|\blease\b|이사|전입|계약|신고|\bmud|\bcontrato\b/i.test(text)) && tellsDetail(texts[start], today) || !visitor.replies || visitor.replies.has(every.length - texts.length + start)) && every.length - texts.length + start > visitor.vetoed) start--;
  const request = texts[start], answers = texts.slice(start + 1);
  // What stands in a note says nothing of the visitor: "add pay rent on January 5" is no moving day and no tenant.
  const spoken = every.map((text) => notesIn(text, today).left), recent = spoken.slice(-6);
  const newest = (read) => { for (const text of recent.toReversed()) { const value = read(text); if (value) return value; } return null; };
  // "It was two days after that", "하루 먼저요": a later message that shifts the day ends the day before it.
  const day = (role) => {
    for (let i = recent.length - 1; i >= 0; i--) {
      const { found, moved } = daysAt(recent[i], today), before = moved.length || (i && SHIFTED.test(recent[i])) ? recent.slice(0, i).toReversed().map((text) => readDays(text, today)[role]).find(Boolean) : null;
      if (before && !found.some((one) => !one.near) && !OTHER_ERRAND.test(recent[i])) return { ask: before.sure ? moved.map((more) => new Date(Date.parse(before.sure) + more * DAY).toISOString().slice(0, 10)) : before.ask };
      const value = readDays(recent[i], today)[role]; if (value) return value;
    }
    return {};
  };
  const labels = dayLabels(spoken, today), unopened = spoken.map(withoutUnsigned), move = oneDay("move", day("move"), unopened, today, unopened.every((text, i) => text === spoken[i]) ? labels : dayLabels(unopened, today)), sign = yearByMove(oneDay("sign", day("sign"), spoken, today, labels), move), which = whichDay(spoken, labels, today), swapped = exchanged(spoken, move, sign, today), { notes, unsure, left } = notesIn(request, today), keepList = keepsList(every);
  const going = spoken.some(leavesAnyang), city = spoken.reduce((city, text, i) => (SAY.town.en[1] === text || SAY.town.ko[1] === text || SAY.town.es[1] === text || NOT_HOME.test(text) && !cityIn(text) ? city || "another city" : cityIn(text) || (namesHome(text) || (i && /^\s*(?:yes|yeah|yep|yup|sí|si|네|넵|예|맞아요|맞습니다)(?!\p{L})/iu.test(text)) ? "" : city)), "");
  // Cancelling a pickup or a booking of the city is another matter.
  const unplan = !CLEARS.test(left) && languageOf(left) !== "other" && !/한전|한국전력|자동 ?(?:납부|이체)|외국인|체류|출입국|\bimmigration\b|inmigraci|수거|폐기물|\bpick ?up\b|\bcollection\b|\brecogida\b/i.test(left) ? UNPLAN.exec(left)?.[0] || "" : "";
  const languages = texts.slice(start).map(languageOf), typed = typedNo();
  // The newest message that says anything of status decides, and the message being answered when it names others.
  const at = spoken.findLastIndex((text) => { const { kind, mixed } = statusIn(text); return kind || mixed; }), who = at >= 0 ? statusIn(spoken[at]) : {}, wish = every.length - texts.length + start;
  const mixed = !!who.mixed || (statusIn(left).people === true && at <= wish);
  return {
    /** The message before the request, for "how much?" and "the frame only". */
    before: texts[start - 1] || "", prior: texts.slice(0, start), wished: every.some((text) => PLAN.test(text) || CLEARS.test(text) || notesIn(text, today).notes.length > 0),
    language: languages[0] === "other" ? "other" : languages.at(-1), answerIn: texts.slice(start).map(wantedLanguage).findLast(Boolean) || "", away: Object.values(SAY.town).some((list) => list[1] === every.findLast((text) => Object.values(SAY.town).flat().includes(text))), last, request: left, whole: request, answers, all: texts.join("\n"),
    /** The one certain moving day, or the days to ask about. The same for the day of signing. */
    /** Said in this chat that the lease is not signed yet, with no day of signing known: that day is asked for beside the list. */
    unsigned: !sign.sure && spoken.some(unsignedIn),
    /** A chat in Chinese or Vietnamese: a day of signing in doubt is asked for beside the list and does not hold it up. */
    tongued: !!visitor.tongued, signTold: !!visitor.tongued && !sign.sure && spoken.some((text) => /\bsigned the lease\b|\bLease date\b/.test(text)), dates: move.sure ? [move.sure] : [], askDay: move.ask || null, droppedDay: move.dropped || "", newest: { move: move.newest || "", sign: sign.newest || "" }, droppedSign: sign.dropped || "", signed: sign.sure || "", askSigned: sign.ask || null, signLost: !sign.sure && !!sign.lost, signYear: !!sign.year, assumed: sign.assumed || null, reopened: reopens(spoken, move, sign), whichDay: which, swapped, still: { move: move.sure ? "" : move.still || "", sign: sign.sure ? "" : sign.still || "" },
    /** Whether that day stands in an earlier message: then the answer shows it again before it counts from it. */
    dayPicked: !!move.sure && !!dayButton(spoken[move.at], today), signedPicked: !!sign.sure && !!dayButton(spoken[sign.at], today),
    dayBefore: !!move.sure && move.at < every.length - 1, signedBefore: !!sign.sure && sign.at < every.length - 1,
    city, homeTown: answers.some((text) => SAY.town.en[0] === text || SAY.town.ko[0] === text || SAY.town.es[0] === text), town: answers.some((text) => SAY.town.en[0] === text || SAY.town.ko[0] === text || SAY.town.es[0] === text) ? {} : city && !cityIn(left) ? (going ? {} : { city }) : townOf(left), going, settled: spoken.some(namesHome) || every.some((text) => SAY.town.en[0] === text || SAY.town.ko[0] === text || SAY.town.es[0] === text),
    keepList: keepList || typed, no: typed, past: !!move.sure && Date.parse(move.sure) < today,
    /** The visitor's own status, only when it is certain. "visitor": they say that they are not registered. `mixed`: the rules stand side by side, and nobody is told which is theirs. */
    status: mixed ? (who.none ? "visitor" : null) : who.kind || null, mixed, pending: (mixed && who.pending) || "", home: homeOf(spoken),
    notes: keepList || typed ? [] : notes, noteUnsure: !keepList && !typed && unsure,
    unplan, wantsPlan: !unplan && !keepList && !typed && !unsure && !!PLAN.test(left) && !/^\s*$/.test(left),
    /** One item off the list, or ticked: the page's own buttons do that. */
    takesOff: (/^[^.?!]{1,16}(?:만|은|는|도)? ?(?:취소|빼 ?줘|지워)[가-힣]{0,3}[.!]?$/.test(left) && !mentions(left).length && !/출입국|수거|폐기물|계약|신고 ?취소|다 ?지워/.test(left) && every.slice(0, -1).some((text) => notesIn(text, today).notes.length || PLAN.test(text))) || /\b(?:remove|delete|erase|take|cross)\b[^.?!]*\b(?:from|off) (?:my |the )?(?:check ?)?list\b|^\s*(?:please )?(?:remove|delete|erase|mark|tick|cross)(?: off)? (?:it|that|this)\b[^.?!]{0,8}[.!?]*\s*$|\bdone with\b|\b(?:quita|borra|elimina)(?!\p{L})[^.?!]*\blista\b|(?:목록|리스트)에서[^.?!]*(?:지워|빼|삭제)/iu.test(left) && !/\b(?:everything|all|whole|todo|toda)\b|전부|모두|다 지/iu.test(left),
    clears: !keepList && !typed && CLEARS.test(left) && /\b(?:check ?list|list|everything|plan)\b|목록|리스트|\blista\b|^\s*(?:아니\S* )?(?:전부|모두|다) ?(?:지워|삭제|비워)/i.test(left),
  };
}

/** The stations a text names, in the order of the ride, or fewer than two. */
export function stationsIn(text) {
  const found = Object.entries(STATIONS).flatMap(([id, one]) => { const hit = new RegExp(`\\b${one.en}\\b|${one.ko}`, "iu").exec(text); return hit ? [{ id, at: hit.index, from: /(?:\bfrom|\bde|\bdesde)\s+(?:the )?$/i.test(text.slice(0, hit.index)) || /^(?:역)?(?:에서|부터)/.test(text.slice(hit.index + hit[0].length)), to: /(?:\bto|\ba|\bhasta)\s+(?:the )?$/i.test(text.slice(0, hit.index)) || /^(?:역)?(?:까지|으로|로|에 ?(?:가|어떻))/.test(text.slice(hit.index + hit[0].length)) }] : []; });
  // "In Anyang" is the city. It is a station when it stands with "from", "to", "station" or as one of just two names.
  const named = found.length > 2 ? found.filter((one) => one.from || one.to) : found;
  if (named.length !== 2) return [];
  const [a, b] = named.sort((x, y) => x.at - y.at), turned = (b.from && !a.from) || (a.to && !b.to);
  return turned ? [b.id, a.id] : [a.id, b.id];
}
