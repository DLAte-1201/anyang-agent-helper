// The site's rules. The page's own controls and the assistant's actions both call this one object,
// so they always give the same answer.
import { FEES, HOLIDAYS, HOME_PLACES, ITEMS, LINES, MOVE, OTHER_CITIES, PHONES, SOURCES, STATIONS, TRANSFER, WAYS } from "./data.js";
import { ITEMS_ES } from "./spanish.js";

const KEY = "anyang-helper-checklist-v2";
const DAY = 86_400_000;
const LONGEST = 40;

const refuse = (reason, field) => ({ ok: false, reason, field });
const tidy = (text) => String(text ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, 한: 1, 하나: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 네: 4, 넷: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };
/** How many things "5 desk fans", "five fans" or "선풍기 5대" names, or null. "iPhone 5" names no count. */
export function countIn(text) {
  const query = tidy(text);
  const found = /^(\d{1,3}(?! ?(?:inch|인치|cm|kg|l |liter|litre|year|y o|won|원))|[a-z]+|[가-힣]{1,2}) /.exec(query)?.[1] ?? /(\d{1,3}|[가-힣]{1,2}) ?(?:대|개)(?: |$)/.exec(query)?.[1];
  return Number(found) || NUMBERS[found] || null;
}
// Words that say nothing about what kind of thing it is.
const FILLER = new Set("a an the my our some old new used broken dead empty small big large leftover household home apartment 헌 낡은 고장난 빈 큰 작은 오래된 el la los las un una unos unas mi mis de viejo vieja viejos viejas usado usada roto rota rotos rotas vacio vacia grande pequeno pequena".split(" "));
const CAN_VERB = /\bcan (?=(?:i|you|we|they|it|he|she|someone|somebody|the|my|this|that|be)\b)/g;
const BROKEN = /\b(?:broken|shattered|smashed|cracked|rot[oa]s?)\b|깨진|깨졌|조각/;
const SPANISH_NUMBERS = { uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
Object.assign(NUMBERS, SPANISH_NUMBERS);
/** Without accents, so that "colchon" and "colchón" are one word. Hangul stays whole. */
export const fold = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
const namesOf = (item) => [...item.words, ...(ITEMS_ES[item.id]?.words || [])];
const tokensOf = (item) => namesOf(item).flatMap((word) => word.split(" "));
const isHangul = (word) => /\p{Script=Hangul}/u.test(word);

function parseDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || "");
  if (!match) return null;
  const time = Date.parse(`${text}T00:00:00Z`);
  return Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== text ? null : time;
}

const closed = (time) => [0, 6].includes(new Date(time).getUTCDay()) || HOLIDAYS.has(new Date(time).toISOString().slice(0, 10));

/** The last day of a term counted from the day after `start`. One that falls on a Saturday, Sunday or public holiday moves to the next working day (Civil Act, Article 161). */
function lastDay(start, days) {
  const counted = start + days * DAY;
  let time = counted;
  while (closed(time)) time += DAY;
  return { ...dateFacts(time), time, moved: time === counted ? "" : dateFacts(counted).label, movedDate: time === counted ? "" : dateFacts(counted).date };
}

