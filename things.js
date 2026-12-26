// Which things a text names. A price is given only when every word that stands with the thing is known not to matter,
// or is part of the name of the city's own row. Any other word leaves the rows to choose from.
import { FEES, ITEMS } from "./data.js";
import { ITEMS_ES } from "./spanish.js";

export const tidy = (text) => String(text ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Without accents, so that "colchon" and "colchón" are one word. Hangul stays whole. */
export const fold = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
export const isHangul = (word) => /\p{Script=Hangul}/u.test(word);
export const namesOf = (item) => [...item.words, ...(ITEMS_ES[item.id]?.words || [])];
export const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, 한: 1, 하나: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 네: 4, 넷: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };

const set = (text) => new Set(text.split(" "));
/** Words that end the phrase a thing stands in. */
const STOP = set("a an the my our your his her their this that these those some any i we you it is are was were be to of for from in on at with without and or but how do does can could should what where when which much fee price cost costs throw throwing throws put putting get getting rid dispose disposing disposal discard discarding dump recycle recycling remove take away out old have has got need want wants there about please if so also now un una unos unas el la los las mi mis tu su sus este esta ese esa que como donde cuanto cuesta cuestan vale tirar tiro tirare tengo de del para por con sin en y o a al se me lo es son hay quiero puedo desechar botar reciclar tarifa precio favor hoy manana ya antes cuando tambien pero no ni si esta estan");
/** Words that leave the kind of thing as it is. */
const PLAIN = set("just only old new used broken dead empty small big large leftover household home apartment person people seat seats seater single double twin leather wooden wood black white brown red blue green grey gray beige kitchen dining office study living room bathroom wide high long tall cm m meter meters metre metres clear heavy very nice cheap ikea dead entire whole tier tiers viejo vieja viejos viejas usado usada usados usadas roto rota rotos rotas grande pequeno pequena persona personas plaza plazas individual doble cuero madera blanco blanca negro negra comedor cocina oficina anyang korean picture household wall mounted damaged torn dirty ugly spare extra");
const CHILD = /^(?:child|children|childs|kid|kids|baby|babys|toddler|toddlers|infant|son|sons|daughter|daughters|nino|ninos|nina|ninas|bebe|bebes|infantil|infantiles|hijo|hija|hijos)$|아이|아기|유아|어린이|애기|아동|아들|딸/;
const K_PLAIN = /^(?:아니|아뇨|아니요|낡은|오래된|고장난|고장|헌|새|큰|작은|대형|소형|빈|가죽|원목|나무|목재|철제|사무용|사무실|학생용|주방|거실|흰색|검은색|갈색|하얀|검은|우리|저희|제|내|저|집|우리집|안양|안양시|안양에서|평촌|범계|인덕원|만안구|동안구|혹시|지금|그|이|저런|그럼|다|쓴|안|쓰는|안쓰는|쓰던|버릴|무거운|깨진|부서진|망가진|남은|반쯤|[한두세네]|다섯|여섯|\d+)$|^\d+(?:인용|인|단|개|대|cm|m|센티|미터)$|^[일이삼사오]인용$|^(?:싱글|더블)$/;
const K_TAIL = /^(?:들|을|를|이|가|은|는|도|의|와|과|랑|이랑|하고|이나|나|에|만|까지|부터|로|으로|요|예요|이에요|인데|이고|그리고|버리|버려|버릴|수수료|값|가격|요금|폐기|처리|배출|얼마|한|두|세|네|\d+|개|대|좀|하나|세트|낡은)*$/;
/** Sizes and kinds the city's table does not name. */
const KIND = /^(?:queen|king|super|folding|electric|gaming|퀸|킹|슈퍼싱글|접이식|전동|전기)/;
/** What can follow a thing's name in English or Korean without making it another thing: a "toilet seat" is no toilet. */
const AFTER = set("died picked removal price costs disposal pickup collection sticker label stickers labels today tomorrow asap thanks pls plz total each only thrown trash garbage waste bulky tall inch inches one ones broke broken shattered is was then now gone free w wide big go goes going gets that thats which who near until while because its has cost costs");
const K_AFTER = /^(?:유료|몇|업라이트|그랜드|전자$|성인|어른|통째|통으로|분해|딱지|폐가전|포함|버|처리|폐기|배출|내놓|내다|내버|수거|얼마|가격|값|비용|수수료|요금|스티커|어떻|어디|언제|하나|둘|셋|\d|한|두|세|네|다섯|큰|작은|좀|지금|오늘|내일|같은|등|및|그리고|무료|공짜|안양|이거|이걸|어케|싱글|더블|[일이삼사오]인|돈|은|는|요$|그냥|혹시|신청|안 ?쓰|안$|각각|종량제|음쓰|폐지|모은|높이|어른|직접|실내기|일반|넣|[일이삼사오육칠][단]|딱|이사|미리|갈|모양|껍질|껍데기|라벨|테이프|분리|재활용|음식물|양문|폭|바퀴|스티카|묶|어찌|멀쩡|정상|부품|빼|떼|씻|말려|헹|들어|넣|신청|있|없|고장|깨|망가|부서|무상|신고|때문|사이즈|총|전부|모두|다 |다$|총|대형|짜리|방문|필요|때)/;
const BRANDLESS = set("milk juice soymilk metal steel few several many just only inch other desk table floor standing portable cordless pizza delivery moving parcel shipping soda beer wine soju juice soy orange coca cola pepsi samsung lg hp dell apple android gaming office aa aaa lithium alkaline rechargeable chicken pork beef fish egg clam oyster banana apple winter summer kids child children men women school sports christmas butane camping insecticide mosquito hair bug spray wall leftover instant drip stand ceiling usb smart dishwasher robot stick upright handheld mobile cell home laser inkjet color colour photo");
const DETERMINER = set("a an the my this that these those one some any empty old used dead broken beer drink drinks beverage food tin soda cola soup tuna metal aluminium aluminum mi un una");
/** English words that are mostly no thing: "What can I", "book a pickup". */
const DOUBTFUL = set("can book iron pet milk");
/** One word for two kinds that leave the house in different ways. */
const EITHER = { bottle: ["pet-bottle", "glass-bottle"], bottles: ["pet-bottle", "glass-bottle"], botella: ["pet-bottle", "glass-bottle"], botellas: ["pet-bottle", "glass-bottle"], 병: ["pet-bottle", "glass-bottle"], glass: ["glass-bottle", "broken-glass"], vidrio: ["glass-bottle", "broken-glass"], 유리: ["glass-bottle", "broken-glass"], 아이스박스: ["styrofoam", "plastic cooler"], "ice box": ["styrofoam", "plastic cooler"] };
export const BROKEN = /\b(?:broken?|broke|shattered|smashed|cracked|rot[oa]s?)\b|깨진|깨졌|깨뜨|조각/;

