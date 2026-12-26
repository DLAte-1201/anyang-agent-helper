// The site's rules. The page's own controls and the assistant's actions both call this one object,
// so they always give the same answer.
import { ABROAD, BAG_PRICES, HOLIDAY_SPAN, HOLIDAYS, HOME_PLACES, ITEMS, LINES, MOVE, OTHER_CITIES, PHONES, PLACED, SOURCES, STATIONS, TRANSFER, WAYS } from "./data.js";
import { ALSO_WORDS, ONLY_WHOLE, TOWNS } from "./towns.js";
import { BROKEN, NUMBERS, fold, isHangul, mentions, namesOf, tidy } from "./things.js";

const KEY = "anyang-helper-checklist-v2";
const DAY = 86_400_000;
const LONGEST = 40;

const refuse = (reason, field) => ({ ok: false, reason, field });
/** How many things "5 desk fans", "five fans" or "선풍기 5대" names, or null. "iPhone 5" names no count. */
export function countIn(text) {
  const query = tidy(text);
  const found = /^(\d{1,3}(?! ?(?:inch|인치|cm|kg|l |liter|litre|year|y o|won|원))|[a-z]+|[가-힣]{1,2}) /.exec(query)?.[1] ?? /(\d{1,3}|[가-힣]{1,2}) ?(?:대|개)(?: |$)/.exec(query)?.[1];
  return Number(found) || NUMBERS[found] || null;
}
// Words that say nothing about what kind of thing it is.
const FILLER = new Set("a an the my our some old new used broken dead empty small big large leftover household home apartment 헌 낡은 고장난 빈 큰 작은 오래된 el la los las un una unos unas mi mis de viejo vieja viejos viejas usado usada roto rota rotos rotas vacio vacia grande pequeno pequena".split(" "));
const CAN_VERB = /\bcan (?=(?:i|you|we|they|it|he|she|someone|somebody|the|my|this|that|be)\b)/g;
const tokensOf = (item) => namesOf(item).flatMap((word) => word.split(" "));

function parseDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || "");
  if (!match) return null;
  const time = Date.parse(`${text}T00:00:00Z`);
  return Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== text ? null : time;
}

const closed = (time) => [0, 6].includes(new Date(time).getUTCDay()) || HOLIDAYS.has(new Date(time).toISOString().slice(0, 10));

const covered = (time) => time >= Date.parse(HOLIDAY_SPAN[0]) && time <= Date.parse(HOLIDAY_SPAN[1]);
/** The last day of a term counted from the day after `start`, or null where the holiday list does not reach. One that falls on a Saturday, Sunday or public holiday moves to the next working day (Civil Act, Article 161). */
function lastDay(start, days) {
  const counted = start + days * DAY;
  let time = counted;
  while (covered(time) && closed(time)) time += DAY;
  if (!covered(counted) || !covered(time)) return null;
  return { ...dateFacts(time), time, moved: time === counted ? "" : dateFacts(counted).label, movedDate: time === counted ? "" : dateFacts(counted).date };
}