// "Nanyang" holds "anyang" and is another place, so a Latin name must stand alone.
const HOME_NAMES = new RegExp(["anyang", "안양", "安養", "安阳", "アニャン", ...HOME_PLACES.split("|"), ...Object.values(STATIONS).filter((one) => !one.city).flatMap((one) => [one.en, `${one.ko}역`])].map((name) => (/[a-z]/i.test(name) ? `\\b${name}\\b` : name)).join("|"), "i");
/** "I live in Seoul": where the visitor's home is now. "I used to live" is not. */
const LIVES = /(?<!used to )(?<!to )\b(?:live|living|reside|staying|based) in ([^.?!,;]{1,40})|\b(?:vivo|vivimos|resido) en ([^.?!,;]{1,40})|((?:[가-힣]+(?:시|구|군)? ?){1,3})에(?:서)? (?:살아|살고|삽니다|사는데|거주)/giu;
const COMES = /\bmov\w*\b[^.?!]{0,40}\b(?:in)?to\b[^.?!]{0,20}\banyang\b|\bnow\b[^.?!]{0,30}\banyang\b|안양(?:시)?(?:으로|로|에)[^.?!]{0,12}(?:이사|전입|옮)|\bmud\p{L}*[^.?!]{0,20}\ba anyang\b/iu;
const WORLD = /\bin (london|paris|berlin|madrid|barcelona|tokyo|osaka|kyoto|beijing|shanghai|hong kong|taipei|singapore|bangkok|hanoi|saigon|manila|jakarta|delhi|mumbai|sydney|melbourne|new york|los angeles|chicago|toronto|vancouver|mexico city|lima|bogota|moscow|rome|vienna|dubai|japan|china|vietnam|thailand|america|the us|the usa|the uk|canada|australia)\b/i;
const NO_LIVING = /^(?:an?|the|my|our|this|that|his|her|their|one|two|house|apartment|flat|villa|officetel|korea|south|studio|dorm|building|here|there|peace|rented|new|old|same|small|big|un|una|el|la|mi)\b/i;
const PLACE_ONLY = (text) => text.trim().replace(/\s+(?:and|but|near|next|close|with|since|for|now|where|y|cerca|con)\b.*$/i, "").trim();
const CITY_NAMES = Object.entries(OTHER_CITIES).map(([name, others]) => [name, new RegExp(`\\b${name}\\b|${others}`, "i")]);
const LEFT = (name) => new RegExp(`\\b(?:from|left|leaving|desde)\\s+(?:\\w+\\s+)?(?:${name})|(?:${name})(?:시|특별시|광역시)?에서[^.?!]*(?:이사 ?(?:왔|와|온|했|해)|왔|전입|옮)`, "i");

// A place this site does not know at all: "in Atlantis", "역삼동에 살아요". Words that only look like one are left out.
const NO_PLACE = /^(?:korea|south korea|korean|english|spanish|hangul|gyeonggi|the|my|a|an|i|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday|seollal|chuseok|line|building|apartment|block|unit|room|tower|corea|enero|gov|government|google|naver|kakao|christmas|styrofoam|plastic)$/i;
const NO_KOREAN_PLACE = /^(?:다시|역시|혹시|즉시|잠시|임시|몇시|도시|우리시|접시|택시|가구|도구|입구|출구|친구|기구|누구|항구|배구|지구|창구|이동|운동|행동|자동|활동|수동|작동|공동|동|시|구|군)$/;
function unknownPlace(text) {
  for (const [, name] of text.matchAll(/\b(?:in|to|en|a) (?:the city of )?(\p{Lu}\p{Ll}+(?:-\p{Ll}+)?)(?=$|[\s,.;:?!])/gu)) if (!NO_PLACE.test(name)) return name;
  for (const [, name] of text.matchAll(/(?:^|[\s,.])([가-힣]{1,4}(?:시|군|구|동))(?:에서|에|로|으로) ?(?:살|거주|이사|사는|있는 집|버)/g)) if (!NO_KOREAN_PLACE.test(name)) return name;
  return "";
}