const NAMES = new Map();
for (const item of ITEMS) for (const word of [...namesOf(item), fold(tidy(item.en)), item.ko, ITEMS_ES[item.id] ? fold(tidy(ITEMS_ES[item.id].name)) : ""]) {
  const name = isHangul(word) ? word.replace(/[ ·]/g, "") : word;
  if (name && !NAMES.has(name)) NAMES.set(name, { id: item.id, fee: FEES.find((fee) => fee.words.includes(word)) || null, name });
}
const K_NAMES = [...NAMES.keys()].filter(isHangul).sort((a, b) => b.length - a.length);
const cuts = (word) => [word, word.replace(/(?<=..)s$/, ""), word.replace(/(?<=..)es$/, "")];
const named = (words) => { for (const i of [0, 1, 2]) for (const only of [false, true]) { const hit = NAMES.get(words.map((word, at) => (only && at < words.length - 1 ? word : cuts(word)[i])).join(" ")); if (hit) return hit; } return null; };

const PAIRS = [["toilet", "child's potty"], ["bicycle", "tricycle"], ["bed with mattress", "crib"], ["desk", "child's desk set"], ["bed with mattress", "bed frame without mattress"], ["bed with mattress", "mattress"], ["dining table", "table glass or broken glass"]];
/** The rows with a like name: the ones a doubtful name can mean. */
/** "책상의자" is a name of the chair and says nothing of the desk. */
const CHAIRS = /^(?:책상|식탁)의자$/;
const like = (a, b) => !CHAIRS.test(a) && !CHAIRS.test(b) && (isHangul(a) ? isHangul(b) && a.length > 1 && b.length > 1 && (a.includes(b) || b.includes(a)) : ` ${a} `.includes(` ${b} `) || ` ${b} `.includes(` ${a} `));
const alike = (fee) => [fee, ...FEES.filter((one) => one !== fee && (PAIRS.some((pair) => pair.includes(one.en) && pair.includes(fee.en)) || one.words.some((a) => fee.words.some((b) => like(a, b)))))].slice(0, 6);
const FOR_CHILDREN = /child|crib|tricycle|baby|stroller|car seat/;