// "Nanyang" holds "anyang" and is another place, so a Latin name must stand alone.
const HOME_NAMES = new RegExp(["anyang", "안양", "安養", "安阳", "アニャン", ...HOME_PLACES.split("|"), ...Object.values(STATIONS).filter((one) => !one.city).flatMap((one) => [one.en, `${one.ko}역`])].map((name) => (/[a-z]/i.test(name) ? `\\b${name}\\b` : name)).join("|"), "i");
/** "I live in Seoul": where the visitor's home is now. "I used to live" is not. */
const LIVES = /(?<!used to )(?<!to )\b(?:live|living|reside|staying|based) in ([^.?!,;]{1,40})|\b(?:vivo|vivimos|resido) en ([^.?!,;]{1,40})|((?:[가-힣]+(?:시|구|군)? ?){1,3})에(?:서)? (?:살아|살고|삽니다|사는데|거주)/giu;
const COMES = /\bmov\w*\b[^.?!]{0,40}\b(?:in)?to\b[^.?!]{0,20}\banyang\b|\bnow\b[^.?!]{0,30}\banyang\b|안양(?:시)?(?:으로|로|에)[^.?!]{0,12}(?:이사|전입|옮)|\bmud\p{L}*[^.?!]{0,20}\ba anyang\b/iu;
const NO_LIVING = /^(?:an?|the|my|our|this|that|his|her|their|one|two|house|apartment|flat|villa|officetel|korea|south|studio|dorm|building|here|there|peace|rented|new|old|same|small|big|un|una|el|la|mi)\b/i;
const PLACE_ONLY = (text) => text.trim().replace(/\s+(?:and|but|near|next|close|with|since|for|now|where|y|cerca|con)\b.*$/i, "").trim();
/** "광명시" also stands as "광명에서" or "광명으로". Without such an ending the bare word is mostly another word. */
const bare = (others) => others.split("|").filter((one) => /^[가-힣]{2,}[시군]$/.test(one)).map((one) => `${one.slice(0, -1)}(?=(?:에서|으로|로|에)(?:는|도)?(?: |$)(?! ?(?:된|만든)))`).join("|");
const latin = (others) => others.split("|").map((one) => (/^[a-zà-ÿ]/i.test(one) ? `(?<![\\p{L}])(?:${one})(?![\\p{L}])` : one)).filter(Boolean).join("|");
// What can follow a town's bare name: an ending, or the errand itself when it is written without a space.
const ENDING = "(?=$|[^가-힣]|(?:도|섬)?(?:에서|서|에|으로|로|은|는|이|가|의|도|랑|이랑|하고|과|와|인데|임|이에|사는|살|산|집|쪽|이사|전입|소파|쇼파|침대|매트|의자|책상|냉장|세탁|수도|폐|대형|쓰레기|종량|봉투|확정|임대|전월세)(?!당|민|권|용))";
const LOCATIVE = "(?=에서|에 ?(?:살|사|있)|(?:으로|로) ?(?:이사|가|옮))";
/** The official names, each under the English name this site has for it or under its own. */
const OFFICIAL = new Map();
for (const full of TOWNS) {
  const stem = full.slice(0, -1), known = Object.entries(OTHER_CITIES).find(([, others]) => others.split("|").some((one) => one === full || one === stem))?.[0];
  const forms = [`(?<![가-힣])${full}(?!석)`, ...(ONLY_WHOLE.has(stem) ? [] : [`(?<![가-힣])${stem}${ALSO_WORDS.has(stem) ? LOCATIVE : ENDING}`, ...(ALSO_WORDS.has(stem) ? [`(?<=(?:경기|강원|충청?[남북]도?|충남|충북|전남|전북|경남|경북|전라[남북]도|경상[남북]도)(?:도)? )${stem}(?![가-힣]{3})`] : [])])];
  OFFICIAL.set(known || full, [...(OFFICIAL.get(known || full) || []), ...forms]);
}
/** "구리 의자": the town or the metal. Asked, never assumed. */
const DOUBTFUL_TOWN = new RegExp(`(?<![가-힣])(${[...ALSO_WORDS].join("|")})(?=$| (?!원|명|개|만|단위|안내|부탁|가능|요청|보충|해|할|하|된|재질|색|시대)[가-힣])`);
const CITY_NAMES = [
  ...Object.entries(OTHER_CITIES).map(([name, others]) => [name, [`\\b${name}\\b`, others, bare(others), ...(OFFICIAL.get(name) || [])].filter(Boolean).join("|")]),
  ...[...OFFICIAL].filter(([name]) => !Object.hasOwn(OTHER_CITIES, name)).map(([name, forms]) => [name, forms.join("|")]),
  ...Object.entries(ABROAD).map(([name, others]) => [name, [`\\b${name}\\b`, latin(others)].filter(Boolean).join("|")]),
  ...Object.entries(PLACED).map(([name, others]) => [name, [name, ...others.split("|")].filter(Boolean).map((one) => (/[가-힣]/.test(one) ? one : `(?<=(?<!born )\\b(?:in|en) )${one}(?![\\p{L}])`)).join("|")]),
].map(([name, source]) => [name, new RegExp(source.replace(/(?<=[가-힣])에서(?=\||$)/g, "(?=에서)"), "iu")]);
export const isAbroad = (city) => Object.hasOwn(ABROAD, city) || Object.hasOwn(PLACED, city);
const once = (make) => { const made = new Map(); return (name) => made.get(name) || (made.set(name, make(name)), made.get(name)); };
const TOWARD = once((name) => new RegExp(`\\b(?:to|into|a) (?:${name})\\b|(?:${name})(?:시|특별시|광역시)?(?:으로|로)[^.?!]{0,20}(?:이사|전입|옮|가)`, "iu"));
const LEFT = once((name) => new RegExp(`\\b(?:from|left|leaving|desde)\\s+(?:\\w+\\s+)?(?:${name})|(?:${name})(?:시|특별시|광역시)?에서[^.?!]*(?:이사 ?(?:왔|와|온|했|해)|왔|온 |전입(?! ?스티커)|옮)`, "iu"));

// A place this site does not know at all: "in Atlantis", "역삼동에 살아요". Words that only look like one are left out.
const NO_PLACE = /^(?:south|north|korea|south korea|korean|english|spanish|hangul|gyeonggi|the|my|a|an|i|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday|seollal|chuseok|line|building|apartment|block|unit|room|tower|corea|enero|gov|government|google|naver|kakao|christmas|styrofoam|plastic)$/i;
const NO_KOREAN_PLACE = /^(?:다시|역시|혹시|즉시|잠시|임시|몇시|도시|우리시|접시|택시|가구|도구|입구|출구|친구|기구|누구|항구|배구|지구|창구|이동|운동|행동|자동|활동|수동|작동|공동|동|시|구|군)$/;
function unknownPlace(text) {
  for (const [, name] of text.matchAll(/\b(?:in|to|en|a) (?:the city of )?(\p{Lu}\p{Ll}+(?:-\p{Ll}+)?)(?=$|[\s,.;:?!])/gu)) if (!NO_PLACE.test(name)) return name;
  for (const [, name] of text.matchAll(/(?:^|[\s,.])([가-힣]{1,4}(?:시|군|구|동))(?:에서|에|로|으로) ?(?:살|거주|이사|사는|있는 집|버)/g)) if (!NO_KOREAN_PLACE.test(name) && name !== "신도시") return name;
  return "";
}