const ANOTHER = "another city";
/** The other city a text asks about, or "". A place the visitor only came from does not count, nor does one named beside Anyang. */
export function cityIn(text) {
  if (/\b(?:live|living|home|house|flat|apartment|vivo)\b[^.?!]* (?:near|next to|close to|cerca de) anyang\b(?! station)|안양(?:시)? ?(?:근처|옆)에? ?(?:살|사는|거주)/i.test(String(text)) && !CITY_NAMES.some(([, pattern]) => pattern.test(text))) return ANOTHER;
  // Where they live now counts before any other place they name, unless they are moving to Anyang.
  if (!COMES.test(String(text))) for (const match of String(text ?? "").matchAll(LIVES)) {
    const place = PLACE_ONLY(match[1] || match[2] || match[3] || "");
    if (!place || HOME_NAMES.test(place) || NO_LIVING.test(place)) continue;
    const known = CITY_NAMES.find(([, pattern]) => pattern.test(place))?.[0];
    if (known) return known;
    if (!match[3] && /^\p{Ll}[\p{L} -]+$/u.test(place) && place.split(" ").length < 3) return place.replace(/(?<=^| |-)\p{Ll}/gu, (letter) => letter.toUpperCase());
  }
  const words = String(text ?? "").replace(/\b(?:near|next to|close to|cerca de) anyang\b(?! station)/gi, " ").replace(/\b(?:not|outside|leaving|left|from|out of)(?: (?!in\b)\w+)? anyang\b|\bnot (?:in|live in|living in) anyang\b|안양(?:시)?(?:이|가|은|는)? ?(?:아니|아닌|아닙|말고|에서 (?:이사|나가|떠나))/gi, " ");
  if (/gwanak-?gu|관악구/i.test(words)) return "Seoul";
  if (HOME_NAMES.test(words)) return "";
  const known = CITY_NAMES.find(([name, pattern]) => pattern.test(words) && !LEFT(pattern.source).test(words))?.[0];
  // "I'm moving out of Anyang": the rules of the next city count, and it was not named.
  if (!known && /\b(?:out of|outside|leaving|not (?:live )?in) anyang\b|안양(?:시)?(?:에서|을|를) ?(?:이사 ?(?:가|나)|나가|떠나)/i.test(String(text))) return ANOTHER;
  const abroad = !known && WORLD.exec(words)?.[1];
  if (abroad) return abroad.replace(/(?<=^| )[a-z]/g, (letter) => letter.toUpperCase());
  return known || (CITY_NAMES.some(([, pattern]) => pattern.test(words)) ? "" : unknownPlace(words));
}
/** Another city named beside Anyang, unless the visitor only came from it. */
export const otherNamed = (text) => (HOME_NAMES.test(text) && CITY_NAMES.find(([, pattern]) => pattern.test(text) && !LEFT(pattern.source).test(text))?.[0]) || "";
export const namesHome = (text) => HOME_NAMES.test(text) && !cityIn(text);

/** What the site says instead of Anyang's rules when the visitor asks about another city, or names a place this site does not know. */
export const elsewhere = (city) => {
  const known = city === ANOTHER || Object.hasOwn(OTHER_CITIES, city);
  return { ...refuse(known
    ? `This site knows Anyang's rules only, and you named ${city}. Each city sets its own rules for waste and has its own offices. Ask that city's office, or call ${PHONES.government.number}, the government's help line for every city. If your home is in Anyang, tell me so.`
    : `Is ${city} in Anyang? I do not know that place, and this site knows Anyang's rules only. If it is in Anyang, say "yes, in Anyang". If not, ask that city's office, or call ${PHONES.government.number}, the government's help line for every city.`, "city"), city, known };
};

function dateFacts(time) {
  const label = new Date(time).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", year: "numeric", month: "short", day: "numeric" });
  return { date: new Date(time).toISOString().slice(0, 10), label };
}

const taskOf = (id, one, due) => ({ id, text: one.task, note: one.bring, when: one.when || "", due, moved: "", movedDate: "", done: false, source: { ...SOURCES[one.source] }, more: (one.also || []).map((name) => ({ ...SOURCES[name] })) });

// Words that leave the kind of thing as it is, so the city's price still fits. Any other word may name a kind of its own.
const PLAIN_WORDS = new Set("and or with in on for to it is i have from of at way out put person people persona personas seat seats seater plaza plazas single double twin individual doble leather fabric wooden wood metal plastic glass cuero tela madera white black brown red blue green grey gray beige kitchen dining office study living room bathroom kids child children s wide high long tall cm m meters metres won wones fee price cost label tier tiers drawers shelves clothes clear heavy very nice cheap please throw away dispose anyang korean ikea dead comedor cocina oficina infantil nino bebe con para".split(" "));
const PLAIN_KOREAN = /버리.*|버려.*|수수료.*|가격.*|배출.*|처리.*|안양시?|낡은|오래된|고장난|헌|새|큰|작은|대형|소형|가죽|천|원목|나무|목재|철제|플라스틱|사무용|아이|어린이|유아용|사무실|학생용|주방|거실|흰색|검은색|갈색|\d+|[한두세네]|다섯|여섯|인용|인|단|개|대|쪽|짜리|센티|미터|cm|m|원|싱글|더블|세트|을|를|이|가|은|는|도|의|좀|하나/g;

/**
 * The city's price for the thing a query names. null: nothing on the list was named. { unclear }: the list names something
 * like it, but no line that surely fits, so no price is said. The longest name wins: "silla de ruedas" is no "silla".
 */