/** Kinds the city's row covers with "모든규격", all sizes: a folding chair is a chair and costs the same. */
const ANY_KIND = { chair: /^(?:회전|접이식|접는|플라스틱|철제|사무|사무용|사무실|컴퓨터|학생|학생용|일반|회의용?|folding|swivel|plastic|metal|office|plegable|giratoria|plastico|metalica|oficina)$/, bicycle: /^(?:성인|성인용|어른|접이식|접는|일반|산악|로드|folding|mountain|road|adult|plegable|adulto)$/ };
export const kindOf = (word, things) => things.some((one) => ANY_KIND[one.fee?.lines[0].en]?.test(word));
/** The rows to choose from when a later message changes the thing. */
export const doubtful = (fee) => ({ sure: false, lines: alike(FEES.find((one) => one.en === fee.en)) });
/** The city's rows for a thing: { sure } with its own rows, or { sure: false } with the rows to choose from. */
function priced({ fee, rest, phrase }) {
  if (!fee) return null;
  const own = new Set(fold(tidy([...fee.words, fee.en, fee.es, ...fee.rows.flat()].join(" "))).split(" "));
  const doubt = rest.filter((word) => !own.has(word) && !ANY_KIND[fee.en]?.test(word) && !(CHILD.test(word) && FOR_CHILDREN.test(fee.en)));
  const seats = /(\d+|one|two|three|four|five|six|seven|eight|dos|tres|cuatro|cinco|seis)[ -]?(?:인용|인|seat|seater|person|people|plazas?|personas?)(?![a-z])/.exec(phrase)?.[1], size = /(\d+(?: \d+)?) ?(cm|센티|m)(?![a-z])/.exec(phrase);
  const outside = (fee.most && seats && (Number(seats) || NUMBERS[seats]) > fee.most) || (fee.least && size && Number(size[1].replace(" ", ".")) * (size[2] === "m" ? 100 : 1) < fee.least);
  return doubt.length || outside ? { sure: false, lines: alike(fee) } : { sure: true, lines: [fee] };
}