/** "I came from Seoul", "using Seoul bags": the other town is behind them. */
const LEAVES_ONLY = /\b(?:from|came|moved|left|bags?|bolsas?)\b|봉투|이사 ?(?:왔|와|온)|살다가|에서 ?(?:온|왔)/i;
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
  // Where the move goes counts before the place it starts from.
  const goal = /\bmov|이사|전입|\bmud/i.test(String(text)) && CITY_NAMES.find(([, pattern]) => pattern.test(text) && TOWARD(pattern.source).test(text))?.[0];
  if (goal) return goal;
  const words = String(text ?? "").replace(/\b(?:near|next to|close to|cerca de) anyang\b(?! station)/gi, " ").replace(/\b(?:not|outside|leaving|left|from|out of)(?: (?!in\b)\w+)? anyang\b|\bnot (?:in|live in|living in) anyang\b|안양(?:시)?(?:이|가|은|는)? ?(?:아니|아닌|아닙|말고|에서 (?:이사|나가|떠나))/gi, " ");
  if (/gwanak-?gu|관악구/i.test(words)) return "Seoul";
  if (HOME_NAMES.test(words)) return "";
  const known = CITY_NAMES.find(([name, pattern]) => pattern.test(words) && !LEFT(pattern.source).test(words))?.[0];
  // "I'm moving out of Anyang": the rules of the next city count, and it was not named.
  const ward = /\b(?!(?:manan|dongan|anyang)\b)([a-z]{3,}-(?:si|gu|gun))\b/i.exec(words)?.[1];
  if (!known && ward) return ward.replace(/^./, (letter) => letter.toUpperCase());
  if (!known && /\b(?:out of|outside|leaving|not (?:live )?in) anyang\b|안양(?:시)?(?:에서|을|를) ?(?:이사 ?(?:가|나)|나가|떠나)/i.test(String(text))) return ANOTHER;
  return known || (CITY_NAMES.some(([, pattern]) => pattern.test(words)) ? "" : unknownPlace(words));
}
/** Another city named beside Anyang, unless the visitor only came from it. */
export const otherNamed = (text) => (HOME_NAMES.test(text) && CITY_NAMES.find(([, pattern]) => pattern.test(text) && !LEFT(pattern.source).test(text))?.[0]) || "";
/** Any other town a text names, or "". */
export const otherTown = (text) => CITY_NAMES.find(([, pattern]) => pattern.test(text))?.[0] || "";
/** They leave Anyang: water, gas and things are still Anyang's, the reports belong to the next town. */
export const leavesAnyang = (text) => /\b(?:from|leav\w+|left|out of|de|desde|dejo|dejar|dejamos)\s+anyang\b(?! station)|안양(?:시|집)?(?: 집)?(?:에서|을|를)? ?(?:(?:[가-힣]+(?:으로|로)|[가-힣]{2,4}) ?(?:이사 ?(?:가|나|감|갑|할|하|해|했)|가(?=요|는|기|려|면|서|고)|갑니다|옮)|이사 ?(?:가|나)|나가|떠나)|출발지[^.?!]{0,4}안양|안양[^.?!]{0,8}여기서|안양(?:시)?(?:에서?)? ?살(?:다가|다 |았는데)/iu.test(text) && !/(?:으로|로) ?(?:이사 ?)?(?:왔|오|와)/.test(text.replace(/안양(?:시)?(?:으로|로)/g, " "));

