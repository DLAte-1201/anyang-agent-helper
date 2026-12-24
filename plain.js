// Writes the tools' facts as a finished answer, with no model. The page uses it when the model's own reply is empty or cut off.

import { SOURCES } from "./data.js";

const list = (lines) => lines.map((line, i) => `${i + 1}. ${line}`).join("\n");
const stop = (text) => (/[.!?…]["”)]?$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);
const koreanDate = ({ date }) => { const [year, month, day] = date.split("-").map(Number); return `${year}년 ${month}월 ${day}일(${"일월화수목금토"[new Date(`${date}T00:00:00Z`).getUTCDay()]})`; };

const KOREAN_TASKS = {
  citizen: "새 동네 행정복지센터나 정부24에서 전입신고를 하세요. 센터에 갈 때는 본인 신분증과 세대주의 신분증, 도장을 가져가세요.",
  foreigner: "행정복지센터, 시청 또는 출입국·외국인관서에 새 주소를 신고하세요. 외국인등록증을 가져가세요.",
  lease: "임대차계약서에 확정일자를 받으세요. 계약서 원본과 600원이 필요합니다. 마지막 날까지 미루지 말고 전입신고를 할 때 함께 받으세요.",
};
const KOREAN_REFUSAL = {
  item: "이 사이트에는 그 품목의 정보가 없습니다. 안양시 콜센터 031-8045-7000에 물어보세요.",
  moveDate: "그 날짜로는 계획을 만들지 못했습니다. 이사하는 날을 연도까지 알려 주세요.",
  status: "대한민국 국민인지 등록외국인인지, 그리고 세를 들어 사는지 알려 주세요.",
  home: "새 집에 세를 들어 사는지 알려 주세요.",
};
const ENGLISH_REFUSAL = {
  moveDate: "I could not plan that date. Please tell me the day you move in, with the year.",
  status: "Please tell me whether you are a Korean citizen or a registered foreign resident, and whether you are renting.",
  home: "Please tell me whether you are renting the new home.",
};

function waste(item, ko) {
  if (!ko) return [`**${item.en}**: ${stop(item.way.en)}`, list(item.steps.map(stop)), item.not || "", item.tip || "", `Source: ${item.source.url}`].filter(Boolean).join("\n\n");
  const call = { pickup: "무상 방문 수거는 1599-0903 또는 15990903.or.kr에서 예약하세요.", bulky: "안양시 대형폐기물 페이지에서 신청하고 수수료를 내세요. 수거는 화요일부터 금요일까지입니다." }[item.wayId] || "";
  return [`**${item.ko}**의 배출 방법은 ${item.way.ko}입니다.`, `안양시 안내: “${item.city}”`, call, `출처: ${item.source.url}`].filter(Boolean).join("\n\n");
}

function route({ rides, change, note }, ko) {
  const lines = rides.map((ride) => (ko
    ? `${ride.line}호선을 타고 ${ride.from.ko}역에서 ${ride.to.ko}역까지 ${ride.stops}개 역을 가세요.`
    : `Take Line ${ride.line} from ${ride.from.en} to ${ride.to.en}, ${ride.direction}: ${ride.stops} ${ride.stops === 1 ? "stop" : "stops"}.`));
  const via = change ? (ko ? `${change.ko}역에서 갈아타세요.` : `Change at ${change.en}.`) : "";
  return [list(lines), via, ko ? "이 사이트에는 열차 시간이 없습니다. 출발 전에 지도 앱을 확인하세요." : note].filter(Boolean).join("\n\n");
}

function checklist(result, ko) {
  if (!result.checklist.length) return ko ? "체크리스트가 비어 있습니다." : "Your checklist is empty.";
  const lines = result.checklist.map((task) => {
    const planned = task.id === "plan-lease" ? "lease" : task.id === "plan-report" ? result.move?.status : "";
    if (ko) return `${planned ? KOREAN_TASKS[planned] : stop(task.text)}${task.due ? ` 기한은 ${koreanDate(task.due)}까지입니다.` : ""}`;
    return [stop(task.text), task.due ? `Do it by ${task.due.label}.` : "", task.note ? (planned ? `What to bring: ${stop(task.note)}` : stop(task.note)) : ""].filter(Boolean).join(" ");
  });
  const late = result.overdue ? (ko ? "신고 기한이 이미 지났습니다. 되도록 빨리 신고하세요." : "The deadline has already passed, so report as soon as you can.") : "";
  return [ko ? "페이지의 체크리스트입니다." : "This is on your checklist on the page:", list(lines), late].filter(Boolean).join("\n\n");
}

function rules({ rules: { citizen, foreigner, lease } }, ko) {
  const sources = [...new Set([citizen, foreigner, lease].map((rule) => rule.source.url))].join("\n");
  if (ko) return [list([`대한민국 국민은 전입한 날부터 ${citizen.days}일 안에 신고합니다. ${KOREAN_TASKS.citizen}`, `등록외국인은 전입한 날부터 ${foreigner.days}일 안에 신고합니다. ${KOREAN_TASKS.foreigner}`, `세를 들어 산다면 ${KOREAN_TASKS.lease}`]), `출처:\n${sources}`].join("\n\n");
  return [list([`Korean citizens have ${citizen.days} days from the move. ${stop(citizen.task)} Bring: ${citizen.bring}`, `Registered foreign residents have ${foreigner.days} days from the move. ${stop(foreigner.task)} Bring: ${foreigner.bring}`, `If you rent: ${stop(lease.task)} Bring: ${lease.bring}`]), `Sources:\n${sources}`].join("\n\n");
}

function about(result, ko) {
  if (ko) return "안양에서 물건을 버리는 방법, 안양의 1호선·4호선 이용, 이사 신고와 체크리스트를 도와드립니다. 수거 예약, 수수료 납부, 신고 접수는 할 수 없습니다. 안양시 공식 사이트가 아닙니다. 다른 문의는 안양시 콜센터 031-8045-7000으로 하세요.";
  const city = result.phones[0];
  return `I can help with ${result.helpsWith.join("; ")}.\n\nI cannot ${result.cannot.join("; ")}. ${result.note} For anything else, call the ${city.name}: ${city.number}.`;
}

function one({ status, result }, ko) {
  if (status === "cancelled") return ko ? "아무것도 바뀌지 않았습니다." : "Nothing was changed.";
  if (status === "unknown") return ko ? "처리되었는지 확인하지 못했습니다. 페이지의 체크리스트를 확인해 주세요." : "I could not confirm that. Please look at the checklist on the page.";
  if (!result) return "";
  if (result.ok === false) return ko ? KOREAN_REFUSAL[result.field] || "요청을 처리하지 못했습니다. 아무것도 바뀌지 않았습니다." : ENGLISH_REFUSAL[result.field] || stop(result.reason);
  if (result.matches) return waste(result.matches[0], ko);
  if (result.rides) return route(result, ko);
  if (result.removed) return ko ? "체크리스트를 모두 지웠습니다." : "Your checklist was deleted.";
  if (result.rules) return result.checklist.length ? `${checklist(result, ko)}\n\n${rules(result, ko)}` : rules(result, ko);
  if (result.checklist) return checklist(result, ko);
  return result.helpsWith ? about(result, ko) : "";
}

/** One finished text for all the facts of a turn, or "" when there is nothing to say. */
export function plainAnswer(facts, ko = false) {
  // Reading the list comes before changing it. After a change, only the last change counts.
  const changes = facts.filter((fact) => ["cancelled", "unknown"].includes(fact.status) || (fact.result?.checklist && !fact.result.rules));
  const last = changes.at(-1);
  const kept = last ? facts.filter((fact) => fact === last || fact.result?.matches || fact.result?.rides || fact.result?.field === "item") : facts;
  const refused = kept.filter((fact) => fact.result?.ok === false && fact.result.field !== "item");
  const useful = refused.length ? kept.filter((fact) => !fact.result?.rules && (!refused.includes(fact) || fact === refused.at(-1))) : kept;
  return [...new Set(useful.map((fact) => one(fact, ko)).filter(Boolean))].join("\n\n");
}

// ---- Small repairs to an answer the model did write.

const HOSTS = new Set(Object.values(SOURCES).map((source) => new URL(source.url).host));
const isOfficial = (url) => { try { return HOSTS.has(new URL(url).host); } catch { return false; } };

/** Where the JSON that starts at `from` ends, or -1 when it never closes. */
function jsonEnd(text, from) {
  let depth = 0, quoted = false;
  for (let i = from; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === "{" || c === "[") depth++;
    else if ((c === "}" || c === "]") && --depth === 0) return i + 1;
  }
  return -1;
}

/** Raw data becomes the official links it holds, or nothing. */
function dropJson(text) {
  const start = /\{\s*(?:"|\})|\[\s*[{"]/g;
  let out = "", at = 0, found = false;
  for (let match; (match = start.exec(text)); ) {
    const end = jsonEnd(text, match.index);
    // Data that was cut off runs to the end of the text.
    const stop = end < 0 ? text.length : end;
    const links = [...new Set(text.slice(match.index, stop).match(/https:\/\/[^\s"\\<>]+/g) || [])].filter(isOfficial);
    out += text.slice(at, match.index) + links.join(" ");
    at = start.lastIndex = stop;
    found = true;
  }
  if (!found) return text;
  // A label or a code fence with nothing left in it goes too.
  return (out + text.slice(at)).replace(/```\w*\s*```/g, "").split("\n")
    .filter((line, i, all) => !/^[\s>*_-]*(?:\d+\.\s*)?[*_]*(?:sources?|links?|official links?|출처|링크)[*_]*\s*[:：][\s*_`]*$/i.test(line) || /^\s*(?:[-*]\s*)?\S*https:/.test(all.slice(i + 1).find((next) => next.trim()) || ""))
    .join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

const MONTH = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const WEEKDAY = "(?:Mon(?:day)?|Tue(?:s(?:day)?)?|Wed(?:nesday)?|Thu(?:rs(?:day)?)?|Fri(?:day)?|Sat(?:urday)?|Sun(?:day)?)";
const BAG = "(?:도시\\s?가방|시티\\s?백|종량제\\s?봉투)";
const PARTICLE = { 은: "는", 이: "가", 을: "를", 과: "와", 으로: "로" };

/** An answer as the visitor should see it: no raw data, ordinary spaces, dates as on the page, and the bag's real Korean name. */
export function cleanAnswer(text) {
  return dropJson(text)
    .replace(/[\u00a0\u2000-\u200a\u202f\u205f]/g, " ")
    .replace(new RegExp(`\\b(${MONTH}) (\\d{1,2}),? (20\\d\\d)\\b`, "g"), "$1 $2, $3")
    .replace(new RegExp(`\\b(${WEEKDAY}) (?=${MONTH} \\d)`, "g"), "$1, ")
    // "봉투" ends in a vowel and "가방" does not, so the particle after it changes too.
    .replace(new RegExp(`${BAG}(?:\\s?\\(${BAG}\\))?(으로|[은이을과](?![가-힣]))?`, "g"), (all, particle) => (/가방|백/.test(all) ? `종량제봉투${PARTICLE[particle] || ""}` : all));
}