function feeFor(query, item) {
  const plain = query.split(" ").map((word) => word.replace(/(?<=..[^s])s$/, "")).join(" "), solid = query.replace(/ /g, "");
  let best = null, name = "";
  for (const one of FEES) for (const word of one.words) {
    const hit = isHangul(word) ? solid.includes(word) : ` ${query} `.includes(` ${word} `) || ` ${plain} `.includes(` ${word} `);
    if (hit && word.length > name.length) [best, name] = [one, word];
  }
  if (!best || !best.words.some((word) => namesOf(item).includes(word))) return null;
  const { words, page, most, least, ...fee } = best;
  const unclear = { unclear: true, asked: query, page: { ...SOURCES[page] } };
  const own = new Set(tidy(fold([...words, fee.en, fee.es, ...fee.rows.flatMap((row) => [row[0], row[2]])].join(" "))).split(" "));
  const rest = isHangul(name) ? [fee.ko, ...fee.rows.map((row) => row[1])].flatMap((text) => text.match(/[가-힣]{2,}/g) || []).reduce((left, word) => left.replace(word, ""), solid.replace(name, "")).replace(PLAIN_KOREAN, "").replace(/[a-z]+/g, "")
    : (` ${query} `.includes(` ${name} `) ? ` ${query} `.replace(` ${name} `, " ").split(" ").map((word) => word.replace(/(?<=..[^s])s$/, "")) : ` ${plain} `.replace(` ${name} `, " ").split(" ")).filter((word) => word && !own.has(word) && !FILLER.has(word) && !PLAIN_WORDS.has(word) && !Number(word) && !NUMBERS[word] && !/^\d+(?:cm|m|st|th)?$/.test(word)).join(" ");
  if (rest) return unclear;
  const seats = /(\d+|one|two|three|four|five|six|seven|eight|dos|tres|cuatro|cinco|seis) ?(?:인용|인|seat|seater|person|people|plaza|persona)/.exec(query)?.[1];
  if (most && seats && (Number(seats) || NUMBERS[seats]) > most) return unclear;
  const size = /(\d+(?: \d+)?) ?(cm|센티|m)(?![a-z])/.exec(query);
  if (least && size && Number(size[1].replace(" ", ".")) * (size[2] === "m" ? 100 : 1) < least) return unclear;
  return { ...fee, page: { ...SOURCES[page] } };
}

export class Desk {
  constructor({ storage = null, now = () => Date.now() } = {}) {
    this.storage = storage;
    this.now = now;
    this.listeners = [];
    this.version = 0;
    this.tasks = [];
    this.move = null;
    try {
      const saved = JSON.parse(storage?.getItem(KEY) || "null");
      if (Array.isArray(saved?.tasks)) {
        this.tasks = saved.tasks;
        this.move = saved.move || null;
        this.version = Number(saved.version) || 0;
        // A list saved by an earlier version of the page gets the present wording and dates.
        const planned = MOVE[this.move?.status] ? this.moveTasks(this.move.status, this.move.renting, Date.parse(this.move.date.date), this.move.signed || "") : [];
        this.tasks = this.tasks.map((task) => ({ ...task, ...planned.find((one) => one.id === task.id), done: !!task.done }));
        // The task that the earlier version did not know joins its list once.
        if (!saved.facts && this.tasks.some((task) => task.id === "plan-lease")) this.tasks.splice(1, 0, ...planned.filter((one) => one.id === "plan-lease-report"));
      }
    } catch {
      // A damaged save starts an empty list.
    }
  }

  onChange(listener) {
    this.listeners.push(listener);
  }

  /** Midnight UTC of today's date in Korea. */
  today() {
    return Math.floor((this.now() + 9 * 3_600_000) / DAY) * DAY;
  }

  about() {
    return {
      helpsWith: ["how to throw something away in Anyang", "subway rides between eight stations in and next to Anyang on Lines 1 and 4", "move-in reports, lease reports, lease stamps and a checklist with deadlines"],
      cannot: ["book pickups", "pay fees", "file reports", "tell train times, fares or bus routes", "tell bin collection hours"],
      phones: Object.values(PHONES).map((phone) => ({ ...phone })),
      links: Object.values(SOURCES).map((source) => ({ ...source })),
      note: "This is not an official city site.",
    };
  }