// ---- A place that no list here holds. It is recognized by its shape, never assumed: the page asks once.
const NO_VILLAGE = /(?:정리|처리|분리|관리|거리|자리|머리|다리|유리|빨리|멀리|미리|우리|걸이|[한두세네몇]마리|고리|꼬리|울타리|부스러기|테두리|항아리|사다리|보따리|도토리|삼천리|짜리|끼리)$|^(?:대리|파리|마리|허리|소리|요리|보리|오리|권리|격리|원리|심리|윤리|조리|진리|승리|물리|논리|누리|무리|서리|나리)$/, SHORT_REPAIR = /^(?:.{2,}|집|차|옷|폰)?수리$/;
/** Islands with a road or a daily ferry: the ending 도 alone is mostly the word "too". */
const ISLANDS = /^(?:대부|영종|강화|거제|울릉|제주|진|완|영흥|선재|제부|월미|안면|석모|교동|백령|연평|대청|덕적|무의|장봉|욕지|한산|보길|청산|흑산|거문|돌산|가파|마라|우|소록|압해|암태|자은|임자|증|여의|가덕|남해|신지|고금|금일|비금|도초|하의|위|선유|원산|삽시|지심|사량|미륵|오동|금오|추자)도$/;
const NO_DONG = /(?:이동|자동|운동|행동|활동|작동|변동|노동|\d동|몇동|우리동|옆동)$|^(?:반|전|완전|아파트)?(?:수동|전동|공동|연동|진동|감동|냉동|합동|출동|충동|아동|청동|부동|유동|시동|구동|가동|반동)$/;
const NO_STATION = /(?:지역|구역|환승역|지하철역|전철역|기차역|가까운역|무슨역|출발역|도착역)$|^(?:영역|무역|통역|면역|용역|광역|전역|권역|번역|주역|검역|이역|그역)$/;
/** Nouns before "에서" and "사는" that are no town: the counter, the web, a room, a time. */
const NO_SITE = /(?:집|센터|시청|구청|군청|사무소|동사무소|은행|마트|편의점|가게|상점|매장|회사|학교|병원|약국|공장|창고|사무실|아파트|빌라|오피스텔|원룸|투룸|주택|맨션|기숙사|고시원|건물|상가|단지|방|거실|주방|부엌|욕실|화장실|베란다|마당|옥상|지하|층|현관|복도|밖|안|앞|뒤|옆|위|아래|쪽|곳|데|여기|거기|저기|어디|이곳|그곳|동네|도시|지역|시골|근처|주변|해외|외국|국내|한국|대한민국|우리나라|인터넷|온라인|사이트|홈페이지|누리집|앱|어플|폰|핸드폰|휴대폰|모바일|컴퓨터|카톡|정부|기관|업체|관서|출입국|관리소|관리실|경비실|판매소|세탁소|식당|카페|호텔|시장|이전|이후|중|때|날|일|월|년|주|전|후|시간|사이|가운데|동안|상태|경우|기준|과정|혼자|같이|둘이|셋이|가족|부부|친구|부모님|남편|아내|아이|아들|딸|엄마|아빠|할머니|할아버지|외국인|한국인|주민|시민|세입자|집주인|월세|전세|자가|임대|신혼|이사|계약|신고|봉투|서랍|냉장고|침대|소파|차|버스|지하철|역|길|도로|지금|현재|아직|요즘|오래|처음|계속|잠깐|방금|살림|거|것|제|저|나|우리|24|\d)$/;
const SHOPS = /^(?:당근|당근마켓|쿠팡|이케아|다이소|중고나라|번개장터|홈플러스|롯데마트|코스트코|지마켓|네이버|유튜브|뉴스|정부24|하이코리아)$/;
const JOSA = "(?:에서|에|으로|로|은|는|이|가|의|도|랑|하고|과|와|인데|근처|쪽|집|사는|삽니다|살아요)?";
/** The name of something that looks like a place and is not known here, or "". */
export function strangePlace(text) {
  const words = String(text ?? "");
  if (HOME_NAMES.test(words) || CITY_NAMES.some(([, pattern]) => pattern.test(words))) return "";
  const hangul = /[가-힣]/.test(words);
  if (hangul) {
    const han = /(?:^|[^\p{L}])(\p{Script=Han}{2,})/u.exec(words)?.[1]; if (han) return han;
    const latin = /(?<![\p{L}\d-])([A-Za-z]{2,}(?: [A-Z][a-z]+)?)(?=에서|에 ?(?:살|사|있|거주)|시(?:에|$| )|주에| 사는| 살)/u.exec(words)?.[1]; if (latin && !/^(?:tv|pc|arc|kt|sk|lg|apt|rfid|online|web|app|ars)$/i.test(latin)) return latin;
    for (const [, name] of words.matchAll(/(?<![가-힣])([가-힣]{1,3}도)(?=[^가-힣]|에|의|로|인|$)/g)) if (ISLANDS.test(name)) return name;
    const bare = /(?<![가-힣])(판교|광교|위례|홍대|잠실|해운대|대치|목동|송도|운정|미사|세교)(?![가-힣]{3})/.exec(words)?.[1]; if (bare) return bare;
    for (const [, name, kind] of words.matchAll(new RegExp(`(?<![가-힣])([가-힣]{1,5}?(읍|면|리|동|역|섬|마을|입구|신도시))${JOSA}(?![가-힣])`, "gu"))) {
      const stem = name.slice(0, -kind.length), last = stem.charCodeAt(stem.length - 1) - 0xac00, final = last >= 0 ? last % 28 : 0;
      if (kind === "읍" && !/[없있싶]$/.test(stem)) return name;
      // "서종면", but not "하면", "살면", "장면".
      if (kind === "면" && final && final !== 8 && stem.length > 1 && !/(?:있으|없으|앞|뒷|옆|정|측|장|전|반|단|양|냉|평|후|방|쌀국수)$/.test(stem.slice(-1)) || kind === "면" && /면 [가-힣]{1,4}리(?![가-힣])/.test(words) && stem.length > 1) return name;
      if (kind === "리" && stem.length > 1 && !NO_VILLAGE.test(name) && !SHORT_REPAIR.test(name) && !mentions(name).length) return name;
      if (kind === "동" && stem.length > 1 && !NO_DONG.test(name)) return name;
      if (kind === "역" && stem.length > 1 && !NO_STATION.test(name)) return name;
      if (kind === "섬") return name;
      if (kind === "마을" && !/^(?:우리|이|그|옆|새|한|온)?$/.test(stem)) return name;
      if (kind === "입구" && !/(?:아파트|현관|단지|지하철|건물|주차장|빌라|골목|상가)$/.test(stem) && stem) return name;
      if (kind === "신도시" && stem) return name;
    }
    if (/신도시/.test(words)) return /([가-힣]+) ?신도시/.exec(words)?.[1] || "신도시";
    for (const [, name] of words.matchAll(/(?<![가-힣])([가-힣]{2,6}?)(?:시|군|구)?(?:에서(?:는|도)?(?![가-힣])(?! ?(?:산|샀|구입|구매|주문|받은|받았|가져온|배송))|(?:에)? ?(?:사는|살고|살아|삽니다|거주)(?!던|았))/gu)) if (!NO_SITE.test(name) && !mentions(name).length && !/(?:[은는을를도만의랑로게히째이]|하고|끼리|다시|항상|계속|매일|여태|평생|비자|부터|까지|년|명|같이|따로|잠시|편히|이미)$/.test(name) && !SHOPS.test(name)) return name;
    return "";
  }
  const named = /\b(?:[Ii]n|[Aa]t|[Ee]n|[Nn]ear) ((?:\p{Lu}[\p{L}'’-]+)(?: \p{Lu}[\p{L}'’-]+)?)/u.exec(words)?.[1];
  if (named && !NO_PLACE.test(named) && !NO_PLACE.test(named.split(" ")[0]) && !/^(?:English|Spanish|ARC|Apartment|Room|Building|Government|Hikorea|Internet)/i.test(named)) return named;
  return "";
}

