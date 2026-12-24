// What the visitor said, read by code. The model picks tools and fills in their arguments. These checks make sure that
// dates, status and changes to the checklist come from the visitor's own words and not from a guess.

const DAY = 86_400_000;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const ENGLISH = new Set("a an the i my me we you your it is are am do does did how what where when which who can could to of in on for and with please have has put this that thanks hello hi moving throw away get go".split(" "));

export const visitor = {
  /** The visitor's messages in this chat, oldest first. null outside a chat turn: the page's own buttons need no check. */
  messages: null,
  /** Set by the page: shows a question and resolves to true only for the yes button. */
  confirm: null,
};

/** "ko", "en" or "other". Only the first two can be checked and answered from fixed wording. */
export function languageOf(text) {
  const count = (script) => (text.match(new RegExp(`\\p{Script=${script}}`, "gu")) || []).length;
  const [hangul, latin] = [count("Hangul"), count("Latin")];
  if (hangul > latin) return "ko";
  if ((text.match(/\p{L}/gu) || []).length > (hangul + latin) * 1.2 || /[à-öø-ÿ\u0100-\u024f\u1e00-\u1eff]/i.test(text)) return "other";
  const words = text.toLowerCase().match(/[a-z']+/g) || [];
  return words.length < 4 || words.filter((word) => ENGLISH.has(word)).length >= words.length / 8 ? "en" : "other";
}

const iso = (y, m, d) => {
  const time = Date.UTC(y, m - 1, d);
  return new Date(time).getUTCMonth() === m - 1 && d > 0 ? new Date(time).toISOString().slice(0, 10) : null;
};

/** The calendar dates a text names. A date without a year is the next one, or one up to 60 days ago. */
export function datesIn(text, today) {
  const year = new Date(today).getUTCFullYear();
  const found = [];
  const add = (y, m, d) => {
    const past = !y && Date.parse(iso(year, m, d)) < today - 60 * DAY;
    found.push(iso(Number(y) || year + (past ? 1 : 0), m, d));
  };
  const all = (pattern, use) => { text = text.replace(new RegExp(pattern, "gi"), (...match) => { use(match); return " "; }); };
  all("(20\\d\\d)[-./](\\d{1,2})[-./](\\d{1,2})", (m) => add(m[1], +m[2], +m[3]));
  all("(?:(20\\d\\d)년 ?)?(\\d{1,2})월 ?(\\d{1,2})일", (m) => add(m[1], +m[2], +m[3]));
  all(`\\b${MONTH} (\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? (20\\d\\d))?`, (m) => add(m[3], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, +m[2]));
  all(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MONTH}\\b(?:,? (20\\d\\d))?`, (m) => add(m[3], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, +m[1]));
  const day = (more) => found.push(new Date(today + more * DAY).toISOString().slice(0, 10));
  all("\\bday after tomorrow\\b|모레", () => day(2));
  all("\\btomorrow\\b|내일", () => day(1));
  if (!found.length) all("\\btoday\\b|오늘", () => day(0));
  return [...new Set(found.filter(Boolean))];
}

const FOREIGN = /\bforeign|\bexpat|\bvisa\b|residence card|alien registration|not (?:a )?korean|외국인|체류/i;
const CITIZEN = /\bcitizen\b|\bi(?:'|’| a)m korean\b|korean national|내국인|한국인|대한민국 국민|한국 국적|한국 사람/i;
const OWNS = /\b(?:i|we) (?:now )?own\b|\bown(?:ed)? (?:it|the|my|our)\b|homeowner|\b(?:bought|buying|purchased) (?:(?:it|this|a|the|my|our|new|own) ?)*(?:home|house|flat|apartment|place|condo)\b|not rent|n[o'’]t rent|자가|매매|집을 샀|월세 아|전세 아|세 아니/i;
const RENTS = /\brent|\blease\b|\btenant\b|jeonse|wolse|월세|전세|임대|임차|세 들|세들/i;

/** Everything the checks need, read from the visitor's words. null when there is no chat turn. */
export function said(today) {
  const texts = visitor.messages;
  if (!texts?.length) return null;
  const last = texts.at(-1);
  // A short reply such as "I rent" answers a question, so the request is in the message before it.
  const recent = texts.length > 1 && last.split(/\s+/).length <= 12 ? `${texts.at(-2)}\n${last}` : last;
  const newest = (read) => { for (const text of texts.toReversed()) { const value = read(text); if (value) return value; } return null; };
  return {
    language: languageOf(last), last, recent, all: texts.join("\n"),
    dates: newest((text) => { const dates = datesIn(text, today); return dates.length ? dates : null; }) || [],
    status: newest((text) => (FOREIGN.test(text) ? "foreigner" : CITIZEN.test(text) ? "citizen" : null)),
    home: newest((text) => (OWNS.test(text) ? "owns" : RENTS.test(text) ? "rents" : null)),
    wantsPlan: /\bplan\b|check ?list|\blist\b|remind|organi[sz]e|set (?:it )?up|prepare|\btrack\b|계획|체크리스트|목록|리스트|정리해|만들어|짜 ?줘/i.test(recent),
    wantsAdd: /\badd\b|\bput\b|remind|\bnote\b|write down|\blist\b|추가|넣어|적어|메모|기억/i.test(recent),
  };
}

/** "5 desk fans" for "desk fan" when the visitor wrote "five broken small desk fans". The model tends to drop the number. */
export function withCount(item, texts = visitor.messages) {
  if (!texts?.length || /\d/.test(item)) return item;
  const thing = item.toLowerCase().match(/[\p{L}]+/gu)?.at(-1)?.replace(/(?:es|s)$/, "");
  if (!thing || thing.length < 2) return item;
  const number = "(\\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)";
  const text = texts.at(-1).toLowerCase();
  const found = new RegExp(`\\b${number}(?: (?!(?:and|or|a|an|the|my) )[a-z-]+){0,4}? ${thing}`).exec(text) || new RegExp(`${thing}[가-힣]{0,2} ?(\\d{1,3}|다섯|여섯|일곱|여덟|아홉|열|한|두|세|네) ?(?:대|개)`).exec(text);
  return found ? `${found[1]} ${item}` : item;
}

/** Whether most of the words of `text` are the visitor's own. */
export function isTheirs(text, words) {
  const pieces = String(text).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [];
  const theirs = words.toLowerCase();
  return pieces.length > 0 && pieces.filter((piece) => theirs.includes(piece)).length >= pieces.length * 0.6;
}