  // ---- Waste

  item(id, count = null, query = "") {
    const item = ITEMS.find((one) => one.id === id);
    if (!item) return null;
    const { words, fromFive, way, source, also = [], ...facts } = { ...item, ...(count >= 5 ? item.fromFive : null) };
    const fee = way === "bulky" && query ? feeFor(query, item) : null;
    return { ...facts, ...(count >= 5 && fromFive ? { five: true } : null), ...(fee ? { fee } : null), steps: [...facts.steps], way: { ...WAYS[way] }, wayId: way, source: { ...SOURCES[source] }, more: also.map((id) => ({ ...SOURCES[id] })) };
  }

  /** Finds what the visitor named. The best match comes first. */
  findDisposal(text) {
    // "What can I recycle?" names no can.
    const query = fold(tidy(text)).replace(CAN_VERB, "");
    if (!query) return refuse("Name one thing to throw away, such as a sofa.", "item");
    if (cityIn(text)) return elsewhere(cityIn(text));
    const parts = this.partsOf(text);
    if (parts) return parts;
    const count = countIn(text);
    const words = query.split(" ");
    // "boxes" and "bottles" also count as "box" and "bottle".
    const forms = [query, words.map((word) => word.replace(/(?<=..)s$/, "")).join(" "), words.map((word) => word.replace(/(?<=..)es$/, "")).join(" ")];
    const singular = (word) => [word, word.replace(/(?<=..)s$/, ""), word.replace(/(?<=..)es$/, "")];
    const core = words.filter((word) => !FILLER.has(word) && !Number(word) && !NUMBERS[word] && !/^\d+(?:대|개)$/.test(word));
    const scored = [];
    for (const item of ITEMS) {
      let best = 0;
      for (const word of [...namesOf(item), tidy(item.en), item.ko]) {
        const hit = isHangul(word)
          ? query.replace(/ /g, "").includes(word)
          : forms.some((form) => ` ${form} `.includes(` ${word} `));
        // The last word names the thing: a "desk fan" is a fan.
        const last = !isHangul(word) && forms.some((form) => ` ${form}`.endsWith(` ${word}`)) ? 20 : 0;
        if (hit) best = Math.max(best, word.length * (isHangul(word) ? 3 : 1) + last);
      }
      // "soju bottles" fits glass with both words and plastic with one.
      if (best) best += 30 * core.filter((word) => singular(word).some((one) => tokensOf(item).includes(one))).length;
      if (best) scored.push([best, item.id]);
    }
    // A broken bottle or cup is broken glass, whatever else it is called.
    const bottle = BROKEN.test(query) && scored.find(([, id]) => id === "glass-bottle");
    if (bottle) scored.push([Math.max(bottle[0], ...scored.filter(([, id]) => id === "broken-glass").map(([best]) => best)) + 1, "broken-glass"]);
    scored.sort((a, b) => b[0] - a[0]);
    for (let i = scored.length - 1; i > 0; i--) if (scored.findIndex(([, id]) => id === scored[i][1]) < i) scored.splice(i, 1);
    if (!scored.length) {
      return {
        asked: String(text).trim(),
        ...refuse(`This site has no entry for that. The lookup knows English, Korean and Spanish names of things. The ${PHONES.city.name} can tell you more: ${PHONES.city.number}.`, "item"),
        known: ITEMS.map((item) => item.en),
      };
    }
    const known = tokensOf(ITEMS.find((item) => item.id === scored[0][1]));
    const exact = core.length > 0 && core.every((word) => singular(word).some((one) => known.includes(one)));
    // exact: the words name one known thing, so there is nothing left to choose.
    return { ok: true, asked: String(text).trim(), exact, matches: scored.slice(0, 3).map(([, id]) => this.item(id, count, query)) };
  }

