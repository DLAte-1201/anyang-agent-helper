// What the visitor said, read by code. The model picks tools and fills in their arguments. These checks make sure that
// dates, status and changes to the checklist come from the visitor's own words and not from a guess.

import { cityIn, namesHome } from "./desk.js";

const DAY = 86_400_000;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const WEEKDAYS = [["sunday", "일요일", "domingo"], ["monday", "월요일", "lunes"], ["tuesday", "화요일", "martes"], ["wednesday", "수요일", "miércoles"], ["thursday", "목요일", "jueves"], ["friday", "금요일", "viernes"], ["saturday", "토요일", "sábado"]];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const ENGLISH = new Set("a an the i my me we you your it is are am do does did how what where when which who can could to of in on for and with please have has put this that thanks hello hi moving throw away get go".split(" "));

export const visitor = {
  /** The visitor's messages in this chat, oldest first. null outside a chat turn: the page's own buttons need no check. */
  messages: null,
  /** Set by the page: shows a question and resolves to true only for the yes button. */
  confirm: null,
  /** The turn in which the visitor pressed no. Nothing is written until their next message. */
  declined: "",
  /** How many messages there were at the last no. What was asked for up to there is over. */
  vetoed: 0,
};

/** Names the running turn: the same words sent again later are another turn. */
export const turnKey = () => (visitor.messages ? `${visitor.messages.length} ${visitor.messages.at(-1)}` : "");
/** A message that is a no and nothing else. */
const ONLY_NO = /^\s*(?:no+|nope|nah|no[, ]+(?:thanks|thank you|don['’]?t|please don['’]?t|leave it|stop)|don['’]?t|stop|cancel|never ?mind|아니요?|아뇨|아니에요|아니오|싫어요?|됐어요?|괜찮아요|하지 ?마(?:세요|요)?|취소(?:해 ?주세요|요)?|no,? gracias|déjalo|cancela)[\s.!,]*$/iu;
export const saidNo = () => !!visitor.messages && (visitor.declined === turnKey() || ONLY_NO.test(visitor.messages.at(-1) || ""));
export const noteNo = () => { visitor.declined = turnKey(); visitor.vetoed = visitor.messages?.length || 0; };

const SPANISH = new Set("el los las un una unos unas de del que qué cómo como dónde donde cuándo cuando cuánto en con para por mi mis tengo tiro tirar vivo soy me puedo hay está es y mudo mudé alquilo lista viejo vieja al se ya".split(" "));
const NOT_SPANISH = /[ãõçàèìòùâêîôûäöüßøåœ]|\b(?:não|você|uma|meu|minha|são|onde fica|il|lo|gli|della|perché|sono|le|les|des|une|est|je|où|amb|els|què)\b/i;

/** "ko", "en", "es" or "other". The first three are answered from fixed wording. */
export function languageOf(text) {
  const count = (script) => (text.match(new RegExp(`\\p{Script=${script}}`, "gu")) || []).length;
  const [hangul, latin] = [count("Hangul"), count("Latin")];
  if (hangul > latin) return "ko";
  if (latin && !NOT_SPANISH.test(text)) {
    const spanish = new Set((text.toLowerCase().match(/[a-zà-ÿ]+/g) || []).filter((word) => SPANISH.has(word))).size;
    if (/[¿¡ñ]/i.test(text) ? spanish > 0 || latin < 12 : spanish >= 2) return "es";
  }
  if ((text.match(/\p{L}/gu) || []).length > (hangul + latin) * 1.2 || /[à-öø-ÿ\u0100-\u024f\u1e00-\u1eff]/i.test(text)) return "other";
  const words = text.toLowerCase().match(/[a-z']+/g) || [];
  return words.length < 4 || words.filter((word) => ENGLISH.has(word)).length >= words.length / 8 ? "en" : "other";
}

const iso = (y, m, d) => {
  const time = Date.UTC(y, m - 1, d);
  return new Date(time).getUTCMonth() === m - 1 && d > 0 ? new Date(time).toISOString().slice(0, 10) : null;
};

// The tense says on which side of today a day without a year lies.
const BEHIND = /\b(?:moved|signed|arrived|came|was|were|did|got|since|already|bought|started|ago)\b|(?:이사|전입|계약|입주|서명)(?:를|을)? ?(?:했|하였|왔|갔|한 ?(?:지|날|뒤|후)|마쳤|끝냈)|(?:왔|갔|했|됐|었|았)(?:어|는데|습니다|고|지만|네|다)|(?:^|[^\p{L}])(?:me mudé|nos mudamos|firmé|firmamos|llegué|ya)(?!\p{L})/iu;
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
    put(iso(Number(y) || year + more, m, d), match);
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

const SPLIT = /[.!?;,\n]|\b(?:and|but|then|while|y|pero|luego)\b|(?<=[가-힣](?:고|며|는데|은데|지만|어서|아서|해서))\s/giu;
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
  "(?<move>\\bmov(?:e|ed|ing|es)\\b|이사|입주|전입|\\bm[eu]?\\s?mud(?:o|é|a|ar|amos)(?!\\p{L})|\\bmud(?:o|é|a|ar|arme|amos|anza)(?!\\p{L}))",
  "(?<other>\\breport(?:ed|ing|s)? (?:my |the |this )?mov\\w*|\\breport\\w*|신고|\\bdeclar\\p{L}*|\\bexpir\\w*|\\bvalid\\b|\\bborn\\b|\\bbirthday\\b|\\bvisit\\w*|\\btrip\\b|\\bstart(?:s|ed)?\\b|\\bbegins?\\b|\\bends?\\b|\\bremind\\b|\\bcall\\b|\\bdeliver\\w*|\\bthrow\\w*|\\bdispos\\w*|\\brecycl\\w*|버리|버려|버릴|내놓|배출|\\btir(?:o|ar)\\b|만료|생일|시작|끝나|\\bvence\\b|\\bempieza\\b)",
].join("|"), "giu");
const rolesIn = (text) => [...text.matchAll(ROLE)].map((match) => ({ at: match.index, role: Object.entries(match.groups).find(([, hit]) => hit)[0] }));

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
    const near = /[가-힣]/.test(plain.slice(a, b)) ? (after[1] && after[1].at - after[0].at <= 4 ? after[1] : after[0]) || before.at(-1) : before.at(-1) || after[0];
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
  overseas: /\bF-?4\b|domestic residence (?:card|report)|(?:overseas|ethnic) koreans?|foreign[- ]national(?:ity)? koreans?|korean (?:with|of|who has) (?:a |an )?(?:foreign|other|another|us|american) (?:nationality|passport|citizenship)|거소|재외동포|외국국적|외국 국적 동포|corean[oa] (?:con|de) (?:nacionalidad|pasaporte) (?:extranjer[oa]|estadounidense)/giu,
  foreigner: /\bforeign(?:ers?| residents?| nationals?)?\b(?! (?:citizen|currency|language))|\bexpats?\b|\bresidence card|alien registration|\bARC\b|\b(?:[A-EGH]-?\d{1,2}|F-?[1-356])(?= ?(?:visa|card|비자))|외국인|\bextranjer[oa]s?\b|tarjeta de residencia/giu,
  citizen: /\bkorean (?:citizens?|nationals?)\b(?! of)|\bcitizens? of (?:south )?korea\b|\b(?:i['’]?m|i am|we are|we['’]re) (?:not )?(?:a |both )?(?:south )?korean\b(?![- ](?:american|canadian|australian|chinese|russian|with (?:an? )?\w+ (?:nationality|passport|citizenship)|by|descent|adoptee|language|speaker))|내국인|한국인|대한민국 국민|한국 ?국적|한국 사람|\bciudadan[oa]s? (?:sur)?corean[oa]s?|\bsoy (?:sur)?corean[oa]\b(?! (?:con|de|estadounidense))/giu,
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
const PERSON = /(?<!\bwith )\b(?:my|his|her|their|our|the|a) (?:[a-z]+ ){0,2}?(?:wife|husband|spouse|partner|girlfriend|boyfriend|friend|landlord|landlady|roommate|flatmate|boss|mother|father|mom|dad|parents|son|daughter|brother|sister|cousin|colleague|neighbou?r|child|kids?|children|owner|agent)\b|\b(?:he|she|they)\b|(?:아내|남편|친구|집주인|임대인|부모님|어머니|아버지|와이프|배우자|룸메이트|아이|동생|언니|오빠|누나|형)(?:는|은|가|이|도)(?=\s)|(?<!con )\bmi (?:esposa|esposo|marido|mujer|pareja|amig[oa]|caser[oa]|madre|padre|hij[oa]|herman[oa])\b/giu;
// Whom somebody lives with or is married to says nothing of themselves: "with my foreign wife", "외국인 아내와", "mi esposa extranjera".
const KIN = "(?:wife|husband|spouse|partner|girlfriend|boyfriend|fianc[eé]e?|friend|landlord|landlady|roommate|flatmate|housemate|boss|mother|father|mom|dad|parents|son|daughter|brother|sister|cousin|colleague|neighbou?r|child|kids?|children|family|owner|agent)s?";
const KIN_ES = "(?:esposa|esposo|marido|mujer|pareja|novi[oa]|amig[oa]|caser[oa]|madre|padre|hij[oa]|herman[oa])s?";
const KIN_KO = "(?:아내|부인|와이프|남편|배우자|여자친구|남자친구|친구|룸메이트|집주인|임대인|부모님?|어머니|아버지|가족|아이|동생|언니|오빠|누나|형)";
const NEAR_ONES = new RegExp([
  `(?<=\\b(?:my|our|his|her|their|a|an|the) )(?:(?!(?:and|or|but|my|is|the|with|card|visa|i)\\b)[\\w-]+ ){1,4}?(?=${KIN}\\b)`, `(?<=\\b${KIN}\\b,? )(?:who|whose|that)\\b[^.;?!]*?(?=,|$|[.;?!]| and I\\b)`, `(?<=\\bwith (?:my|our|a|the) ${KIN}['’]?s? )[^.;,?!]*?(?=$|[.;,?!]| and\\b)`,
  "\\b(?:married|engaged) to [^.;,?!]*?(?=$|[.;,?!]| and\\b| but\\b)", "\\bcasad[oa] con [^.;,?!]*?(?=$|[.;,?!]| y\\b| pero\\b)",
  `(?<=\\b(?:mi|mis|un|una) ${KIN_ES} )(?:es )?(?:extranjer|corean|surcorean|F-?4)\\p{L}*`,
  `(?:등록 ?)?(?:외국인|한국인|한국 ?사람|내국인|재외동포|동포|F-?4)(?:인|의|이신|비자|인 제|인 우리)? ?(?=${KIN_KO})`, "(?:외국인|한국인|한국 ?사람|재외동포)(?:이랑|랑|과|와|하고) ?(?:결혼|같이|함께)",
].join("|"), "giu");
const SELF = /\bI\b|\bi['’]?m\b|\bwe\b|\bme\b(?! mud)|(?:^|\s)(?:저|나|제가|내가|저희|우리)(?:는|도|가)?(?=\s)|\byo\b|\bsoy\b/giu;

/** Which kinds a text says of the visitor, and which it denies. */
function claims(text, kinds) {
  const yes = new Set(), no = new Set();
  let other = false;
  text = text.replace(NEAR_ONES, (hit) => "\u0002".repeat(hit.length));
  for (const [a, b] of clausesOf(text)) {
    let clause = text.slice(a, b);
    const people = [...[...clause.matchAll(PERSON)].map((match) => [match.index, true]), ...[...clause.matchAll(SELF)].map((match) => [match.index, false])].sort((x, y) => x[0] - y[0]);
    const before = other;
    for (const [kind, pattern] of Object.entries(kinds)) {
      for (const match of [...clause.matchAll(pattern)]) {
        // The match may hold the "I" itself.
        const about = people.filter(([at]) => at <= match.index).at(-1);
        const lead = clause.slice(0, match.index), end = match.index + match[0].length;
        if ((about ? about[1] : before) || IF.test(lead) || /^(?:이|인)?(?:라면|면(?=\s|$))/.test(clause.slice(end)) || PAST.test(lead) || /^이?었|^였/.test(clause.slice(end))) continue;
        (NOT_BEFORE.test(lead) || NOT_OR.test(lead) || BOTH_AFTER.test(clause.slice(end)) || /\bnot\b|n['’]t\b|\bdont\b/i.test(match[0]) || NOT_AFTER.test(clause.slice(end)) ? no : yes).add(kind);
      }
      // "Domestic residence card" is not also a "residence card".
      clause = clause.replace(pattern, (hit) => "\u0001".repeat(hit.length));
    }
    if (people.length) other = people.at(-1)[1];
  }
  return { yes, no };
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
  if (yes.has("overseas") && !yes.has("citizen")) return "overseas";
  return yes.size > 1 ? null : [...yes][0];
});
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
    if (KEEP.test(text)) return true;
    if (PLAN.test(text) || CLEARS.test(text) || /\badd\b|추가|넣어/i.test(text)) return false;
  }
  return false;
}

/** Everything the checks need, read from the visitor's words. null when there is no chat turn. */
export function said(today) {
  const every = visitor.messages, texts = every?.slice(-4);
  if (!texts?.length) return null;
  const keepList = keepsList(every);
  const last = texts.at(-1);
  // A short reply such as "I rent" answers a question, so the request is in the message before it.
  // After a no, an older wish is over: only the words since then ask for anything.
  if (visitor.vetoed > every.length) visitor.vetoed = 0;
  const recent = texts.length > 1 && every.length - 1 > visitor.vetoed && last.split(/\s+/).length <= 12 ? `${texts.at(-2)}\n${last}` : last;
  const newest = (read) => { for (const text of texts.toReversed()) { const value = read(text); if (value) return value; } return null; };
  // Each message is read for its own days. The newest one that names a moving day or a signing day counts.
  const days = texts.map((text) => daysOf(text, today)).toReversed();
  const moves = days.map((one) => (one.move.length ? one.move : one.signs ? [] : one.open)).find((one) => one.length) || [];
  const signed = days.map((one) => one.sign).find((one) => one.length) || [];
  const city = every.reduce((city, text, i) => cityIn(text) || (namesHome(text) || (i && /^\s*(?:yes|yeah|yep|yup|sí|si|네|넵|예|맞아요|맞습니다)(?!\p{L})/iu.test(text)) ? "" : city), "");
  return {
    language: languageOf(last), last, recent, all: texts.join("\n"),
    /** The moving day or days, the day of signing when there is just one, and every day named. */
    dates: moves, signed: signed.length === 1 ? signed[0] : "", named: [...new Set(texts.flatMap((text) => datesIn(text, today)))],
    weekdays: newest((text) => { const found = weekdaysIn(text, today); return found.length ? found : null; }) || [],
    // The city the chat is about when it is not Anyang, or "".
    city,
    keepList,
    /** The days the current request names, weekday names included. Only one of these may stand beside a note. */
    noteDays: [...datesIn(recent, today), ...weekdaysIn(recent, today)],
    /** The moving day lies behind them, in their own words. */
    past: moves.length === 1 && Date.parse(moves[0]) < today,
    status: statusOf(every), home: homeOf(every),
    wantsPlan: !keepList && PLAN.test(recent),
    wantsAdd: !keepList && /\b(?:add|put|remind|note|write down)\b|추가|넣어|적어|메모|기억해|\b(?:añade|agrega|apunta|pon)(?!\p{L})/iu.test(recent),
  };
}

/** "5 desk fans" for "desk fan" when the visitor wrote "five broken small desk fans", and "broken wine glass" for "wine glass". The model tends to drop such words. */
export function withCount(item, texts = visitor.messages) {
  if (!texts?.length) return item;
  const thing = item.toLowerCase().match(/[\p{L}]+/gu)?.at(-1)?.replace(/(?:es|s)$/, "");
  if (!thing || thing.length < 2) return item;
  const text = texts.at(-1).toLowerCase(), between = "(?: (?!(?:and|or|a|an|the|my) )[a-z-]+){0,4}?";
  const kind = new RegExp(`\\b(broken|shattered|smashed|kerosene|oil|metal|steel|pesticide|gas|colou?red)${between} ${thing}`).exec(text)?.[1] || (/깨진|깨졌/.test(text) && /병|컵|유리/.test(item) ? "깨진" : "");
  // "Broken" matters for glass only. A broken fan is still a fan.
  if (kind && !item.toLowerCase().includes(kind) && (!/broken|shattered|smashed/.test(kind) || /glass|bottle|jar|cup|mug/.test(item.toLowerCase()))) item = `${kind} ${item}`;
  if (/\d/.test(item)) return item;
  const number = "(\\d{1,3}(?![ -]?(?:inch|cm|kg|year))|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)";
  const found = new RegExp(`\\b${number}${between} ${thing}`).exec(text) || new RegExp(`${thing}[가-힣]{0,2} ?(\\d{1,3}|다섯|여섯|일곱|여덟|아홉|열|한|두|세|네) ?(?:대|개)`).exec(text);
  return found ? `${found[1]} ${item}` : item;
}

/** Whether every word and number of `text` is the visitor's own. */
export function isTheirs(text, words) {
  const pieces = String(text).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [];
  const theirs = words.toLowerCase(), own = new Set(theirs.match(/[\p{L}\p{N}]+/gu) || []);
  const digits = String(text).match(/\d+/g) || [], said = new Set(theirs.match(/\d+/g) || []);
  return pieces.length > 0 && digits.every((one) => said.has(one)) && pieces.every((piece) => own.has(piece) || (/[가-힣]/.test(piece) && [...own].some((word) => word.startsWith(piece) || (piece.length > 2 && word.startsWith(piece.slice(0, -1))))) || (!/[가-힣\d]/.test(piece) && theirs.includes(piece) && piece.length > 3));
}