/** The city bags of the asked kinds: a size that exists with its price, one that does not with the next ones, then the whole row. */
export function bagPrices(kinds, sizes) {
  return kinds.map((kind) => ({ kind, rows: BAG_PRICES[kind], asked: sizes.filter((one) => one.kind === kind || !one.kind).map(({ liters }) => {
    const row = BAG_PRICES[kind].find(([size]) => size === liters);
    return row ? { liters, price: row[1] } : { liters, near: [BAG_PRICES[kind].findLast(([size]) => size < liters), BAG_PRICES[kind].find(([size]) => size > liters)].filter(Boolean) };
  }) }));
}
/** A town's name as the Korean answer writes it. */
export const koreanTown = (city) => (OTHER_CITIES[city] || ABROAD[city] || PLACED[city] || "").split("|").map((name) => name.replace(/\(\?=.*|에서$/, "")).find((name) => /^[가-힣]+$/.test(name)) || city;
export const namesHome = (text) => HOME_NAMES.test(text) && !cityIn(text);

// What can follow "in" and is no place.
const NO_TOWN = new Set("a an the my our your his her their this that these those which what one two three four five january february march april may june july august september october november december spring summer winter autumn english korean spanish general advance cash person front order case time total bulk half parts pieces korea recycling trash bags bag boxes box paper plastic apartment apartments villa villas villages houses house home here there bed it la el los las mi un una este esta casa efectivo general bolsa bolsas linea internet ingles coreano espanol corea que cual cuanto partes trozos total apartamento apartamentos good bad working use storage perfect fair transit tramite tramites mayo coche camion buen mal estado persona cash metro venta enero febrero marzo abril junio julio agosto septiembre octubre noviembre diciembre breve serio".split(" "));
const AT = once((name) => new RegExp(`\\b(?:in|en|at)\\s+(?:central |downtown )?(?:${name})|(?:${name})(?:시|특별시|광역시)?(?: 집)?(?:에서|에 있는)(?! ?[^.?!]*(?:이사 ?(?:왔|와|온|했|해)|왔|온 |전입(?! ?스티커)|옮|쓰던|사용하던|산 |샀|가져온|구입))`, "iu"));
/** Where the thing to throw away is: {} in Anyang, { city } elsewhere, { ask } when the words leave it open. */
export function townOf(text) {
  const words = String(text ?? "");
  // "We leave Anyang for Hanam, the sofa goes before": the errand is in Anyang, unless it is named elsewhere.
  if (leavesAnyang(words) && !CITY_NAMES.some(([, pattern]) => pattern.test(words) && AT(pattern.source).test(words))) return {};
  const lives = /안양(?:시)?(?:에|에서)? ?(?:살|사는|거주)|\b(?:live|living|vivo|resident) (?:in|en|of) anyang\b/iu.test(words), here = /\b(?:in|en|at) anyang\b|안양(?:시|역)?(?:에서(?! ?[가-힣]+(?:으로|로) ?(?:이사|가|옮))|에 있|집)/i.test(words);
  for (const [name, pattern] of CITY_NAMES) if (pattern.test(words) && AT(pattern.source).test(words)) {
    if (!here || (lives && !/안양(?:시)?에서 ?(?:버|내놓|폐기)/.test(words) && !new RegExp(`anyang,? (?:and|y)|안양(?:이랑|하고|과)`, "i").test(words))) return { city: name };
    // "In Anyang and in Suwon": the rules of one hold for it alone. Any other pair of towns leaves open where the thing is.
    return new RegExp(`anyang,? (?:and|y|or|o) (?:in |en )?(?:${pattern.source})|안양(?:이랑|하고|과|시와|와) ?(?:${pattern.source})`, "iu").test(words) ? {} : { ask: name };
  }
  const city = cityIn(words);
  if (city) return { city };
  if (/\b(?:resident|living) of\b|\bresident\b/i.test(words) && CITY_NAMES.some(([, pattern]) => pattern.test(words))) return { ask: CITY_NAMES.find(([, pattern]) => pattern.test(words))[0] };
  // "I live in Anyang, but my mother's bed is in Jeju": the other town is the place of the errand, unless they came from it.
  if (HOME_NAMES.test(words) && !COMES.test(words)) {
    const other = CITY_NAMES.find(([, pattern]) => pattern.test(words) && !LEFT(pattern.source).test(words) && !LEAVES_ONLY.test(words))?.[0];
    // "안양 아파트 … 당진 않겠지만": beside Anyang a bare name counts only as somebody's home or with an ending of place.
    const placed = other && new RegExp(`(?:${CITY_NAMES.find(([name]) => name === other)[1].source})(?:시|군|구|도)?(?:에서|에|으로|로|역|시|군|구|도| ?(?:사는|살|집|댁|할머니|본가))`, "iu").test(words);
    if (other && (placed || !/[가-힣]/.test(words) || /친정|본가|시댁|처가|부모님|할머니|할아버지|고향|댁/.test(words)) && !new RegExp(`\\bnot (?:in )?(?:${CITY_NAMES.find(([name]) => name === other)[1].source})|(?:${CITY_NAMES.find(([name]) => name === other)[1].source})(?:시)? ?(?:이|가)? ?(?:말고|아니)`, "iu").test(words)) return lives ? { city: other } : { ask: other };
  }
  if (here) return {};
  const doubt = !HOME_NAMES.test(words) && DOUBTFUL_TOWN.exec(words)?.[1];
  if (doubt) return { ask: doubt, word: true };
  for (const [, name] of fold(words.toLowerCase()).matchAll(/\b(?:in|en) ([a-z]{3,}(?:-[a-z]+)?)(?=\s*(?:$|[.,;:?!]|(?:porfa\w*|por favor|please|pls|plz|thanks|thx|gracias|hoy|ahora|manana|today|tonight|now|tomorrow|before|antes)\b))/g)) if (!NO_TOWN.has(name) && !HOME_NAMES.test(name) && !mentions(name).length) return { city: name.replace(/^./, (letter) => letter.toUpperCase()) };
  // Still to move, from another city: the thing can be in either.
  const from = CITY_NAMES.find(([, pattern]) => pattern.test(words))?.[0];
  return from && !/\b(?:moved|came|arrived)\b|왔|이사했|옮겼|\b(?:me mudé|llegué)(?!\p{L})/iu.test(words) && /\bmov|이사|전입|\bmud/i.test(words) ? { ask: from } : {};
}

const LEAVES = once((name) => new RegExp(`\\b(?:from|leav\\w+|left|out of|de|desde|dejo|dejar|dejamos|in|en|at)\\s+(?:${name})|(?:${name})(?:시|특별시|광역시)?(?:에서|서 |을|를| ?(?:살|집))`, "iu"));
/** Whose waterworks settles the last bill: the town somebody leaves, not the one they go to. {} in Anyang, { city } elsewhere, { ask } when only the new town is named. */
export function waterTown(text) {
  const words = String(text ?? ""), named = CITY_NAMES.filter(([, pattern]) => pattern.test(words));
  if (/\b(?:from|leav\w+|left|out of|in|en|at|de|desde|dejo|dejar) anyang\b(?! station)|안양(?:시)? ?(?:에서|서 |을|를|집|수도|아파트|빌라|(?:에 ?)?살다)|\banyang (?:flat|home|house|apartment|place)\b/i.test(words)) return {};
  const left = named.find(([, pattern]) => LEAVES(pattern.source).test(words)) || named.find(([, pattern]) => !TOWARD(pattern.source).test(words));
  if (left) return { city: left[0] };
  if (named.length) return { ask: named[0][0] };
  const { city } = townOf(words);
  return city ? { city } : {};
}

/** What the site says instead of Anyang's rules when the visitor asks about another city, or names a place this site does not know. */
export const elsewhere = (city) => {
  if (isAbroad(city)) return { ...refuse(`This site knows Anyang's rules only, and you named ${city}. It holds nothing about that place, so ask that city's office. If your home is in Anyang, tell me so.`, "city"), city, known: true, abroad: true };
  const known = city === ANOTHER || Object.hasOwn(OTHER_CITIES, city) || TOWNS.includes(city);
  return { ...refuse(known
    ? `This site knows Anyang's rules only, and you named ${city}. Each city has its own rules and offices for waste, water bills and reports. Ask that city's office, or call ${PHONES.government.number}, the government's help line for all of Korea. If your home is in Anyang, tell me so.`
    : `Is ${city} in Anyang? I do not know that place, and this site knows Anyang's rules only. If it is in Anyang, say "yes, in Anyang". If not, ask that city's office. Within Korea you can also call ${PHONES.government.number}, the government's help line for every city.`, "city"), city, known };
};

const LABEL = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", year: "numeric", month: "short", day: "numeric" });
/** The last day to report a cancelled lease: 30 days from the day the cancellation is final, moved past days off. */
export const cancelDue = (date) => lastDay(Date.parse(date), 30);
export function dateFacts(time) {
  return { date: new Date(time).toISOString().slice(0, 10), label: LABEL.format(time) };
}

const taskOf = (id, one, due) => ({ id, text: one.task, note: one.bring, when: one.when || "", due, moved: "", movedDate: "", done: false, source: { ...SOURCES[one.source] }, more: (one.also || []).map((name) => ({ ...SOURCES[name] })) });

/** The day a last day was counted from, for the same sentence. "" for a day the visitor set. */
export const countedFrom = (task) => (task.signed ? `, counted from the day you signed, ${task.signed.label}` : task.from ? `, counted from your moving day, ${task.from.label}` : "");
/** One task as every preview shows it: what, where and by when. */
export const taskLine = (task) => `${task.text}${task.due ? `, ${task.late ? "last day was" : "by"} ${task.due.label}${countedFrom(task)}` : ""}`;

/** Why the lease report of a list has no last day although the day of signing is known. */
export const FAR_LEASE = "No last day is worked out here, because the day you signed is more than a year from today.";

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
        this.tasks = this.current();
        // The task that the earlier version did not know joins its list once.
        if (!saved.facts && this.tasks.some((task) => task.id === "plan-lease")) this.tasks.splice(1, 0, this.leaseTask(this.move?.signed || ""));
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

  item(id, count = null, priced = null) {
    const item = ITEMS.find((one) => one.id === id);
    if (!item) return null;
    const { words, fromFive, way, source, also = [], ...facts } = { ...item, ...(count >= 5 ? item.fromFive : null) };
    const fee = priced && { ...priced, lines: priced.lines.map(({ en, ko, es, rows, page, note }) => ({ en, ko, es, rows, ...(note ? { note } : null), page: { ...SOURCES[page] } })) };
    return { ...facts, ...(count >= 5 && fromFive ? { five: true } : null), ...(fee ? { fee } : null), steps: [...facts.steps], way: { ...WAYS[way] }, wayId: way, source: { ...SOURCES[source] }, more: also.map((id) => ({ ...SOURCES[id] })) };
  }

  /** Finds what the visitor named. The best match comes first. */
  findDisposal(text) {
    // "What can I recycle?" names no can.
    const query = fold(tidy(text)).replace(CAN_VERB, "");
    if (!query) return refuse("Name one thing to throw away, such as a sofa.", "item");
    if (cityIn(text)) return elsewhere(cityIn(text));
    const named = mentions(text), kinds = new Set(named.map((one) => one.id));
    // Two things in one lookup are two answers.
    if (kinds.size > 1 || new Set(named.map((one) => one.said)).size > 1) return { ok: true, asked: String(text).trim(), exact: true, every: true, matches: this.answered(named) };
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
    return { ok: true, asked: String(text).trim(), exact, matches: scored.slice(0, 3).map(([, id]) => this.item(id, count, named.find((one) => one.id === id)?.fee)) };
  }

  /** The entries for the things a text names, each once. */
  answered(named) {
    // "Three fans and two blenders" are five small appliances, which the pickup counts together.
    const small = named.filter((one) => one.id === "small-appliance"), five = small.length > 1 && small.every((one) => one.count) ? small.reduce((sum, one) => sum + one.count, 0) : 0;
    if (five) named = named.map((one) => (one.id === "small-appliance" ? { ...one, count: five } : one));
    const seen = new Set();
    return named.filter((one) => { const key = `${one.id} ${one.fee ? one.fee.lines[0].en : ""}`; return !seen.has(key) && seen.add(key); }).map((one) => this.item(one.id, one.count, one.fee));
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

  /** The list as it stands today: once a last day has passed, its task says so. */
  current() {
    const { move } = this, planned = MOVE[move?.status]?.days && parseDate(move.date.date) !== null ? this.moveTasks(move.status, move.renting, parseDate(move.date.date), move.signed || "", !!move.far) : [];
    // A last day that hangs on a day the visitor has disputed says so.
    const doubted = (task) => !!task.due && !!move?.doubt?.includes({ "plan-report": "move", "plan-lease-report": "sign" }[task.id]);
    return this.tasks.map((task) => ({ ...task, ...planned.find((one) => one.id === task.id), done: !!task.done })).map(({ doubt, ...task }) => (doubted(task) ? { ...task, doubt: true } : task));
  }

  getPlan() {
    return {
      today: dateFacts(this.today()),
      comingDays: Array.from({ length: 14 }, (_, i) => dateFacts(this.today() + (i + 1) * DAY)),
      version: this.version,
      move: this.move ? { ...this.move } : null,
      checklist: this.current(),
      rules: Object.fromEntries(Object.entries(MOVE).map(([id, rule]) => [id, { ...rule, source: { ...SOURCES[rule.source] }, more: (rule.also || []).map((name) => ({ ...SOURCES[name] })) }])),
    };
  }

  /** Checks a move and works out its tasks. It changes nothing. */
  previewMove({ moveDate, status, renting, weekday = null, signed = "", past = false, assumed = false }) {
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
    if (!lastDay(start, MOVE[status].days)) return refuse("I have no holiday list for that time, so I give no last day.", "moveDate");
    // A lease signed longer ago, or later, than a year keeps its day and gets no last day. The list of the move does not wait for it.
    const far = !!signed && Math.abs(parseDate(signed) - this.today()) > 365 * DAY;
    const planned = this.moveTasks(status, renting, start, signed, far);
    const own = this.tasks.filter((task) => !task.id.startsWith("plan-"));
    if (own.length + planned.length > LONGEST) return refuse(`The checklist holds ${LONGEST} items. Remove some first.`, "moveDate");
    return { ok: true, ...(assumed && signed && renting ? { assumed } : null), move: { date: dateFacts(start), status, renting, ...(signed && renting ? { signed, ...(far ? { far } : null) } : null) }, overdue: Date.parse(planned[0].due.date) < this.today(), replaces: this.replacedBy(), same: this.holds({ date: { date: dateFacts(start).date }, status, renting, signed: renting ? signed : "" }, planned), checklist: planned };
  }

  planMove(wanted) {
    const plan = this.previewMove(wanted);
    if (!plan.ok) return plan;
    if (plan.same) { for (const role of ["move", "sign"]) this.doubt(role, false); return { ok: true, unchanged: true, overdue: plan.overdue, ...this.receipt() }; }
    const same = !plan.replaces.length;
    this.move = plan.move;
    this.tasks = [...plan.checklist.map((task) => ({ ...task, done: same && !!this.tasks.find((one) => one.id === task.id)?.done })), ...this.tasks.filter((task) => !task.id.startsWith("plan-"))];
    this.changed();
    return { ok: true, move: { ...this.move }, overdue: plan.overdue, ...this.receipt() };
  }

  /** Marks the day of the move or of signing that the list was made from as in question, or as settled. The list itself, its days and its version stay. */
  doubt(role, on) {
    const old = this.move?.doubt || [], day = role === "move" ? this.move?.date?.date : this.move?.signed;
    if (!day || old.includes(role) === on) return;
    const { doubt, ...move } = this.move, next = on ? [...old, role] : old.filter((one) => one !== role);
    this.move = { ...move, ...(next.length ? { doubt: next } : null) };
    this.save();
  }

  /** Whether the list was made from just these inputs and still holds each of their tasks, so that nothing would change. */
  holds(move, planned) {
    const key = (one) => one && [one.date.date, one.status, one.renting, one.signed || ""].join(), ids = (tasks) => tasks.filter((task) => task.id.startsWith("plan-")).map((task) => task.id).join();
    return key(move) === key(this.move) && ids(planned) === ids(this.tasks);
  }

  /** The moving tasks already on the list, which a new plan replaces, with the days they were made from. */
  replacedBy() {
    const old = this.current().filter((task) => task.id.startsWith("plan-"));
    return old.map((task) => `${task.text}${task.due ? `, by ${task.due.label}${countedFrom(task)}` : ""}`);
  }

  /** The lease report. Its 30 days run from the day of signing, never from the move, so it has a date only when that day is known. */
  leaseTask(signed = "") {
    const start = parseDate(signed);
    const last = start === null ? null : lastDay(start, MOVE.leaseReport.days);
    if (!last) return taskOf("plan-lease-report", MOVE.leaseReport, null);
    const { date, label, moved, movedDate } = last;
    const off = moved ? ` Day ${MOVE.leaseReport.days} is ${moved}, a day off, so the last day moves to the next working day.` : "";
    return { ...taskOf("plan-lease-report", MOVE.leaseReport, { date, label }), late: Date.parse(date) < this.today(), days: MOVE.leaseReport.days, moved, movedDate, signed: dateFacts(start), note: `Counted from the day you signed, ${dateFacts(start).label}, not from the move.${off} ${MOVE.leaseReport.bring}` };
  }

  /** The moving tasks. The report hangs on the moving day, the lease report on the day of signing, the stamp on the day of the report. */
  moveTasks(status, renting, start, signed = "", far = false) {
    const last = lastDay(start, MOVE[status].days);
    if (!last) return [];
    const { date, label, moved, movedDate } = last;
    const report = { ...taskOf("plan-report", MOVE[status], { date, label }), days: MOVE[status].days, moved, movedDate, from: dateFacts(start) };
    if (moved) {
      report.note = `Day ${MOVE[status].days} is ${moved}, ${/^S/.test(moved) ? "a weekend day" : "a public holiday"}, so the law moves the last day to the next working day. ${report.note}`;
      report.more.push({ ...SOURCES.lastday });
    }
    // The guide of the Ministry of Justice: a foreign resident's late report is taken by the immigration office only.
    report.late = Date.parse(date) < this.today();
    if (MOVE[status].lateTask && report.late) Object.assign(report, { text: MOVE[status].lateTask, note: MOVE[status].lateBring, more: [...report.more, { ...SOURCES.late }] });
    return [report, ...(renting ? [far ? { ...taskOf("plan-lease-report", MOVE.leaseReport, null), when: FAR_LEASE, far } : this.leaseTask(signed), taskOf("plan-lease", MOVE.lease, null)] : [])];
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
    return { ok: true, count: this.tasks.length, move: this.move, items: this.current().map(taskLine) };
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
    return { version: this.version, move: this.move ? { ...this.move } : null, checklist: this.current() };
  }

  changed() {
    this.version += 1;
    this.save();
  }

  save() {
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
