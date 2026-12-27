// Puts the page's own English sentences into Chinese or Vietnamese, sentence by sentence and by key. Nothing is translated here: what has no
// entry in tongue-texts.js stays in English, with its days. A pressed button is read back as the English sentence that it stands for.
import { TEXTS } from "./tongue-texts.js";

const PLACE = { "zh-Hans": 1, "zh-Hant": 2, vi: 3 }, CODES = Object.keys(PLACE);
const DATE = "(?:Mon|Tues?|Wed(?:nes)?|Thu(?:rs)?|Fri|Sat(?:ur)?|Sun)(?:day)?, [A-Z][a-z]+ \\d{1,2}, \\d{4}";
const SLOT = { day: DATE, "last day": DATE, year: "\\d{4}", "year before": "\\d{4}", n: "\\d+", version: "\\d+" };
const WEEK = { zh: "日一二三四五六", vi: ["chủ nhật", "thứ hai", "thứ ba", "thứ tư", "thứ năm", "thứ sáu", "thứ bảy"] };
/** "Sunday, December 20, 2026" as the reader writes a day. */
function dayIn(label, tongue) {
  const time = new Date(`${label.replace(/^\w+, /, "")} UTC`), [year, month, date, week] = [time.getUTCFullYear(), time.getUTCMonth() + 1, time.getUTCDate(), time.getUTCDay()];
  return tongue === "vi" ? `${WEEK.vi[week]}, ngày ${date} tháng ${month} năm ${year}` : `${year}年${month}月${date}日（星期${WEEK.zh[week]}）`;
}
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const compiled = new Map();
/** The patterns of one group of keys, the longest sentence first. */
function patterns(texts, groups) {
  const store = compiled.get(texts) || compiled.set(texts, new Map()).get(texts);
  if (!store.has(groups)) store.set(groups, Object.entries(texts).filter(([key]) => groups.includes(key[0])).sort((a, b) => b[1][0].length - a[1][0].length).map(([key, [english]]) => {
    const slots = [], source = english.split(/(\{[^}]+\})/).map((part) => { if (!/^\{/.test(part)) return escaped(part); slots.push(part.slice(1, -1)); return `(${SLOT[slots.at(-1)] || "[^\\n]+?"})`; }).join("") + (/\}$/.test(english) && !SLOT[slots.at(-1)] ? "$" : "");
    // A row of the list carries the same sentence without its full stop.
    return { key, slots, source: source.replace(/\\\.$/, "(?:\\.|$)"), open: /[.?!:*]\s*$/.test(english) ? "" : "(\\.(?=\\s|$))?", ends: /\w$/.test(english), begins: /^\w/.test(english) };
  }));
  return store.get(groups);
}
/** Fragments that mean something only inside a sentence or as the whole of a label. */
const INNER = /^(?:A\.ask\.|H\.(?:citizen|foreigner|overseas|renting|notRenting)$)/;
function filled(one, match, tongue, texts, depth) {
  let text = texts[one.key][PLACE[tongue]]; if (!text) return null;
  one.slots.forEach((slot, i) => { const value = match[i + 1]; text = text.replace(`{${slot}}`, () => (SLOT[slot] === DATE ? dayIn(value, tongue) : SLOT[slot] ? value : parts(value, tongue, texts, depth))); });
  return text;
}
/** What stands in {what}, {task} or {status}: a list of our own fragments, each looked up on its own. */
function parts(value, tongue, texts, depth) {
  const key = Object.keys(texts).find((one) => texts[one][0] === value); if (key && texts[key][PLACE[tongue]]) return texts[key][PLACE[tongue]];
  if (value.includes(", and ")) return value.split(", and ").map((one) => parts(one, tongue, texts, depth)).join(texts["A.ask.and"]?.[PLACE[tongue]] || ", and ");
  return into(value, tongue, "ABCDEFGHIJK", texts, depth + 1);
}
/** One text of the page in the reader's language. `groups`: whose sentences may stand in it. `depth`: a sentence inside another one has marks of its own for what is done. */
export function into(text, tongue, groups = "ABCDEFGHIJK", texts = TEXTS, depth = 0) {
  if (!PLACE[tongue] || !text) return text;
  // "Made for: Moving day: …; You are …; Contract date of the lease: …": three lines of the window in one.
  if (text.startsWith("Made for: ") && texts["K.clear.madeFor"]?.[PLACE[tongue]]) return texts["K.clear.madeFor"][PLACE[tongue]] + text.slice(10).split("; ").map((one) => into(one, tongue, groups, texts)).join(tongue === "vi" ? "; " : "；");
  const [begin, end] = [0, 1].map((one) => String.fromCharCode(0xe000 + 2 * depth + one)), marked = new RegExp(`${begin}(\\d+)${end}`, "g"), kept = [], keep = (value) => `${begin}${kept.push(value) - 1}${end}`;
  const whole = Object.keys(texts).find((key) => texts[key][0].trim() === text.trim() && groups.includes(key[0])); if (whole && texts[whole][PLACE[tongue]]) return texts[whole][PLACE[tongue]];
  let left = text;
  for (const one of patterns(texts, groups)) {
    if (INNER.test(one.key) || /^[IJ]/.test(one.key)) continue;
    left = left.replace(new RegExp(`${one.begins ? "(?<![\\w])" : ""}${one.source}${one.open}${one.ends ? "(?!\\w)" : ""}`, "gm"), (...match) => {
      const value = filled(one, match, tongue, texts, depth); if (value === null) return match[0];
      return keep(value + (one.open && match[one.slots.length + 1] ? (tongue === "vi" ? "." : "。") : ""));
    });
  }
  if (texts["C.sources"]?.[PLACE[tongue]]) left = left.replace(/^Source:/gm, () => keep(texts["C.sources"][PLACE[tongue]]));
  while (left.includes(begin)) left = left.replace(marked, (all, at) => kept[at]);
  // A weekday is written small inside a Vietnamese sentence and large where one begins.
  if (tongue === "vi") left = left.replace(/(^|[.!?:]\s+|\n)(chủ nhật|thứ (?:hai|ba|tư|năm|sáu|bảy))(?=, ngày)/g, (all, lead, day) => (/:\s+$/.test(lead) ? all : lead + day[0].toUpperCase() + day.slice(1)));
  return tongue === "vi" ? left : left.replace(/([。！？：]) +(?=[^\s\x00-\x7f*])/g, "$1");
}