  /** "건전지와 우유팩": two things in one lookup are two answers. null when the text names one. */
  partsOf(text) {
    const parts = String(text).split(/\s*,\s*|\s+(?:and|y|e|or|o|그리고)\s+|(?<=[가-힣])(?:이랑|와|과|랑|하고)\s+/i).map((part) => part.trim()).filter(Boolean);
    if (parts.length < 2) return null;
    const found = parts.map((part) => this.findDisposal(part));
    if (!found.every((one) => one.ok && one.exact) || new Set(found.map((one) => one.matches[0].id)).size < found.length) return null;
    return { ok: true, asked: String(text).trim(), exact: true, every: true, matches: found.map((one) => one.matches[0]) };
  }

  /** Things a request names that none of the found kinds covers, by the name we give them. */
  leftOut(text, ids, lang = "en", asked = []) {
    // "Phones in a drawer" throws out no drawer, and the words of a lookup, such as "desk fan", are all dealt with.
    text = String(text).replace(/\b(?:in|inside|from|on|under|behind) (?:an?|the|my|our) \p{L}+/giu, " ");
    const held = new Set(ids.flatMap((id) => { const item = ITEMS.find((one) => one.id === id); return item ? namesOf(item).flatMap((word) => [word, ...word.split(" ")]) : []; }));
    for (const word of fold(tidy(asked.join(" "))).split(" ")) for (const one of [word, word.replace(/s$/, ""), word.replace(/es$/, "")]) held.add(one);
    const query = fold(tidy(text)).replace(CAN_VERB, "").replace(/\b(?:no|without(?: an?)?|sin) \p{L}+/gu, "");
    const words = query.split(" ").flatMap((word) => [word, word.replace(/s$/, ""), word.replace(/es$/, "")]), solid = query.replace(/ /g, "");
    return this.thingsIn(text).filter((id) => !ids.includes(id)).map((id) => ITEMS.find((one) => one.id === id)).filter((item) => !namesOf(item).filter((word) => (isHangul(word) ? solid.includes(word) : words.includes(word))).every((word) => [...held].some((one) => one === word || (isHangul(word) && one.includes(word) && solid.includes(one))))).map((item) => (lang === "ko" ? item.ko : lang === "es" ? ITEMS_ES[item.id].name : item.en));
  }

  /** The kinds of waste a request seems to name. A hint only: "no printer" names one too. */
  thingsIn(text) {
    const query = fold(tidy(text)).replace(CAN_VERB, "").replace(/\b(?:no|without(?: an?)?|sin) \p{L}+/gu, ""), words = query.split(" ").flatMap((word) => [word, word.replace(/s$/, ""), word.replace(/es$/, "")]);
    return ITEMS.filter((item) => namesOf(item).some((word) => (isHangul(word) ? word.length > 1 && query.includes(word) : !word.includes(" ") && word.length > 2 && words.includes(word)))).map((item) => item.id);
  }

  // ---- Subway

  planRoute(from, to) {
    for (const [field, id] of [["from", from], ["to", to]]) {
      if (!Object.hasOwn(STATIONS, id)) return refuse("Choose a station from the list.", field);
    }
    if (from === to) return refuse("Choose two different stations.", "to");
    const direct = Object.keys(LINES).find((line) => LINES[line].stops.includes(from) && LINES[line].stops.includes(to));
    const rides = direct
      ? [this.ride(direct, from, to)]
      : [this.ride(this.lineOf(from), from, TRANSFER), this.ride(this.lineOf(to), TRANSFER, to)];
    return {
      ok: true,
      from: { ...STATIONS[from] },
      to: { ...STATIONS[to] },
      rides,
      change: direct ? null : { ...STATIONS[TRANSFER] },
      stops: rides.reduce((sum, ride) => sum + ride.stops, 0),
      note: "This site has no train times. Check a map app before you leave.",
      source: "None. Do not cite a source or link for a ride.",
    };
  }

  lineOf(id) {
    return Object.keys(LINES).find((line) => LINES[line].stops.includes(id));
  }

  ride(line, from, to) {
    const { stops, up, down } = LINES[line];
    const [a, b] = [stops.indexOf(from), stops.indexOf(to)];
    return { line: Number(line), from: { ...STATIONS[from] }, to: { ...STATIONS[to] }, direction: b > a ? down : up, stops: Math.abs(b - a) };
  }

  // ---- Moving

