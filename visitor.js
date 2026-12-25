// What the visitor said, read by code. Each detail comes out as certain, or as a question with the answers that are possible.
// Nothing is chosen for the visitor: what can be read in two ways is asked back.

import { STATIONS } from "./data.js";
import { cityIn, namesHome, townOf } from "./desk.js";
import { mentions } from "./things.js";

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
  /** A button of the question sent this message. */
  sent: false,
};

/** Names the running turn: the same words sent again later are another turn. */
export const turnKey = () => (visitor.messages ? `${visitor.messages.length} ${visitor.messages.at(-1)}` : "");
/** A message that is a no and nothing else. */
const ONLY_NO = /^\s*(?:no+|nope|nah|no[, ]+(?:thanks|thank you|don['’]?t|please don['’]?t|leave it|stop)|don['’]?t|stop|cancel|never ?mind|아니요?|아뇨|아니에요|아니오|싫어요?|됐어요?|괜찮아요|하지 ?마(?:세요|요)?|취소(?:해 ?주세요|요)?|no,? gracias|déjalo|cancela)[\s.!,]*$/iu;
export const saidNo = () => !!visitor.messages && (visitor.declined === turnKey() || ONLY_NO.test(visitor.messages.at(-1) || ""));
export const noteNo = () => { visitor.declined = turnKey(); visitor.vetoed = visitor.messages?.length || 0; };

const SPANISH = new Set("el los las un una unos unas de del que qué cómo como dónde donde cuándo cuando cuánto en con para por mi mis tengo tiro tirar vivo soy me puedo hay está es y mudo mudé mude alquilo lista viejo vieja al se ya cuánto cuanto precio multa plazo mudanza extranjero extranjera registrado registrada coreano coreana tarde casero alquiler hasta soy no reportar declarar".split(" "));
/** Little words of other languages. Without one of them, plain letters are read as English: what is not understood gives no fact. */
const FOREIGN = /\b(?:wie|ich|der|das|den|dem|ein|eine|einen|und|ist|wo|kann|mein|meine|nicht|comment|je|les|une|pour|dans|mon|il|gli|della|dove|posso|uma|onde|como posso|saya|bagaimana|cara|dan|hoe|een|het|waar|jak|gdzie|toi|lam|sao)\b/i;
const NOT_SPANISH = /[ãõçàèìòùâêîôûäöüßøåœ]|\b(?:não|você|uma|meu|minha|são|onde fica|il|lo|gli|della|perché|sono|le|les|des|une|est|je|où|amb|els|què)\b/i;

/** "ko", "en", "es" or "other". The first three are answered from fixed wording. */
export function languageOf(text) {
  const count = (script) => (text.match(new RegExp(`\\p{Script=${script}}`, "gu")) || []).length;
  const [hangul, latin] = [count("Hangul"), count("Latin")];
  if (hangul > latin) return "ko";
  if (latin && !NOT_SPANISH.test(text)) {
    const spanish = new Set((text.toLowerCase().match(/[a-zà-ÿ]+/g) || []).filter((word) => SPANISH.has(word))).size;
    if (/[¿¡ñ]/i.test(text) ? spanish > 0 || latin < 12 : spanish >= 2 || (/[áéíóú]/i.test(text) && mentions(text, true).length > 0 && !FOREIGN.test(text))) return "es";
  }
  if ((text.match(/\p{L}/gu) || []).length > (hangul + latin) * 1.2 || /[à-öø-ÿ\u0100-\u024f\u1e00-\u1eff]/i.test(text)) return "other";
  return FOREIGN.test(text) ? "other" : "en";
}

const iso = (y, m, d) => {
  const time = Date.UTC(y, m - 1, d);
  return new Date(time).getUTCMonth() === m - 1 && d > 0 ? new Date(time).toISOString().slice(0, 10) : null;
};

// The tense says on which side of today a day without a year lies.
const BEHIND = /\b(?:moved|signed|arrived|came|was|were|did|got|since|already|bought|started|ago)\b|(?:이사|전입|계약|입주|서명)(?:를|을)? ?(?:했|하였|왔|갔|한 ?(?:지|날|뒤|후)|마쳤|끝냈)|(?:왔|갔|했|됐|었|았)(?:어|는데|습니다|고|지만|네|다)|(?:^|[^\p{L}])(?:me mud[eé]|nos mudamos|firmé|firmamos|llegué|ya)(?!\p{L})/iu;
const AHEAD = /\b(?:will|going to|gonna|plan to|want to|about to)\b|['’]ll\b|\b(?:i|we) (?:move|sign)\b|\b(?:am|are|is|['’]m|['’]re) (?:also )?(?:moving|signing)\b|^\s*(?:moving|move)\b|(?:이사|전입|계약|입주)(?:를|을)? ?(?:해요|합니다|할|하려|갈|가요|갑니다|예정|들어가|하는데|하고)|\b(?:me mudo|nos mudamos el|firmo|voy a|vamos a)\b/iu;
/** Every day a text names, with its place in the text. A date without a year follows the tense of its clause; with none, it is the next one, or one up to 60 days ago. */
function daysAt(text, today) {
  const spoken = text, clauses = clausesOf(text.replace(/\b(\d{1,2}),? (?=20\d\d\b)/g, (all) => all.replace(",", " ")));
  const tenseAt = (at) => { const [a, b] = clauses.find(([from, to]) => from <= at && at < to) || [0, spoken.length], clause = spoken.slice(a, b); return BEHIND.test(clause) ? (AHEAD.test(clause) ? 0 : -1) : AHEAD.test(clause) ? 1 : 0; };
  const year = new Date(today).getUTCFullYear();
  const found = [];
  const put = (date, match) => { if (date) found.push({ date, from: match.at(-2), to: match.at(-2) + match[0].length }); };
  const add = (match, y, m, d) => {
    const time = Date.parse(iso(year, m, d)), tense = y ? 0 : tenseAt(match.at(-2));
    const more = y ? 0 : tense < 0 ? (time > today ? -1 : 0) : tense > 0 ? (time < today ? 1 : 0) : time < today - 60 * DAY ? 1 : 0;
    const date = iso(Number(y) || year + more, m, d); put(date, match);
    // Without a year, a day more than half a year away can as well be the one of the year next to it.
    if (date && !y && Math.abs(Date.parse(date) - today) > 183 * DAY) found.at(-1).twin = iso(year + more + (Date.parse(date) > today ? -1 : 1), m, d);
  };
  // What was read is blanked out at the same length, so that every place in the text stays right.
  const all = (pattern, use) => { text = text.replace(new RegExp(pattern, "giu"), (...match) => { use(match); return "\u0001".repeat(match[0].length); }); };
  const month = (name) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1, mes = (name) => MESES.indexOf(name.toLowerCase()) + 1;
  const day = (match, more) => put(new Date(today + more * DAY).toISOString().slice(0, 10), match);
  all("(20\\d\\d)[-./](\\d{1,2})[-./](\\d{1,2})", (m) => add(m, m[1], +m[2], +m[3]));
  all("(?:(20\\d\\d)년 ?)?(\\d{1,2})월 ?(\\d{1,2})일", (m) => add(m, m[1], +m[2], +m[3]));
  all(`\\b(\\d{1,2}) de (${MESES.join("|")})(?:,? (?:de |del )?(20\\d\\d))?`, (m) => add(m, m[3], mes(m[2]), +m[1]));
  // "January 4 or 5" names two days.
  all(`\\b${MONTH} (\\d{1,2})(?:st|nd|rd|th)? ?(?:or|and|to|-|–) ?(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\d| ?(?:am|pm|:))(?:,? (20\\d\\d))?`, (m) => { add(m, m[4], month(m[1]), +m[2]); add(m, m[4], month(m[1]), +m[3]); });
  all(`\\b${MONTH} (\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? (20\\d\\d))?`, (m) => add(m, m[3], month(m[1]), +m[2]));
  all(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MONTH}\\b(?:,? (20\\d\\d))?`, (m) => add(m, m[3], month(m[2]), +m[1]));
  const count = "(\\d{1,2}|a|one|two|three|four|five|six)", number = (word) => Number(word) || { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }[word.toLowerCase()];
  all(`\\b${count} (day|week)s? ago\\b`, (m) => day(m, -number(m[1]) * (/week/i.test(m[2]) ? 7 : 1)));
  all(`\\bin ${count} (day|week)s?\\b`, (m) => day(m, number(m[1]) * (/week/i.test(m[2]) ? 7 : 1)));
  all("\\bhace (\\d{1,2}|un|una|dos|tres|cuatro|cinco|seis) (d[ií]as?|semanas?)(?!\\p{L})", (m) => day(m, -(Number(m[1]) || { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 }[m[1].toLowerCase()]) * (/sem/i.test(m[2]) ? 7 : 1)));
  all(`\\b(?:been|is) ${count} (day|week)s? since\\b`, (m) => day(m, -number(m[1]) * (/week/i.test(m[2]) ? 7 : 1)));
  all("(\\d{1,2}) ?(일|주)(?:이|가)? ?(?:됐|되었|된|지났|지난)", (m) => day(m, -m[1] * (m[2] === "주" ? 7 : 1)));
  all("일주일 ?(뒤|후|전)(?!입)", (m) => day(m, m[1] === "전" ? -7 : 7));
  all("(\\d{1,2}) ?(일|주) ?(뒤|후|전)(?!입)", (m) => day(m, m[1] * (m[2] === "주" ? 7 : 1) * (m[3] === "전" ? -1 : 1)));
  all("\\bday after tomorrow\\b|모레|\\bpasado mañana", (m) => day(m, 2));
  all("\\btomorrow\\b|내일|(?<!\\bla |\\bpor la )\\bmañana(?![\\p{L}])", (m) => day(m, 1));
  all("\\byesterday\\b|어제|\\bayer\\b", (m) => day(m, -1));
  const named = found.length;
  all("\\btoday\\b|오늘|\\bhoy\\b", (m) => { day(m, 0); if (named) found.at(-1).today = true; });
  return { text, found: found.sort((a, b) => a.from - b.from) };
}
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
  "(?<move>\\bmov(?:e|ed|ing|es)\\b|이사|입주|전입|\\bm[eu]?\\s?mud(?:o|é|e|a|ar|amos)(?!\\p{L})|\\bmud(?:o|é|e|a|ar|arme|amos|anza)(?!\\p{L}))",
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
    if (/\bnot (?:on )?(?:the )?$/i.test(plain.slice(0, from)) || /^(?:이|가)? ?아니/.test(plain.slice(to))) continue;
    const [a, b] = clauses.find(([start, end]) => start <= from && from < end) || [0, plain.length];
    const roles = rolesIn(plain.slice(a, b)), before = roles.filter((one) => one.at + a < from), after = roles.filter((one) => one.at + a >= to);
    // Korean puts the verb last, English and Spanish mostly before the date.
    const korean = /[가-힣]/.test(plain.slice(a, b)), topic = korean && topicOf(plain.slice(a, from), found.some((one) => one.from >= a && one.from < from));
    const near = topic ? topic : korean ? (after[1] && after[1].at - after[0].at <= 4 ? after[1] : after[0]) || before.at(-1) : before.at(-1) || after[0];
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
  pending: /거소 ?신고(?:를|는)? ?(?:아직 ?)?(?:안|못)|(?:등록|거소증|등록증|카드|비자)(?:을|를|은|이|가)? ?(?:신청 ?중|신청했|신청하고|만료|분실|잃어)|\b(?:no|without|w\/o)(?: an?| my)? (?:arc|(?:residence|registration|alien registration) card)|\b(?:arc|card|registration)\b[^.?!]{0,20}\b(?:pending|expired|lost)\b|\b(?:applied|applying|waiting) for (?:my |an? |the )?(?:arc|residence card|registration card|alien registration)|\boverstay\w*|\bsin (?:la |mi )?tarjeta\b/giu,
  // On a short visit, or not registered: Article 36 of the Immigration Act speaks of registered foreigners only.
  visitor: /\b[ABC]-?[1-9]\b(?! ?(?:paper|size|sheet))|\b(?:tourist|short[- ]term) visa\b|\btourists?\b|\bvisa[- ]?(?:free|waiver)\b|\bK-?ETA\b|\b(?:not|never|un)[- ]?(?:yet )?registered(?: (?:as a foreign\w*(?: resident)?|foreign\w*(?: resident)?|in korea|with immigration|yet|resident))?(?=\s*(?:$|[.,;!?]|\b(?:and|but|so)\b))|미등록|(?:외국인 ?)?등록(?:을|이|은)? ?(?:아직 ?)?(?:안 ?(?:했|한|돼|되)|하지 않|되지 않|못 ?했)|관광 ?비자|단기 ?비자|관광객|\bturistas?\b|\bvisado de turista\b|\bno (?:estoy|estamos) registrad[oa]s?\b/giu,
  overseas: /\bF-?4\b|domestic residence (?:card|report)|(?:overseas|ethnic) koreans?|foreign[- ]national(?:ity)? koreans?|korean (?:with|of|who has) (?:a |an )?(?:foreign|other|another|us|american) (?:nationality|passport|citizenship)|거소|재외동포|외국국적|외국 국적 동포|corean[oa] (?:con|de) (?:nacionalidad|pasaporte) (?:extranjer[oa]|estadounidense)/giu,
  foreigner: /\bforeign(?:ers?| residents?| nationals?)?\b(?! (?:citizen|currency|language))|\bexpats?\b|\bresidence card|alien registration|\bARC\b|\b(?:[DEGH]-?\d{1,2}|F-?[1-356])(?= ?(?:visa|card|비자))|\b(?:[DEGH]-\d{1,2}|F-[1-356])(?!\d)|외국인|\bextranjer[oa]s?\b|tarjeta de residencia/giu,
  citizen: /(?<=\b(?:wife|husband|son|daughter|partner|mother|father|spouse) is (?:a )?)korean\b(?![- ](?:american|canadian|chinese|russian))|(?<=(?:^|[,.;])\s*)korean(?=\s*(?:$|[,.;?]))|\bkorean (?:citizens?|nationals?|citizenship)\b(?! of)|\bnacionalidad (?:sur)?coreana\b|\bcitizens? of (?:south )?korea\b|\b(?:i['’]?m|i am|we are|we['’]re) (?:not )?(?:a |both )?(?:south )?korean\b(?![- ](?:american|canadian|australian|chinese|russian|with (?:an? )?\w+ (?:nationality|passport|citizenship)|by|descent|adoptee|language|speaker))|내국인|한국인|대한민국 국민|한국 ?국적|한국 사람|\bciudadan[oa]s? (?:sur)?corean[oa]s?|\bsoy (?:sur)?corean[oa]\b(?! (?:con|de|estadounidense))/giu,
};
const HOME = {
  owns: /\b(?:i|we) (?:now |already )?(?:do not |don['’]?t )?own\b|\bown(?:ed)? (?:it|the|my|our)\b|\bmy own (?:home|house|flat|apartment|place)\b|homeowner|\b(?:bought|buying|purchased) (?:(?:it|this|a|the|my|our|new|own) ?)*(?:home|house|flat|apartment|place|condo)\b|자가|매매|집을 ?(?:샀|사서)|\b(?:casa|piso|apartamento) propi[oa]\b|\b(?:soy|es) (?:el |la )?(?:dueñ[oa]|propietari[oa])\b|\bcompr(?:é|amos|ado) (?:la|una|mi|el|un) (?:casa|piso|apartamento)/giu,
  rents: /\brent(?:s|ed|ing|al|er)?\b|\blease\b|\b(?:am|i['’]?m|as) (?:a|the) tenant\b|jeonse|wolse|월세|월셋|전세|전셋|임대(?!인)|임차|세 ?들|\balquil\w*|\barrend\w*|\barriendo\b|\binquilin[oa]\b/giu,
};
const NOT_BEFORE = /(?:\bnot\b|\bno(?! (?:i|i['’]m|we|it)\b)|n['’]t\b|\bdont\b|\bnever\b|\bneither\b|\bnor\b|\bwithout\b|\bsin\b|\bni\b|\btampoco\b)(?:\s+[\p{L}'’-]+){0,4}\s*$/iu;
/** "Not a citizen or a foreigner" denies both. */
const NOT_OR = /(?:\bnot\b|n['’]t\b|\bneither\b|\bno (?:soy|somos|tengo)\b|\bni\b)[^.;!?]*\b(?:or|nor|ni|o)\s+(?:an?\s+|the\s+|un[ao]?\s+|on\s+)?(?:registered\s+)?$/iu;
const BOTH_AFTER = /^\s*(?:도|이나|이거나)\s[^.!?]*(?:아니|아닌|아닙|아녜)/;
const NOT_AFTER = /^\s*(?:카드|비자|동포|자격|신분|국적|계약)?(?:이|가|은|는|도|로)?\s*(?:아니|아닌|아닙|아녜|아녀|없|안 )/;
const PAST = /\b(?:was|were|used to be|formerly|former|ex|era)\b(?:\s+[\p{L}'’-]+){0,3}\s*$/iu;
const IF = /\bif\b|\bwhether\b|\bfor\b(?! me)|만약|라면|이면|\bsi\b/i;
const PERSON = /(?<!\bwith )\b(?:my|his|her|their|our|the|a) (?:[a-z]+ ){0,2}?(?:wife|husband|spouse|partner|girlfriend|boyfriend|friend|landlord|landlady|roommate|flatmate|boss|mother|father|mom|dad|parents|son|daughter|brother|sister|cousin|colleague|neighbou?r|child|kids?|children|owner|agent)\b|\b(?:he|she|they)\b|(?:아내|남편|친구|집주인|임대인|부모님|어머니|아버지|와이프|배우자|룸메이트|아이|아들|딸|자녀|동생|언니|오빠|누나|형)(?:는|은|가|이|도)(?=\s)|(?<!con )\bmi (?:esposa|esposo|marido|mujer|pareja|amig[oa]|caser[oa]|madre|padre|hij[oa]|herman[oa])\b/giu;
// Whom somebody lives with or is married to says nothing of themselves: "with my foreign wife", "외국인 아내와", "mi esposa extranjera".
const KIN = "(?:wife|husband|spouse|partner|girlfriend|boyfriend|fianc[eé]e?|friend|landlord|landlady|roommate|flatmate|housemate|boss|mother|father|mom|dad|parents|son|daughter|brother|sister|cousin|colleague|neighbou?r|child|kids?|children|family|owner|agent)s?";
const KIN_ES = "(?:esposa|esposo|marido|mujer|pareja|novi[oa]|amig[oa]|caser[oa]|madre|padre|hij[oa]|herman[oa])s?";
const KIN_KO = "(?:아내|부인|와이프|남편|배우자|여자친구|남자친구|친구|룸메이트|집주인|임대인|부모님?|어머니|아버지|가족|아이|아들|딸|자녀|동생|언니|오빠|누나|형)";
const NEAR_ONES = new RegExp([
  `(?<=\\b(?:my|our|his|her|their|a|an|the) )(?:(?!(?:and|or|but|my|is|the|with|card|visa|i)\\b)[\\w-]+ ){1,4}?(?=${KIN}\\b)`, `(?<=\\b${KIN}\\b,? )(?:who|whose|that)\\b[^.;?!]*?(?=,|$|[.;?!]| and I\\b)`, `(?<=\\bwith (?:my|our|a|the) ${KIN}['’]?s? )[^.;,?!]*?(?=$|[.;,?!]| and\\b)`,
  "\\b(?:married|engaged) to [^.;,?!]*?(?=$|[.;,?!]| and\\b| but\\b)", "\\bcasad[oa] con [^.;,?!]*?(?=$|[.;,?!]| y\\b| pero\\b)",
  `(?<=\\b(?:mi|mis|un|una) ${KIN_ES} )(?:es )?(?:extranjer|corean|surcorean|F-?4)\\p{L}*`,
  `(?:등록 ?)?(?:외국인|한국인|한국 ?사람|내국인|재외동포|동포|F-?4)(?:인|의|이신|비자|인 제|인 우리)? ?(?=${KIN_KO})`, "(?:외국인|한국인|한국 ?사람|재외동포)(?:이랑|랑|과|와|하고) ?(?:결혼|같이|함께)",
].join("|"), "giu");
const SELF = /\bI\b|\bi['’]?m\b|\bwe\b|\bme\b(?! mud)|(?:^|\s)(?:저|나|제가|내가|저희|우리)(?:는|도|가)?(?=\s)|\byo\b|\bsoy\b/giu;

/** A subject this page has no word for: "my nephew is", "조카는". What follows is said of that person. */
const SOMEONE = /\b(?:my|our|his|her|their|the) (?:\w+ )?\w+ (?=(?:is|has|holds|was)\b)|(?<![가-힣])(?!(?:저|나|제|내|우리|저희|비자|카드|국적|신분|자격)[은는이가도])[가-힣]{1,6}(?:은|는)(?= (?:등록|외국|한국|F|재외|대한|내국))/giu;

/** Which kinds a text says of the visitor, which it denies, and what it says of others. */
function claims(text, kinds) {
  const yes = new Set(), no = new Set(), others = [];
  const tell = (who, kind) => { if (!others.some((one) => one.who === who && one.kind === kind)) others.push({ who, kind }); };
  let other = "";
  text = text.replace(NEAR_ONES, (hit, ...rest) => {
    const at = rest.findLast((one) => typeof one === "number"), kin = new RegExp(`^\\s?(?:${KIN}|${KIN_KO})`, "iu").exec(text.slice(at + hit.length))?.[0] || new RegExp(`(?:${KIN}|${KIN_ES})(?=[ ,]*$)`, "iu").exec(text.slice(0, at))?.[0];
    if (kin) for (const [kind, pattern] of Object.entries(kinds)) if (hit.search(pattern) >= 0 && !/\bnot\b|아니/.test(hit)) { tell(kin.trim(), kind); break; }
    return "\u0002".repeat(hit.length);
  });
  for (const [a, b] of clausesOf(text)) {
    let clause = text.slice(a, b);
    // Who rents is told anew in each sentence: "My wife is a foreigner. We rent."
    if (kinds === HOME && /[.!?\n]\s*$/.test(text.slice(0, a))) other = "";
    const people = [...[...clause.matchAll(PERSON), ...clause.matchAll(SOMEONE)].map((match) => [match.index, match[0].trim()]), ...[...clause.matchAll(SELF)].map((match) => [match.index, ""])].sort((x, y) => x[0] - y[0]);
    const before = other;
    for (const [kind, pattern] of Object.entries(kinds)) {
      for (const match of [...clause.matchAll(pattern)]) {
        // The match may hold the "I" itself.
        const about = people.filter(([at]) => at <= match.index).at(-1), who = about ? about[1] : before;
        const lead = clause.slice(0, match.index), tail = clause.slice(match.index + match[0].length);
        if (IF.test(lead) || /^(?:이|인)?(?:라면|면(?=\s|$))/.test(tail) || PAST.test(lead) || /^이?었|^였/.test(tail)) continue;
        if (kind === "pending") { yes.add(kind); continue; }
        const denied = NOT_BEFORE.test(lead) || NOT_OR.test(lead) || BOTH_AFTER.test(tail) || (kind !== "visitor" && kind !== "pending" && /\bnot\b|n['’]t\b|\bdont\b/i.test(match[0])) || NOT_AFTER.test(tail);
        if (who) { if (!denied) tell(who.replace(/^(?:my|our|his|her|their|the|an?|mi) |(?<=[가-힣])(?:은|는|이|가|도)$/giu, ""), kind); } else (denied ? no : yes).add(kind);
      }
      // "Domestic residence card" is not also a "residence card".
      clause = clause.replace(pattern, (hit) => "\u0001".repeat(hit.length));
    }
    if (people.length) other = people.at(-1)[1];
  }
  return { yes, no, others };
}

/** The newest thing the visitor said of themselves, or null when they said nothing, denied it or said two things at once. */
function newestClaim(texts, kinds, settle) {
  const denied = new Set();
  for (const text of texts.toReversed()) {
    const { yes, no } = claims(text, kinds);
    for (const kind of yes) if (denied.has(kind)) yes.delete(kind);
    const value = settle(yes, no);
    if (value !== undefined) return value;
    for (const kind of no) denied.add(kind);
  }
  return null;
}
/** An F-4 card holder is a foreigner too, so both together mean the card. Any other two contradict each other. */
export const statusOf = (texts) => newestClaim(texts, STATUS, (yes) => {
  if (yes.has("pending")) return null;
  if (yes.has("visitor") && !yes.has("citizen") && !yes.has("overseas")) return "visitor";
  if (yes.has("overseas") && !yes.has("citizen") && !yes.has("visitor")) return "overseas";
  return yes.size > 1 ? null : [...yes][0];
});
/** The family and housemates a text names with a status of their own. A landlord or a boss moves nowhere. */
const peopleIn = (text) => claims(text, STATUS).others.filter(({ who }) => !/landlord|landlady|boss|agent|owner|\b(?:he|she|they)\b|\bother\b|\bone\b|caser[oa]|집주인|임대인|신고|전입/iu.test(who)).filter((one, i, all) => all.findIndex((other) => other.who === one.who) === i || one.kind === "overseas");
/** "Not renting" is enough to leave the lease out. "I do not own it" does not say that they rent. */
export const homeOf = (texts) => newestClaim(texts, HOME, (yes, no) => (yes.size > 1 ? null : yes.size ? [...yes][0] : no.has("rents") ? "owns" : undefined));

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
const CLEARS = /\b(?:delete|clear|empty|erase|remove|wipe)\b|지워|삭제|비워|\b(?:borra|elimina|vacía)(?!\p{L})/iu;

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
const ORDER = /(?:^|[,;:]|\b(?:and|then|also|please|just|but|instead|you|y|pero|también|por favor|no))\s*["'“]?$/iu;
const NOT_ADD = /(?:\b(?:do not|don['’]?t|dont|never|not|no need to|without|no)\s+(?:\w+\s+){0,2})$/i;
const PLANNISH = /^(?:(?:please|my|our|the|all|both|these|those|a|new|moving|move|things|for|mudanza|mis?|las?|los?|이사|이사하는|제|내|관련|신고|모든) ?)*(?:plan|tasks?|deadlines?|dates?|checklist|list|it|this|that|them|these|those|everything|things|tareas|plazos|fechas|todo|esto|eso|계획|할 ?일|기한|일정|날짜|이것|이거|그거|전부|모두|다|좀)?$/iu;
const trimNote = (text) => text.replace(/^[\s,;:]+/, "").replace(/^(["'“‘])(.*)["'”’]\s*$/u, "$2").replace(/(?:[\s,;:]+(?:and|but|then|y|pero|please|instead|por favor))*[\s,;:.!?]*$/iu, "").trim();

/** The notes a message asks for, and whether it denies one. `unsure`: it asks for a note this page cannot cut out for certain. */
export function notesIn(text, today) {
  const notes = [], spans = [];
  let denied = false, unsure = false;
  const put = (raw, from, to) => {
    const note = trimNote(raw);
    if (/^(?:nothing|nada)$/i.test(note)) { denied = true; spans.push([from, to]); return; }
    if (!note || PLANNISH.test(note)) return;
    if (/^(?:it|this|that|them|these)\b|\b(?:no wait|wait no|I mean|scratch that)\b/i.test(note)) { unsure = true; spans.push([from, to]); return; }
    spans.push([from, to]);
    const { found, text: left } = daysAt(note, today), days = new Set(found.map((one) => one.date));
    notes.push({ text: note, due: days.size === 1 && Date.parse([...days][0]) >= today && !found.some((one) => BESIDE.test(note.slice(0, one.from)) || /(?:\bnot(?: on)?|\bno(?: el)?)\s*$/i.test(note.slice(0, one.from)) || /^\s*(?:에는?\s*)?(?:전|이전|이후|후|부터|말고)(?!입)/.test(note.slice(one.to))) && !LOOSE.test(left) && !weekdaysIn(left, today).length ? [...days][0] : "" });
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
      if (list && /^[\s,;]*(?:no\b|not\b|but\b|wait|actually|or\b|I mean)|\d/i.test(rest.slice(list.index + list[0].length))) { unsure = true; spans.push([match.index + hit.index, match.index + sentence.length]); return; }
      put(wish, match.index + hit.index, match.index + from + (list ? list.index + list[0].length : rest.length));
    });
    const colon = /^\s*(?:내 |제 )?(?:체크 ?리스트|목록|리스트|할 ?일)에? ?(?:추가|넣어|적어)[^:]{0,6}[:：]\s*(.+)$/su.exec(sentence);
    if (colon) { put(colon[1], match.index, match.index + sentence.length); continue; }
    const ko = /^(?<lead>.*?)(?:추가|넣어|적어|메모해|기록해|올려)(?<tail>.*)$/su.exec(sentence);
    if (ko && /목록|리스트|할 ?일|추가|메모|기록/.test(sentence)) {
      if (/^[^,]*(?:안 |않|말|못|마세요|마요|지 ?마|필요 ?없)/.test(ko.groups.tail) || /(?:안|못) $/.test(ko.groups.lead)) { denied = true; spans.push([match.index, match.index + sentence.length]); continue; }
      const raw = ko.groups.lead.replace(/(?:^|\s)(?:(?:제|내|저의|나의|이사) ?)?(?:체크 ?리스트|목록|리스트|할 ?일)(?:에다가?|에|으로|로)?(?=\s|$)/u, " ").replace(/\s+/g, " ").trim().replace(/(?<=[가-힣])(?:을|를|도|좀)$/u, "");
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
const LOOSE = new RegExp(`\\b(?:last|next) year\\b|작년|재작년|내년|\\b(?:año pasado|próximo año)\\b|\u0001 ?(?:week|주\\b)|주차|째 ?주|\\b\\d{1,2}(?:st|nd|rd|th)\\b|(?<!\\d)\\d{1,2}일(?! ?(?:안|이내|내|동안|간|까지|만|째))|\\bel (?:d[ií]a )?\\d{1,2}\\b|\\b(?:or|o)\\s+\\d{1,2}\\b(?! ?(?:seat|person|people|plaza))|\\b(?:around|early|late in|mid|maybe|perhaps|probably|not sure|or so|sometime)\\b|쯤|경에|초에|말에|중순|아마|\\b(?:quizás?|tal vez|alrededor|principios|finales|mediados)\\b|\\b(?:last|next|this) (?:week|weekend|month)\\b|\\b(?:a|\\d+|two|three) months? ago\\b|\\d+ ?(?:개월|달) ?전|(?:지난|다음|이번) ?(?:주|달)(?! ?[월화수목금토일]요일)|\\b(?:semana|mes) (?:pasad[oa]|que viene|próxim[oa])|\\bpróxim[oa] (?:semana|mes)|\\b\\d{1,2}[/.]\\d{1,2}\\b|\\b(?:in|en) ${MONTH}|\\b(?:en|de) (?:${MESES.join("|")})\\b|\\d{1,2}월`, "iu");
const sentencesOf = (text) => { const parts = []; let from = 0; for (const match of text.matchAll(/[.!?\n](?=\s|$)/g)) { parts.push([from, match.index]); from = match.index + 1; } parts.push([from, text.length]); return parts; };
const sameMonth = (date, day) => { const [y, m] = date.split("-").map(Number); return iso(y, m, day); };

/** Before or after a day is another day. */
const BESIDE = /\b(?:before|after|until|since|from|between|antes del?|después del?|desde el|hasta el)\s+(?:the )?$/i, BESIDE_AFTER = /^\s*(?:전|이전|이후|후|까지|부터)(?!입)/;
/** The days of one message by role. A role holds `sure` (one day) or `ask` (the days it can be, maybe none). null: the message names no day for it. */
function readDays(text, today) {
  // "On Sunday, February 14" is one phrase.
  text = text.replace(/(?<=\b(?:sun|mon|tues|wednes|thurs|fri|satur)day|\b(?:domingo|lunes|martes|miércoles|jueves|viernes|sábado)),/giu, " ");
  const days = daysOf(text, today), { text: left, found } = daysAt(text, today), out = { move: null, sign: null }, clauses = clausesOf(left);
  const roles = (part) => new Set(rolesIn(part).map((one) => one.role)), whole = roles(left);
  const doubt = { move: new Set(), sign: new Set() }, doubted = { move: false, sign: false };
  const raise = (part, more) => { const has = roles(part); for (const role of ["move", "sign"]) if (has.has(role) || (!has.size && (!whole.size || whole.has(role)))) { doubted[role] = true; for (const day of more) if (day) doubt[role].add(day); } };
  for (const [a, b] of sentencesOf(left)) {
    const part = left.slice(a, b), here = found.filter((one) => one.from >= a && one.from < b && !one.today);
    for (const one of here) {
      const [from, to] = clauses.find(([start, end]) => start <= one.from && one.from < end) || [a, b], lead = left.slice(from, one.from);
      if (BESIDE.test(lead) || BESIDE_AFTER.test(left.slice(one.to)) || (/\b(?:not|never)\b|n['’]t\b|\bno (?:me|nos)\b/i.test(lead) && roles(lead).has("move"))) raise(left.slice(from, to), here.map((other) => other.date));
    }
    const twins = here.filter((one) => one.twin);
    if (twins.length) raise(part, twins.flatMap((one) => [one.date, one.twin]));
    if (LOOSE.test(part)) {
      const numbers = [...part.matchAll(/(?<!\d)(\d{1,2})(?=일|st|nd|rd|th)|\bel (?:d[ií]a )?(\d{1,2})\b|\b(?:or|o) (\d{1,2})\b/giu)].map((one) => Number(one[1] || one[2] || one[3]));
      raise(part, [...here.map((one) => one.date), ...(here.length ? numbers.map((day) => sameMonth(here[0].date, day)) : [])]);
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
    if (doubted[role] || named[role].length > 1) out[role] = { ask: [...new Set([...named[role], ...doubt[role]])].sort().slice(0, 4) };
    else if (named[role].length) out[role] = { sure: named[role][0] };
  }
  return out;
}
const weekdayNumbers = (text) => WEEKDAYS.flatMap((names, i) => (new RegExp(`\\b${names[0]}\\b|${names[1]}|\\b${names[2]}(?!\\p{L})`, "iu").test(text) ? [i] : []));

// ---- The sentences the buttons send. Each says one thing, so the answer to a question is never read in two ways.

/** The day with its weekday, so that a wrong weekday is seen at once. */
const longDay = (date, lang) => { const [y, m, d] = date.split("-").map(Number), week = WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()][{ en: 0, ko: 1, es: 2 }[lang]]; return lang === "ko" ? `${y}년 ${m}월 ${d}일 ${week}` : lang === "es" ? `${week}, ${d} de ${MESES[m - 1]} de ${y}` : new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", year: "numeric", month: "long", day: "numeric" }); };
export const SAY = {
  moveDay: (date, lang) => ({ en: `I move on ${longDay(date, lang)}.`, ko: `이사하는 날은 ${longDay(date, lang)}이에요.`, es: `Me mudo el ${longDay(date, lang)}.` })[lang],
  signed: (date, lang) => ({ en: `I signed the lease on ${longDay(date, lang)}.`, ko: `계약한 날은 ${longDay(date, lang)}이에요.`, es: `Firmé el contrato el ${longDay(date, lang)}.` })[lang],
  status: { en: ["I am a Korean citizen.", "I am a registered foreign resident.", "I have an F-4 card.", "I am not registered in Korea."], ko: ["저는 대한민국 국민이에요.", "저는 등록외국인이에요.", "저는 F-4 카드가 있어요.", "저는 외국인등록을 안 했어요."], es: ["Soy ciudadano coreano.", "Soy residente extranjero registrado.", "Tengo la tarjeta F-4.", "No estoy registrado en Corea."] },
  home: { en: ["I rent.", "I do not rent."], ko: ["세를 들어 살아요.", "세를 들어 살지 않아요."], es: ["Vivo de alquiler.", "No vivo de alquiler."] },
  town: { en: ["Yes, in Anyang.", "No, not in Anyang."], ko: ["네, 안양이에요.", "아니요, 안양이 아니에요."], es: ["Sí, en Anyang.", "No, no en Anyang."] },
  fine: { en: ["I mean a late report of the move.", "I mean a late report of the lease.", "I mean another report."], ko: ["늦은 전입신고를 말해요.", "늦은 임대차신고를 말해요.", "다른 신고를 말해요."], es: ["Hablo de la declaración de la mudanza.", "Hablo de la declaración del contrato de alquiler.", "Hablo de otra declaración."] },
};
const FIXED = new Set(Object.values(SAY).flatMap((one) => (typeof one === "function" ? [] : Object.values(one).flat())));
/** A message that only answers a question of ours: a button's sentence, or a few words with a detail and no wish of their own. */
export const isAnswer = (text, asked = true) => FIXED.has(text.trim()) || ["en", "ko", "es"].some((lang) => [SAY.moveDay, SAY.signed].some((say) => new RegExp(`^${say("2027-01-01", lang).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/2027|January|enero|Friday|금요일|viernes|(?<!\d)1(?!\d)/g, "[\\p{L}\\d]+")}$`, "u").test(text.trim())))
  || (asked && text.split(/\s+/).length <= 12 && !/[?？]|\b(?:how|what|when|where|make|add|delete)\b|어떻게|언제|얼마|어디|추가|만들|\b(?:cómo|cuándo|cuánto|dónde|haz|añade)\b/iu.test(text) && !mentions(text).length);

/** "Sorry, the 14th", "no, I have an F-4 card": a detail for the question before it. */
const tellsDetail = (text, today) => daysAt(text, today).found.length > 0 || !!statusOf([text]) || !!homeOf([text]);
let read = { key: "", words: null };
/** Everything the checks need, read from the visitor's words. null when there is no chat turn. */
export function said(today) {
  if (!visitor.messages?.length) return null;
  const key = JSON.stringify([today, visitor.vetoed, visitor.replies && [...visitor.replies], visitor.messages]);
  if (read.key !== key) read = { key, words: readAll(today) };
  return read.words;
}
function readAll(today) {
  const every = visitor.messages, texts = every.slice(-6);
  if (visitor.vetoed > every.length) visitor.vetoed = 0;
  const last = texts.at(-1);
  // Answers to our questions belong to the message they answer. After a no, an older wish is over.
  let start = texts.length - 1;
  while (start > 0 && isAnswer(texts[start], /\bmov|\blease\b|이사|전입|계약|신고|\bmud|\bcontrato\b/i.test(texts[start - 1]) && tellsDetail(texts[start], today) || !visitor.replies || visitor.replies.has(every.length - texts.length + start)) && every.length - texts.length + start > visitor.vetoed) start--;
  const request = texts[start], answers = texts.slice(start + 1);
  // What stands in a note says nothing of the visitor: "add pay rent on January 5" is no moving day and no tenant.
  const spoken = every.map((text) => notesIn(text, today).left), recent = spoken.slice(-6);
  const newest = (read) => { for (const text of recent.toReversed()) { const value = read(text); if (value) return value; } return null; };
  const day = (role) => newest((text) => readDays(text, today)[role]) || {};
  const move = day("move"), sign = day("sign"), { notes, unsure, left } = notesIn(request, today), keepList = keepsList(every);
  const city = spoken.reduce((city, text, i) => (SAY.town.en[1] === text || SAY.town.ko[1] === text || SAY.town.es[1] === text ? city || "another city" : cityIn(text) || (namesHome(text) || (i && /^\s*(?:yes|yeah|yep|yup|sí|si|네|넵|예|맞아요|맞습니다)(?!\p{L})/iu.test(text)) ? "" : city)), "");
  const languages = texts.slice(start).map(languageOf);
  return {
    /** The message before the request, for "how much?" and "the frame only". */
    before: texts[start - 1] || "",
    language: languages[0] === "other" ? "other" : languages.at(-1), last, request: left, whole: request, answers, all: texts.join("\n"),
    /** The one certain moving day, or the days to ask about. The same for the day of signing. */
    dates: move.sure ? [move.sure] : [], askDay: move.ask || null, signed: sign.sure || "", askSigned: sign.ask || null,
    city, town: answers.some((text) => SAY.town.en[0] === text || SAY.town.ko[0] === text || SAY.town.es[0] === text) ? {} : city && !cityIn(left) ? { city } : townOf(left),
    keepList, past: !!move.sure && Date.parse(move.sure) < today,
    status: statusOf(spoken), home: homeOf(spoken),
    /** Others in the message with a status of their own: each has a rule of their own. */
    people: peopleIn(left),
    notes: keepList ? [] : notes, noteUnsure: !keepList && unsure,
    wantsPlan: !keepList && !unsure && !!PLAN.test(left) && !/^\s*$/.test(left),
    /** One item off the list, or ticked: the page's own buttons do that. */
    takesOff: /\b(?:remove|delete|erase|take|cross)\b[^.?!]*\b(?:from|off) (?:my |the )?(?:check ?)?list\b|^\s*(?:please )?(?:remove|delete|erase|mark|tick|cross)(?: off)? (?:it|that|this)\b[^.?!]{0,8}[.!?]*\s*$|\bdone with\b|\b(?:quita|borra|elimina)(?!\p{L})[^.?!]*\blista\b|(?:목록|리스트)에서[^.?!]*(?:지워|빼|삭제)/iu.test(left) && !/\b(?:everything|all|whole|todo|toda)\b|전부|모두|다 지/iu.test(left),
    clears: !keepList && CLEARS.test(left) && /\b(?:check ?list|list|everything|plan)\b|목록|리스트|\blista\b/i.test(left),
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