/** One text by its key, or the English one. */
export const textOf = (key, tongue, texts = TEXTS) => texts[key][PLACE[tongue] || 0] || texts[key][0];

/** Puts every text of a drawn part of the page into the reader's language. Korean words and links to the sources stay. */
export function dress(root, tongue) {
  if (!PLACE[tongue] || !root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found = []; while (walker.nextNode()) if (!walker.currentNode.parentElement.closest("[lang=ko]")) found.push(walker.currentNode);
  for (const node of found) { const own = into(node.data, tongue); if (own !== node.data) node.data = own; }
}
/** The sentences of buttons that were shown, and what each stands for. */
const spoken = new Map();
export const buttonIn = (sentence, tongue, texts = TEXTS) => { if (!PLACE[tongue]) return sentence; const said = into(sentence, tongue, "B", texts); if (said !== sentence) spoken.set(said.trim(), sentence); return said; };
/** The day in a sentence of ours as the English label, when its weekday fits it: "" for any other wording. */
function labelOf(own, tongue) {
  const [, y, m, d] = tongue === "vi" ? (([all, day, month, year]) => [all, year, month, day])(/ngày (\d+) tháng (\d+) năm (\d+)/.exec(own) || []) : /(\d+)年(\d+)月(\d+)日/.exec(own) || []; if (!y) return "";
  const time = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d))), label = `${time.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })}, ${time.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}`;
  return dayIn(label, tongue).toLowerCase() === own.toLowerCase() ? label : "";
}
const SAYS = ["B.say.move", "B.say.sign"];
/** The English sentence of a pressed button, or "". One with a day is read by its fixed words, so that it holds after a reload as well. */
export function buttonOf(text) {
  const typed = text.trim(); if (spoken.has(typed)) return spoken.get(typed);
  const key = Object.keys(TEXTS).find((one) => /^B\.(?:status|home|town|fine|notSigned)/.test(one) && TEXTS[one].slice(1).includes(typed)); if (key) return TEXTS[key][0];
  if (/[\p{Script=Han}]|ngày \d/u.test(typed)) for (const tongue of CODES) for (const keys of [[SAYS[0]], [SAYS[1]], SAYS]) {
    if (keys.some((one) => !TEXTS[one][PLACE[tongue]])) continue;
    const match = new RegExp(`^${keys.map((one) => TEXTS[one][PLACE[tongue]].split("{day}").map(escaped).join("(.+?)")).join("\\s*")}$`, "u").exec(typed), labels = match?.slice(1).map((day) => labelOf(day, tongue)) || [];
    if (labels.length === keys.length && labels.every(Boolean)) return keys.map((one, i) => TEXTS[one][0].replace("{day}", labels[i])).join(" ");
  }
  return "";
}

const TRADITIONAL = /^zh\b.*\b(?:TW|HK|MO|Hant)\b/i;
/** "zh-Hans" or "zh-Hant": traditional when the reader types it or the browser asks for it. */
export const chineseOf = (typed = false, wanted = globalThis.navigator?.languages || []) => (typed || [...wanted].some((one) => TRADITIONAL.test(one)) ? "zh-Hant" : "zh-Hans");
export const isTongue = (code) => CODES.includes(code);