  getPlan() {
    return {
      today: dateFacts(this.today()),
      comingDays: Array.from({ length: 14 }, (_, i) => dateFacts(this.today() + (i + 1) * DAY)),
      version: this.version,
      move: this.move ? { ...this.move } : null,
      checklist: this.tasks.map((task) => ({ ...task })),
      rules: Object.fromEntries(Object.entries(MOVE).map(([id, rule]) => [id, { ...rule, source: { ...SOURCES[rule.source] }, more: (rule.also || []).map((name) => ({ ...SOURCES[name] })) }])),
    };
  }

  /** Checks a move and works out its tasks. It changes nothing. */
  previewMove({ moveDate, status, renting, weekday = null, signed = "", past = false }) {
    const start = parseDate(moveDate);
    if (start === null) return refuse("Give the moving date as YYYY-MM-DD.", "moveDate");
    // A move the visitor says is behind them may be longer ago: they still have to report it.
    if (start < this.today() - (past ? 365 : 60) * DAY || start > this.today() + 365 * DAY) {
      return refuse("Choose a moving date from 60 days ago to one year from now.", "moveDate");
    }
    if (weekday && !dateFacts(start).label.startsWith(weekday)) {
      const next = this.getPlan().comingDays.filter((day) => day.label.startsWith(weekday)).map((day) => day.date).join(" and ");
      return refuse(`${moveDate} is not a ${weekday}. The next ones are ${next}.`, "moveDate");
    }
    if (!Object.hasOwn(MOVE, status) || !MOVE[status].days) return refuse("Say whether you are a Korean citizen, a registered foreign resident, or a Korean with a foreign nationality and a domestic residence card (F-4).", "status");
    if (typeof renting !== "boolean") return refuse("Say whether you are renting.", "renting");
    if (signed && parseDate(signed) === null) return refuse("Give the day you signed as YYYY-MM-DD.", "signed");
    const planned = this.moveTasks(status, renting, start, signed);
    const own = this.tasks.filter((task) => !task.id.startsWith("plan-"));
    if (own.length + planned.length > LONGEST) return refuse(`The checklist holds ${LONGEST} items. Remove some first.`, "moveDate");
    return { ok: true, move: { date: dateFacts(start), status, renting, ...(signed && renting ? { signed } : null) }, overdue: Date.parse(planned[0].due.date) < this.today(), replaces: this.replacedBy(planned), same: this.holds(planned), checklist: planned };
  }

  planMove(wanted) {
    const plan = this.previewMove(wanted);
    if (!plan.ok) return plan;
    const same = !plan.replaces.length;
    this.move = plan.move;
    this.tasks = [...plan.checklist.map((task) => ({ ...task, done: same && !!this.tasks.find((one) => one.id === task.id)?.done })), ...this.tasks.filter((task) => !task.id.startsWith("plan-"))];
    this.changed();
    return { ok: true, move: { ...this.move }, overdue: plan.overdue, ...this.receipt() };
  }

  /** Whether the list holds just these moving tasks already, so that nothing would change. */
  holds(planned) {
    const key = (task) => `${task.id} ${task.text} ${task.due?.date || ""}`;
    return planned.map(key).join("\n") === this.tasks.filter((task) => task.id.startsWith("plan-")).map(key).join("\n");
  }

  /** The moving tasks already on the list that a new plan would change or take away. */
  replacedBy(planned) {
    const key = (task) => `${task.id} ${task.text} ${task.due?.date || ""}`;
    const coming = planned.map(key);
    const old = this.tasks.filter((task) => task.id.startsWith("plan-"));
    return old.some((task) => !coming.includes(key(task))) ? old.map((task) => `${task.text}${task.due ? `, by ${task.due.label}` : ""}`) : [];
  }

  /** The lease report. Its 30 days run from the day of signing, never from the move, so it has a date only when that day is known. */
  leaseTask(signed = "") {
    const start = parseDate(signed);
    if (start === null) return taskOf("plan-lease-report", MOVE.leaseReport, null);
    const { date, label, moved, movedDate } = lastDay(start, MOVE.leaseReport.days);
    const off = moved ? ` Day ${MOVE.leaseReport.days} is ${moved}, a day off, so the last day moves to the next working day.` : "";
    return { ...taskOf("plan-lease-report", MOVE.leaseReport, { date, label }), days: MOVE.leaseReport.days, moved, movedDate, signed: dateFacts(start), note: `Counted from the day you signed, ${dateFacts(start).label}, not from the move.${off} ${MOVE.leaseReport.bring}` };
  }