function latin(text, spanish) {
  const words = [...text.matchAll(/[a-z0-9]+/g)].map((match) => ({ word: match[0], from: match.index, to: match.index + match[0].length }));
  const joined = (i) => i > 0 && /^(?:[ -]+|['’])$/.test(text.slice(words[i - 1].to, words[i].from));
  const found = [];
  for (let i = 0; i < words.length; i++) {
    let hit = null, size = 0;
    for (let n = Math.min(4, words.length - i); n > 0 && !hit; n--) {
      if (words.slice(i + 1, i + n).some((_, k) => !joined(i + 1 + k))) continue;
      const list = words.slice(i, i + n).map((one) => one.word);
      hit = n === 1 && (/\d/.test(list[0]) || (DOUBTFUL.has(list[0]) && words.length > 1 && !(joined(i) && DETERMINER.has(words[i - 1].word)))) ? null : named(list); size = n;
    }
    if (!hit) continue;
    found.push({ ...hit, first: i, last: i + size - 1, rest: [], said: words.slice(i, i + size).map((one) => one.word).join(" ") });
    i += size - 1;
  }
  // Names that touch are one thing: a "desk fan" is a fan, a "sofá cama" is a sofa of a kind.
  for (let i = found.length - 1; i > 0; i--) {
    const [a, b] = [found[i - 1], found[i]];
    if (a.last + 1 !== b.first || !joined(b.first)) continue;
    const [head, other] = spanish ? [a, b] : [b, a];
    found.splice(i - 1, 2, { ...head, compound: head.compound || (!head.fee && !!other.fee && !BRANDLESS.has(other.said)), first: a.first, last: b.last, rest: [...head.rest, ...other.rest, ...other.said.split(" ").filter((word) => !PLAIN.has(word))], said: `${a.said} ${b.said}` });
  }
  return found.map((one) => {
    const rest = [...one.rest], after = spanish || !ITEMS.some((item) => item.words.includes(one.name)); let count = null, from = one.first, to = one.last, vague = false;
    for (let i = one.first; joined(i) && one.first - i < 6; i--) {
      const { word } = words[i - 1];
      if (word === "s") continue;
      if ((Number(word) || NUMBERS[word]) && /^(?:seat|seater|person|people|plazas?|personas?|inch|cm|m|kg)$/.test(words[i].word)) { from = i - 1; continue; }
      if (Number(word) || NUMBERS[word]) { count ??= Number(word) || NUMBERS[word]; from = i - 1; continue; }
      if (CHILD.test(word)) { rest.push(word); from = i - 1; continue; }
      if (STOP.has(word) && !PLAIN.has(word)) break;
      from = i - 1; if (!PLAIN.has(word) && !/^\d/.test(word)) rest.push(word);
    }
    for (let i = one.last + 1; i < words.length && joined(i) && i - one.last < 6; i++) {
      const { word } = words[i], next = words[i + 1]?.word || "";
      if (word === "seat" && i === one.last + 1) { vague = true; break; }
      if (PLAIN.has(word) || /^\d/.test(word)) { to = i; continue; }
      if (/^(?:for|para|de|of|made|con|with|sin|without)$/.test(word)) {
        const more = words.slice(i + 1, i + 5).map((each) => each.word);
        const kid = more.slice(0, 3).find((each) => CHILD.test(each)); if (kid) rest.push(kid);
        if (/^(?:con|with|sin|without)$/.test(word) && more.slice(0, 2).some((each) => ["mattress", "colchon", "motor"].includes(each))) rest.push(/^(?:sin|without)$/.test(word) ? word : more[0]);
        if (/^(?:de|made)$/.test(word)) { const noun = word === "made" ? more[1] : next; if (noun && !STOP.has(noun) && !PLAIN.has(noun) && !/\d/.test(noun) && !NUMBERS[noun]) rest.push(noun); }
        const whom = more.find((each) => !/^(?:a|an|the|my|our|un|una|mi|el|la)$/.test(each)) || "";
        if (/^(?:for|para)$/.test(word) && !kid && whom && !STOP.has(whom) && !PLAIN.has(whom) && !AFTER.has(whom) && !NUMBERS[whom] && !/^\d|^(?:free|recycling|two|pick|bulky|waste)/.test(whom)) vague = true;
        if (/^\d/.test(next) || NUMBERS[next]) { to = i + 2; }
        break;
      }
      if (KIND.test(word)) { rest.push(word); break; }
      if (STOP.has(word) || AFTER.has(word) || NUMBERS[word]) break;
      if (!after) { vague = true; break; }
      rest.push(word); to = i;
    }
    const begin = words[from].from, end = words[Math.min(to, words.length - 1)].to;
    // For a thing without a row an unknown noun before it makes another thing: a flower pot, toilet paper.
    if (one.compound || !one.fee && !after && rest.slice(one.rest.length).some((word) => !/(?:ed|ing|y|ish|en)$|^\d/.test(word) && !BRANDLESS.has(word))) vague = true;
    return { ...one, rest, vague, count, from: begin, to: end, phrase: text.slice(begin, end) };
  });
}

function korean(text) {
  const words = [...text.matchAll(/[가-힣a-z0-9]+/g)].map((match) => ({ word: match[0], from: match.index, to: match.index + match[0].length }));
  const joined = (i) => i > 0 && i < words.length && text.slice(words[i - 1].to, words[i].from) === " ";
  const found = [];
  for (let i = 0; i < words.length; i++) {
    let hit = null;
    for (let n = Math.min(3, words.length - i); n > 0; n--) {
      if (words.slice(i + 1, i + n).some((_, k) => !joined(i + 1 + k))) continue;
      const solid = words.slice(i, i + n).map((one) => one.word).join(""), before = solid.length - words[i + n - 1].word.length;
      // "책상의자" is a chair. "책상 의자" with a space can be a list of two, unless one single thing is counted: "식탁 의자 한 개".
      const single = /^(?:하나|(?:한|1) ?(?:개|짝)?$|[한1]개)/.test(words[i + n]?.word || "");
      const name = K_NAMES.find((one) => { if (n > 1 && !single && CHAIRS.test(one)) return false; const at = solid.lastIndexOf(one); return at >= 0 && (n === 1 || at === 0) && at < words[i].word.length && at + one.length > before && (one.length > 1 || (at === 0 && K_TAIL.test(solid.slice(1)))); });
      if (name && (!hit || name.length > hit.name.length)) hit = { ...NAMES.get(name), n, at: solid.lastIndexOf(name), solid };
    }
    // "받침대" holds "침대" and is another word.
    if (!hit || (hit.at === 1 && !/^(?:돌|헌|새|큰|흙|물|내|제|이|그|빈)/.test(hit.solid))) continue;
    const { n, at, solid, ...one } = hit, tail = solid.slice(at + one.name.length), rest = [];
    if (at && !K_PLAIN.test(solid.slice(0, at))) rest.push(solid.slice(0, at));
    if (!K_TAIL.test(tail) && !/^(?:이|가|를|을|은|는|도|랑|이랑|와|과|에|로|으로|예|이에|인데|버|요|들|하고|처리|배출|수거|폐기|수수료|얼마|깨|한테)/.test(tail)) rest.push(tail);
    let from = i;
    for (let k = i; joined(k) && i - k < 3; k--) {
      const { word } = words[k - 1];
      if (/(?:하고|이랑|랑|와|과)$/.test(word)) break;
      // "1인용 소파 2인용 매트리스": the name before the size is a thing of its own.
      if (k < i && K_NAMES.includes(word)) break;
      if (CHILD.test(word) || /^(?:돌|석재|대리석|전동|전기)/.test(word)) rest.push(word);
      else if (!K_PLAIN.test(word)) { if (!/(?:[은는이가을를에서로도의과와고요랑]|한|된|든|던|린|진|난|인|온|산|짜리|때|거나|면)$/.test(word)) rest.push(word); else if (joined(k - 1) && (CHILD.test(words[k - 2].word) || /^(?:돌|석재|대리석)/.test(words[k - 2].word))) rest.push(words[k - 2].word); break; }
      from = k - 1;
    }
    const next = `${words[i + n]?.word || ""}${joined(i + n + 1) ? words[i + n + 1].word : ""}`, number = /^(\d{1,3}|다섯|여섯|일곱|여덟|아홉|열|한|두|세|네)(?:대|개)/.exec(`${tail.replace(/^[을를이가은는도]/, "")}${joined(i + n) ? next : ""}`)?.[1] || (from < i && words.slice(from, i).map((each) => each.word).find((each) => Number(each) || NUMBERS[each]));
    const after = !tail && joined(i + n) ? words[i + n].word : "", vague = !!after && !K_AFTER.test(after) && !(one.id === "pet-bottle" && /^뚜껑(?!만)/.test(after)) && !(one.id === "cardboard" && /^(?:송장|테이프)/.test(after) && /떼|제거/.test(text)) && !KIND.test(after) && !K_PLAIN.test(after) && !K_NAMES.some((name) => name.length > 1 && after.startsWith(name));
    if (KIND.test(after)) rest.push(after);
    // "플라스틱 의자" is a chair: a material before a name is no thing of its own.
    const before = found.at(-1);
    if (before && !before.tail && before.last === i - 1 && joined(i) && ["plastic-container", "glass-bottle", "broken-glass", "scrap-metal", "mirror", "other-bulky"].includes(before.id) && /^(?:플라스틱|유리|나무|목재|고철|철사|자전거)$/.test(before.said)) { found.pop(); rest.push(before.said); }
    // "택배 상자": two words for the one thing.
    else if (before && !before.tail && before.last === i - 1 && joined(i) && before.id === one.id && !before.fee && !one.fee) found.pop();
    // "소파 쿠션", "피아노 의자": two bare names side by side are a list or one thing. The first is asked about.
    else if (before && !before.tail && before.last === i - 1 && joined(i)) { before.vague = true; if (one.fee) rest.push(before.said); }
    found.push({ ...one, tail, last: i + n - 1, vague, said: one.name, rest, count: Number(number) || NUMBERS[number] || null, from: words[from].from, to: words[i + n - 1].to, phrase: text.slice(words[from].from, words[joined(i + n) && K_PLAIN.test(words[i + n].word) ? i + n : i + n - 1].to) });
    i += n - 1;
  }
  return found;
}

// ---- One rule for steps, prices and bookings: only the whole thing, which is still there and which the message wants to be rid of.
/** What follows a thing that is rejected, stays, is gone or went to somebody else. Read up to the end of its clause. */
const GONE_KO = /^(?:들)?(?:을|를|은|는|이|가|도|만)? ?(?:말고|말구|빼고|빼 ?줘|빼(?=$|[ ,.])|제외|아니고|아니라)|^(?:들)?(?:을|를|은|는|이|가|도|만)? ?(?:[가-힣]{0,6} ){0,2}?(?:됐(?:고|어|다|습)|필요 ?없|안 ?버(?!려지)|버리지 ?(?:않|말)|(?:이미|벌써|어제|그제|아까|다|떼서|깨져서)? ?(?:이미 |벌써 )?버렸(?!으면|을)|버린 ?(?:상태|지|뒤)|팔았|팔고|팔 ?거|주기로|줬(?!으)|드렸|가져갔|쓰기로|계속 ?쓰|그냥 ?쓰|놔두|냅두|둘 ?거|남기|남겨)/;
/** "버리려다 그냥 쓰기로", "버리려고 했는데 친구가 가져갔어요": the wish of its clause was given up. */
const GAVE_UP_KO = /^(?:을|를|은|는|이|가|도)? ?버리(?:려다|려고 ?(?:했|하)|기로 ?했)[^.?!]{0,16}(?:쓰기로|그냥 ?쓰|안 ?버|가져갔|팔았|줬|말기로|취소)/;
const GONE_LEAD = /(?:\b(?:not|forget(?: about)?|skip|except|instead of|keep(?:ing)?|sold|gave away|(?:already|have|has|i|we) (?:threw|thrown|sold|dumped)(?: out| away)?)|(?:^|[^a-z])no(?= )(?! (?:quiero|puedo|tengo|se|necesito|me))|\b(?:ya (?:tire|vendi)|vendi|olvida|me quedo(?: con)?))(?: (?:the|my|a|an|that|this|our|el|la|los|las|mi|un|una))?(?: [a-z0-9-]+){0,2} ?$/;
const GONE_TAIL = /^s? (?:is|are|was|were)? ?(?:already |now )?(?:gone|sold|staying|thrown (?:out|away))\b|^s? (?:ya no|se queda)\b/;
/** "Legs of a sofa", "의자 바퀴", "세탁기 호스": a part, a cover or a thing made for it is another thing. */
const PART_KO = /^(?:용(?= )|(?:이?랑|하고|와|과) ?(?:모양(?:이)? ?)?비슷|(?:의)? ?(?:다리|바퀴|날개|호스|선반|안장|커버|덮개|코드|전선|손잡이|문짝|문 ?(?:한|두|만|하나)|클리너|세제|리모컨|필터|헤드|등받이|팔걸이|받침)(?!\S*(?:포함|달린|있는)| ?(?:달린|있는|딸린|까지|포함|붙)))/, PART_ONLY_KO = /^(?:의)? ?(?:서랍|유리|뚜껑|쿠션|방석|솜|천)(?:[가-힣]{0,2})? ?(?:만|따로|하나만|하나 ?버)/;
const PART_EN = /\b(?:legs?|wheels?|drawers?|doors?|handles?|covers?|cushions?|lid|shelf|shelves|hose|cord|cable|blades?|saddle|seat|armrests?|cleaner|remote(?: control)?|filter)(?: only)? (?:of|from|off) (?:the|a|an|my|our) (?:[a-z-]+ )?$/, PART_ES = /(?:^|[^a-z])(?:patas?|ruedas?|cajon(?:es)?|puertas?|asas?|fundas?|cojin(?:es)?|tapa|estantes?|manguera|cable|aspas?|sillin|mando|filtro) (?:del|de la|de mi|de un|de una|de) (?:[a-z]+ )?$/;
const WHOLE_THING = /통째|통으로|전체|붙어 ?있|까지 ?다|멀쩡|\bwhole\b|\bentero\b/;
/** Where the name itself stands: "유아용책상세트" is written with spaces too, and words before it are no part of it. */
function whereSaid(plain, one) {
  const korean = /[가-힣]/.test(one.said), hit = korean && new RegExp([...one.said].map((letter) => letter.replace(/[^가-힣a-z0-9]/g, "\\$&")).join(" ?")).exec(plain.slice(one.from));
  const from = hit ? one.from + hit.index : Math.max(plain.indexOf(one.said, one.from), one.from);
  return { from, to: korean ? from + (hit ? hit[0].length : one.said.length) : one.to };
}
/** "바퀴만 떼서 버리면": only the piece is to go. */
const PIECE_KO = /^(?:의)? ?(?:모터|문짝|문|날개|호스|선반|서랍|다리|바퀴|뚜껑|유리|상판) ?만 ?(?:떼서|떼어|빼서|분리해서|따로)? ?버(?:리|려|릴)/;
/** "" for a thing the message wants to be rid of as a whole, "gone" for one it rejects or no longer has, "part" for a piece of one. */
export function fateOf(plain, one) {
  const spot = whereSaid(plain, one), at = spot.from, lead = plain.slice(0, at), clause = lead.slice(Math.max(...[".", "?", "!", ";", ",", "\n"].map((mark) => lead.lastIndexOf(mark))) + 1), tail = plain.slice(spot.to).split(/[.?!;\n]/)[0];
  // The cap of a bottle is part of its own entry.
  if (one.id === "pet-bottle" && /^ ?뚜껑(?!만)/.test(tail)) return "";
  if (PIECE_KO.test(tail)) return "part";
  // "냉장고 문짝은 떼서 버렸고": the part is gone, the thing is still there and no longer whole.
  if (/^(?:의)? ?(?:모터|부품|기판|냉각기|컴프레서|드럼|문짝|문|날개|호스|선반|서랍|다리|바퀴|뚜껑|유리)\S{0,3} ?[^.?!]{0,8}(?:빼|뺐|떼|뗐|뗀|버렸|버린|팔았|없)/.test(tail)) return "";
  if (GONE_KO.test(tail) || GAVE_UP_KO.test(tail) || GONE_TAIL.test(tail) || GONE_LEAD.test(clause)) return "gone";
  if (!WHOLE_THING.test(plain) && (PART_KO.test(tail) || PART_ONLY_KO.test(tail) || PART_EN.test(lead) || PART_ES.test(lead))) return "part";
  return "";
}
/** Said to be absent or to stay: "no printer", "프린터가 없어요", "phones in a drawer". */
function absent(text, one) {
  const lead = text.slice(0, one.from), tail = text.slice(one.to);
  return /\b(?:no|without(?: an?)?|sin(?: un[ao]?)?|not (?:the|my|a)|(?:n['’]t|dont|not|no) (?:have|own|tengo|tenemos)(?: (?:an?|any|un|una))?|keep(?:ing)? (?:the|my))\s*$/.test(lead) || /^\s*(?:[이가은는도을를]?\s*(?:없|말고|아니))/.test(tail);
}
const inside = (text, one) => /\b(?:in|inside|under|behind|on) (?:an?|the|my|our)\s*$/.test(text.slice(0, one.from));

const PAPER = ["cardboard", "newspaper"];
const SOILED = /기름|양념|치즈|소스|국물|음식(?:물)?(?:이|가)? ?묻|더러|\b(?:greas\w*|oily|oil|cheese|sauce|food[- ]stained|soiled|dirty)\b|\b(?:grasa|aceite|sucia|manchada)\b/;
const plainOf = (text) => fold(String(text ?? "").toLowerCase()).replace(/쇼파/g, "소파").replace(/(싱글|더블|퀸|킹) ?매트(?!리스|랑|하고|와)/g, "$1 매트리스");
/** Names a thing the same way in a message and in what a later one says of it. */
export const keyOf = (one) => `${one.id} ${one.fee?.lines[0].en || ""}`;
/** The things a text rejects or no longer has ("gone"), and those it names only a part of ("part"). */
export function setAside(text, spanish = null) {
  const plain = plainOf(text), es = spanish ?? /[¿¡ñ]|\b(?:como|cuanto|tirar|tiro|el|la|un|una|mi|de)\b/.test(plain), all = [...latin(plain, es), ...korean(plain)];
  const keys = (fate) => all.filter((one) => fateOf(plain, one) === fate).map((one) => `${one.id} ${one.fee?.en || ""}`);
  return { gone: keys("gone"), part: keys("part") };
}
/** The words of a text that stand outside the things it names. */
export function wordsBeside(text, spanish = null) {
  const plain = readable(text), es = spanish ?? /[¿¡ñ]|\b(?:como|cuanto|tirar|tiro|el|la|un|una|mi|de)\b/.test(plain); let left = plain;
  for (const one of [...latin(plain, es), ...korean(plain)].sort((a, b) => b.from - a.from)) { const { from, to } = whereSaid(plain, one); left = `${left.slice(0, from)} ${"\u0001".repeat(Math.max(1, to - from - 1))}${left.slice(to)}`; }
  return [...left.matchAll(/[\p{L}\p{N}\u0001]+(?:['’][\p{L}]+)?/gu)].map((match) => match[0].replace(/^\u0001+/, "").replace(/\u0001+$/, "")).filter(Boolean);
}
/** The glass on a table has a row of its own at the city, and the same row holds for broken glass. */
export const GLASS_TOP = /(?:깨진 ?|깨져버린 ?)?유리 ?식탁 ?(?:의 ?)?상판|(?:깨진 ?)?식탁 ?유리 ?상판|깨진 ?(?:식탁 ?유리|유리 ?상판)/g;
/** "부품 안 뺐는데", "분해 안 했어요", "no parts missing": the thing is said to be whole. */
const WHOLE_SAID = /(?:부품|모터|냉각기|컴프레서|문짝)(?:은|는|도|을|를|이|가)? ?(?:하나도 |전혀 |아직 )?(?:안 ?(?:뺐|뺀|빼|뗐|뗀|떼|빠졌|빠진)|(?:빼|떼|빠지)지 ?(?:않|안))[가-힣]*|(?:분해|훼손|파손)(?:은|는|도|를)? ?(?:안 ?(?:했|한|됐|된|되)|(?:하|되)지 ?않|없)[가-힣]*|\b(?:no|without(?: any)?) (?:missing parts|parts missing|damage)\b|\bnot (?:damaged|dismantled|disassembled|taken apart)\b|\bnothing (?:is )?missing\b/giu;
export const withoutWhole = (text) => String(text).replace(WHOLE_SAID, (hit) => " ".repeat(hit.length));
/** A message in the one spelling all names are looked for in. */
const readable = (text) => fold(withoutWhole(text ?? "").toLowerCase()).replace(/쇼파/g, "소파").replace(/어프라이트/g, "업라이트").replace(GLASS_TOP, "식탁유리").replace(/옷걸이 ?행거|행거 ?옷걸이/g, "행거").replace(/(?<![가-힣])작은 ?가전/g, "소형가전").replace(/(싱글|더블|퀸|킹) ?매트(?!리스|랑|하고|와)/g, "$1 매트리스").replace(/(?<![가-힣])(안방|작은방|큰방|화장실)? ?방문(?=(?:을|이|도)? ?(?:버리|버려|버릴|폐기|떼|떼어|하나|한 ?짝|두 ?짝))/g, (hit) => hit.slice(0, -2) + "문짝").replace(/[일이삼사오육]인(?=용|[ ]?소파)/g, (hit) => `${"일이삼사오육".indexOf(hit[0]) + 1}인`);
/** The things a text names, in its order. Each: id, fee (with sure or the rows to choose from), either (two kinds under one word), count. */
export function mentions(text, spanish = null) {
  const plain = readable(text);
  const es = spanish ?? /[¿¡ñ]|\b(?:como|cuanto|tirar|tiro|el|la|un|una|mi|de)\b/.test(plain);
  let all = [...latin(plain, es), ...korean(plain)].filter((one) => !absent(plain, one)).sort((a, b) => a.from - b.from);
  // The rest of a part's name is no thing of its own: the "drawer" of a desk, the "glass" of a shelf.
  const fates = all.map((one) => fateOf(plain, one)), parts = all.filter((_, i) => fates[i] === "part");
  all = all.filter((one, i) => !fates[i] && !parts.some((part) => one !== part && !/^용/.test(plain.slice(plain.indexOf(part.said, part.from) + part.said.length)) && (one.from >= part.to ? one.from - part.to < 8 && !/(?:고|랑|와|과|,)/.test(plain.slice(part.to, one.from)) : part.from - one.to < 12 && /\b(?:of|from|off|de|del)\b/.test(plain.slice(one.to, part.from)))));
  if (all.some((one) => !inside(plain, one))) all = all.filter((one) => !inside(plain, one));
  // The "껍데기" of a washing machine is its case, not a shell.
  if (all.some((one) => /appliance|^tv$/.test(one.id))) all = all.filter((one) => one.said !== "껍데기");
  // The glass of "a door with glass" is no bottle.
  if (all.some((one) => /문짝|door/.test(one.said))) all = all.filter((one) => !["glass-bottle", "broken-glass"].includes(one.id));
  // Paper or a box with food or oil on it is no clean paper, whatever the word for it.
  if (all.some((one) => one.id === "soiled-paper") || (SOILED.test(plain) && all.some((one) => PAPER.includes(one.id)))) {
    const first = all.find((one) => one.id === "soiled-paper" || PAPER.includes(one.id));
    all = all.filter((one) => one === first || !["soiled-paper", ...PAPER].includes(one.id)).map((one) => (one === first ? { ...one, id: "soiled-paper", vague: false, fee: null } : one));
  }
  return all.map((one) => {
    const broken = BROKEN.test(plain) && one.id === "glass-bottle", either = !broken && !one.rest.length ? EITHER[one.said] || null : null;
    return { id: broken ? "broken-glass" : one.id, said: one.said, phrase: one.phrase, count: one.count, either, vague: !!one.vague, fee: broken ? null : priced(one.vague || (one.said === "frame" && /\b(?:bed|mattress)\b/.test(plain)) ? { ...one, rest: [...one.rest, "part"] } : one), from: one.from, to: one.to };
  });
}