  /** The moving tasks. The report hangs on the moving day, the lease report on the day of signing, the stamp on the day of the report. */
  moveTasks(status, renting, start, signed = "") {
    const { date, label, moved, movedDate } = lastDay(start, MOVE[status].days);
    const report = { ...taskOf("plan-report", MOVE[status], { date, label }), days: MOVE[status].days, moved, movedDate };
    if (moved) {
      report.note = `Day ${MOVE[status].days} is ${moved}, ${/^S/.test(moved) ? "a weekend day" : "a public holiday"}, so the law moves the last day to the next working day. ${report.note}`;
      report.more.push({ ...SOURCES.lastday });
    }
    // The guide of the Ministry of Justice: a foreign resident's late report is taken by the immigration office only.
    if (MOVE[status].lateTask && Date.parse(date) < this.today()) Object.assign(report, { late: true, text: MOVE[status].lateTask, note: MOVE[status].lateBring, more: [...report.more, { ...SOURCES.late }] });
    return [report, ...(renting ? [this.leaseTask(signed), taskOf("plan-lease", MOVE.lease, null)] : [])];
  }

  /** The same day one year later, when a date is too long ago to plan and that later day is not. */
  nextYearIfPast(moveDate) {
    const start = parseDate(moveDate);
    if (start === null || start >= this.today() - 60 * DAY) return null;
    const later = `${Number(moveDate.slice(0, 4)) + 1}${moveDate.slice(4)}`;
    const time = parseDate(later);
    return time !== null && time >= this.today() && time <= this.today() + 365 * DAY ? later : null;
  }

  addTask({ text, due }) {
    const clean = String(text ?? "").replace(/\s+/g, " ").trim();
    if (!clean) return refuse("Write what to do.", "text");
    if (clean.length > 120) return refuse("Keep it to 120 characters.", "text");
    const time = due ? parseDate(due) : null;
    if (due && time === null) return refuse("Give the date as YYYY-MM-DD.", "due");
    if (this.tasks.length >= LONGEST) return refuse(`The checklist holds ${LONGEST} items. Remove some first.`, "text");
    this.tasks.push({ id: `own-${this.version + 1}`, text: clean, note: "", due: time === null ? null : dateFacts(time), done: false });
    this.changed();
    return { ok: true, ...this.receipt() };
  }

  setDone(id, done) {
    const task = this.tasks.find((one) => one.id === id);
    if (!task) return refuse("That item is no longer on the list.", "id");
    task.done = !!done;
    this.changed();
    return { ok: true, ...this.receipt() };
  }

  removeTask(id) {
    if (!this.tasks.some((one) => one.id === id)) return refuse("That item is no longer on the list.", "id");
    this.tasks = this.tasks.filter((one) => one.id !== id);
    this.changed();
    return { ok: true, ...this.receipt() };
  }

  /** The whole check for clearing. It changes nothing. */
  checkClear(expectedVersion) {
    if (!this.tasks.length) return refuse("The checklist is already empty.", "expectedVersion");
    if (expectedVersion !== this.version) return refuse("The checklist changed. Read it again first.", "expectedVersion");
    return { ok: true, count: this.tasks.length, items: this.tasks.map((task) => task.text) };
  }

  clearTasks(expectedVersion) {
    const check = this.checkClear(expectedVersion);
    if (!check.ok) return check;
    this.tasks = [];
    this.move = null;
    this.changed();
    return { ok: true, removed: check.count, ...this.receipt() };
  }

  receipt() {
    return { version: this.version, move: this.move ? { ...this.move } : null, checklist: this.tasks.map((task) => ({ ...task })) };
  }

  changed() {
    this.version += 1;
    try {
      this.storage?.setItem(KEY, JSON.stringify({ facts: 3, version: this.version, tasks: this.tasks, move: this.move }));
    } catch {
      // Private windows may refuse storage. The list then lasts until the page closes.
    }
    for (const listener of this.listeners) listener();
  }
}

let storage = null;
try {
  storage = globalThis.document ? globalThis.localStorage : null;
} catch {
  storage = null;
}
export const desk = new Desk({ storage });
