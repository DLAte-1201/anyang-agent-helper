// Writes the tools' facts as a finished answer, with no model. The page uses it when the model's own reply is empty or cut off.

import { SOURCES } from "./data.js";

const list = (lines) => lines.map((line, i) => `${i + 1}. ${line}`).join("\n");
const stop = (text) => (/[.!?…]["”)]?$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);
const koreanDate = ({ date }) => { const [year, month, day] = date.split("-").map(Number); return `${year}년 ${month}월 ${day}일(${"일월화수목금토"[new Date(`${date}T00:00:00Z`).getUTCDay()]})`; };

const PROOF = "그 집에 산다는 것을 보여 주는 서류(임대차계약서, 공공요금 영수증, 숙소제공확인서 등)";
const KOREAN_TASKS = {
  citizen: "새 동네 행정복지센터나 정부24에서 전입신고를 하세요. 센터에 갈 때는 본인 신분증과 함께 전입하는 사람의 신분증을 가져가세요. 배우자, 부모, 자녀는 본인 신분증만 있으면 됩니다. 신고서에는 신고인이, 세대주가 따로 있으면 세대주도 서명하거나 도장을 찍습니다. 안양시 안내에는 아직 세대주 신분증과 도장을 가져오라고 되어 있으니, 세대주가 함께 못 가면 먼저 031-8045-7000에 물어보세요. 정부24에서는 간편인증이나 공동인증서로 로그인합니다. 수수료는 없습니다.",
  foreigner: `새 주소의 행정복지센터나 시청, 또는 관할 출입국·외국인관서에 새 주소를 신고하세요. 외국인등록증, 여권, ${PROOF}를 가져가세요. 수수료는 없습니다. 국내거소신고증(F-4)을 가진 외국국적동포는 기한이 15일이 아니라 14일입니다.`,
  overseas: `새 거소의 행정복지센터나 시청, 또는 관할 출입국·외국인관서에 국내거소 이전을 신고하세요. 국내거소신고증, 여권, ${PROOF}를 가져가세요. 수수료는 없습니다.`,
  leaseReport: "보증금이 6천만 원을 넘거나 월세가 30만 원을 넘으면 계약한 날부터 30일 안에 주택임대차신고를 하세요. 임대인과 임차인이 함께 하는 신고이고, 서명한 계약서를 첨부하면 한 사람만 해도 됩니다. 그 집의 행정복지센터나 rtms.molit.go.kr에서 합니다. 계약서를 첨부하면 확정일자가 자동으로 나옵니다. 금액이 그대로인 갱신 계약은 신고하지 않습니다.",
  lease: "늦어도 전입신고를 하는 날까지 임대차계약서에 확정일자를 받으세요. 임대차신고로 이미 받았다면 다시 받지 않아도 됩니다. 임대인과 임차인이 서명하거나 도장을 찍은 계약서 원본이 필요합니다. 수수료는 600원이고, 계약서가 4장을 넘으면 초과 4장마다 100원을 더 냅니다. 집이 경매되면 나중에 생긴 채권보다 보증금을 먼저 받을 수 있습니다. 먼저 생긴 채권보다 앞서지는 않으며, 보증금 전액을 보장하지도 않습니다. 이 효력은 이사와 전입신고를 모두 마친 다음 날부터 생깁니다(그때까지 확정일자를 받은 경우).",
};
const KOREAN_REFUSAL = {
  item: "이 사이트에는 그 품목의 정보가 없습니다. 안양시 콜센터 031-8045-7000에 물어보세요.",
  moveDate: "그 날짜로는 계획을 만들지 못했습니다. 이사하는 날을 연도까지 알려 주세요.",
  status: "대한민국 국민인지 등록외국인인지, 국내거소신고를 한 외국국적동포(F-4)인지 알려 주세요.",
  statusAndHome: "대한민국 국민인지, 등록외국인인지, 국내거소신고를 한 외국국적동포(F-4)인지, 그리고 세를 들어 사는지 알려 주세요.",
  home: "새 집에 세를 들어 사는지 알려 주세요.",
};
const ENGLISH_REFUSAL = {
  moveDate: "I could not plan that date. Please tell me the day you move in, with the year.",
  status: "Please tell me whether you are a Korean citizen, a registered foreign resident, or a Korean with a foreign nationality and an F-4 card.",
  statusAndHome: "Please tell me whether you are a Korean citizen, a registered foreign resident, or a Korean with a foreign nationality and an F-4 card, and whether you are renting.",
  home: "Please tell me whether you are renting the new home.",
};

function waste(item, ko) {
  if (!ko) return [item.en === item.way.en ? `**${item.en}**` : `**${item.en}**: ${stop(item.way.en)}`, list(item.steps.map(stop)), item.not || "", item.tip || "", sourcesOf([item.source, ...(item.more || [])], ko)].filter(Boolean).join("\n\n");
  return [`**${item.ko}**의 배출 방법은 ${item.way.ko}입니다.`, item.koSteps ? list(item.koSteps) : `안양시 안내: “${item.city}”`, sourcesOf([item.source, ...(item.more || [])], ko)].filter(Boolean).join("\n\n");
}

function route({ rides, change, note }, ko) {
  const lines = rides.map((ride) => (ko
    ? `${ride.line}호선을 타고 ${ride.from.ko}역에서 ${ride.to.ko}역까지 ${ride.stops}개 역을 가세요.`
    : `Take Line ${ride.line} from ${ride.from.en} to ${ride.to.en}, ${ride.direction}: ${ride.stops} ${ride.stops === 1 ? "stop" : "stops"}.`));
  const via = change ? (ko ? `${change.ko}역에서 갈아타세요.` : `Change at ${change.en}.`) : "";
  return [list(lines), via, ko ? "이 사이트에는 열차 시간이 없습니다. 출발 전에 지도 앱을 확인하세요." : note].filter(Boolean).join("\n\n");
}

function sourcesOf(sources, ko) {
  const urls = [...new Set(sources.filter(Boolean).map((source) => source.url))];
  return urls.length ? `${ko ? "출처" : urls.length > 1 ? "Sources" : "Source"}:${urls.length > 1 ? "\n" : " "}${urls.join("\n")}` : "";
}

const sourcesFor = (one) => [one.source, ...(one.more || [])];
const TASK = { "plan-lease": "lease", "plan-lease-report": "leaseReport" };

function checklist(result, ko, only = false) {
  if (!result.checklist.length) return ko ? "체크리스트가 비어 있습니다." : "Your checklist is empty.";
  const lines = result.checklist.map((task) => {
    const planned = TASK[task.id] || (task.id === "plan-report" ? result.move?.status : "");
    if (ko) return [planned ? KOREAN_TASKS[planned] : stop(task.text), task.due ? `기한은 ${koreanDate(task.due)}까지입니다.` : "", task.movedDate ? `${task.days}일째인 ${koreanDate({ date: task.movedDate })}이 쉬는 날이라 법에 따라 다음 근무일로 넘어갑니다.` : ""].filter(Boolean).join(" ");
    return [stop(task.text), task.due ? `Do it by ${task.due.label}.` : task.when ? stop(task.when) : "", task.note ? stop(task.note) : ""].filter(Boolean).join(" ");
  });
  const late = result.overdue ? (ko ? "신고 기한이 이미 지났습니다. 되도록 빨리 신고하세요." : "The deadline has already passed, so report as soon as you can.") : "";
  return [only ? (ko ? "해야 할 일은 다음과 같습니다." : "This is what the rules ask of you:") : ko ? "페이지의 체크리스트입니다." : "This is on your checklist on the page:", list(lines), late, sourcesOf(result.checklist.flatMap(sourcesFor), ko)].filter(Boolean).join("\n\n");
}

/** The rules for the visitor's own case, or for every case when they have not said which it is. */
function rules({ rules: { citizen, foreigner, overseas, leaseReport, lease } }, ko, words) {
  const status = words?.status, rents = words?.home !== "owns";
  const use = [(!status || status === "citizen") && citizen, (!status || status === "foreigner") && foreigner, status === "overseas" && overseas, rents && leaseReport, rents && lease];
  const pick = (lines) => list(lines.filter((_, i) => use[i]));
  const sources = sourcesOf(use.filter(Boolean).flatMap(sourcesFor), ko);
  const moved = ko ? "마지막 날이 토요일, 일요일, 공휴일이면 다음 근무일까지입니다." : "A last day that falls on a Saturday, a Sunday or a public holiday moves to the next working day.";
  if (ko) return [pick([`대한민국 국민은 전입한 날부터 ${citizen.days}일 안에 신고합니다. ${KOREAN_TASKS.citizen}`, `등록외국인은 전입한 날부터 ${foreigner.days}일 안에 신고합니다. ${KOREAN_TASKS.foreigner}`, `국내거소신고를 한 외국국적동포는 거소를 옮긴 날부터 ${overseas.days}일 안에 신고합니다. ${KOREAN_TASKS.overseas}`, `세를 들어 산다면: ${KOREAN_TASKS.leaseReport}`, `세를 들어 산다면: ${KOREAN_TASKS.lease}`]), moved, sources].join("\n\n");
  const say = (who, rule) => `${who} have ${rule.days} days from the move. ${stop(rule.task)} ${stop(rule.bring)}`;
  const rent = (rule) => `If you rent: ${stop(rule.task)} ${stop(rule.when)} ${stop(rule.bring)}`;
  return [pick([say("Korean citizens", citizen), say("Registered foreign residents", foreigner), say("Koreans with a foreign nationality and a domestic residence card", overseas), rent(leaseReport), rent(lease)]), moved, sources].join("\n\n");
}

function about(result, ko) {
  if (ko) return "안양에서 물건을 버리는 방법, 안양과 바로 옆 군포 금정역까지 8개 역의 1호선·4호선 이용, 이사 신고와 체크리스트를 도와드립니다. 수거 예약, 수수료 납부, 신고 접수는 할 수 없습니다. 안양시 공식 사이트가 아닙니다. 다른 문의는 안양시 콜센터 031-8045-7000으로 하세요.";
  const city = result.phones[0];
  return `I can help with ${result.helpsWith.join("; ")}.\n\nI cannot ${result.cannot.join("; ")}. ${result.note} For anything else, call the ${city.name}: ${city.number}.`;
}

function one({ status, result }, ko, words) {
  if (status === "cancelled") return ko ? "아무것도 바뀌지 않았습니다." : "Nothing was changed.";
  if (status === "unknown") return ko ? "처리되었는지 확인하지 못했습니다. 페이지의 체크리스트를 확인해 주세요." : "I could not confirm that. Please look at the checklist on the page.";
  if (!result) return "";
  if (result.field === "declined" || result.field === "kept") return [ko ? "체크리스트는 바꾸지 않았습니다." : "I left your checklist as it was.", result.preview ? checklist(result.preview, ko, true) : ""].filter(Boolean).join("\n\n");
  if (result.field === "item" && result.asked) return ko ? `“${result.asked}”: ${KOREAN_REFUSAL.item}` : `**${result.asked}**: ${stop(result.reason.replace(/ Call this again now.*$/, ""))}`;
  if (result.field === "city") return ko ? `이 사이트는 안양시 규정만 알고 있는데 ${result.city} 이야기를 하셨습니다. 쓰레기 배출 규정과 담당 기관은 도시마다 다릅니다. 그 도시의 시청이나 구청에 묻거나, 전국 정부민원 안내 110에 전화하세요. 집이 안양에 있으면 그렇게 알려 주세요.` : result.reason;
  if (result.ok === false) return ko ? KOREAN_REFUSAL[result.field] || "요청을 처리하지 못했습니다. 아무것도 바뀌지 않았습니다." : ENGLISH_REFUSAL[result.field] || stop(result.reason);
  if (result.matches) return waste(result.matches[0], ko);
  if (result.rides) return route(result, ko);
  if (result.removed) return ko ? "체크리스트를 모두 지웠습니다." : "Your checklist was deleted.";
  if (result.rules) {
    const list = /\blist\b|check ?list|목록|리스트/i.test(words?.last || ""), law = !list || /report|rule|deadline|how (?:long|many)|stamp|lease|registr|신고|확정|기한/i.test(words.last);
    return [list || (result.checklist.length && !words) ? checklist(result, ko) : "", law && result.yourCase ? checklist(result.yourCase, ko, true) : law ? rules(result, ko, words) : ""].filter(Boolean).join("\n\n");
  }
  if (result.checklist) return checklist(result, ko);
  return result.helpsWith ? about(result, ko) : "";
}

/** One finished text for all the facts of a turn, or "" when there is nothing to say. */
export function plainAnswer(facts, ko = false, words = null) {
  // Reading the list comes before changing it. After a change, only the last change counts.
  const changes = facts.filter((fact) => ["cancelled", "unknown"].includes(fact.status) || (fact.result?.checklist && !fact.result.rules));
  const last = changes.at(-1);
  const kept = last ? facts.filter((fact) => fact === last || fact.result?.matches || fact.result?.rides || ["item", "city"].includes(fact.result?.field)) : facts;
  const refused = kept.filter((fact) => fact.result?.ok === false && !["item", "city"].includes(fact.result.field));
  const useful = refused.length ? kept.filter((fact) => !fact.result?.rules && (!refused.includes(fact) || fact === refused.at(-1))) : kept;
  return [...new Set(useful.map((fact) => one(fact, ko, words)).filter(Boolean))].join("\n\n");
}

// ---- What the model may add in its own words.

const COMMON = new Set("yes no you your can the and for are this that with from have has will need needs should must what where when which here there their them they then than into onto also both each every more most only just very after before while because these those would could does done make made take takes goes going gone get gets put puts use uses using follow steps step below how old new right please want own first next one two not anyang thing things item items count counts".split(" "));
const stem = (word) => word.replace(/(?:ing|ed|es|s|e|ly)$/, "");
const wordsOf = (text) => (text.toLowerCase().match(/[a-z]{3,}/g) || []).map(stem);
/** Figures a visitor could act on: two digits or more, or one with a unit. */
const figures = (text) => [...text.matchAll(/(?<![\w-])(\d{2,}|\d(?= ?(?:won\b|days?\b|weeks?\b|hours?\b|minutes?\b|items?\b|stops?\b|%|[일개원주층])))/g)].map((match) => match[1]);

/** What is still missing when the visitor asked for a moving plan and none was made, or "". */
export function stillNeeded(words, ko) {
  if (!words?.wantsPlan || words.city || !/\bmov(?:e|ing)\b|이사|전입/i.test(words.recent)) return "";
  const day = words.dates.length || /\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b|\bweek|요일|다음 ?주/i.test(words.all);
  const missing = [!day && (ko ? "이사하는 날" : "the day you move in"), !words.status && (ko ? "대한민국 국민인지, 등록외국인인지, 국내거소신고를 한 외국국적동포(F-4)인지" : "whether you are a Korean citizen, a registered foreign resident, or a Korean with a foreign nationality and an F-4 card"), !words.home && (ko ? "세를 들어 사는지" : "whether you are renting")].filter(Boolean);
  return missing.length ? (ko ? `체크리스트를 만들려면 알려 주세요: ${missing.join(", ")}.` : `To put this on your checklist, please tell me ${missing.join(", and ")}.`) : "";
}

/** Whether every figure and link of a text stands in the facts or in the visitor's words. */
export function onlyKnownFigures(text, known) {
  const have = new Set(known.match(/\d+/g) || []);
  return figures(text.replace(/^\s*\d+[.)] /gm, "")).every((one) => have.has(one)) && (text.match(/https?:\/\/[^\s<>)"']+/g) || []).every((url) => known.includes(url.replace(/[.,;:]+$/, "")));
}

/** The model's first sentence, when it is short and each of its words stands in the facts or in the visitor's question. Otherwise "". */
export function leadOf(text, known) {
  const first = /^[^\n]+?[.!](?=\s|$)/.exec(text.replace(/[*_`#]/g, "").trim())?.[0] || "";
  if (/[^\x00-\x7f]/.test(first.replace(/\([^)]*\)|[‑–’“”]/g, "")) || first.length < 20 || first.length > 90 || /https?:|:$/.test(first)) return "";
  const have = new Set([...wordsOf(known), ...[...COMMON].map(stem)]);
  return wordsOf(first).every((word) => have.has(word)) && onlyKnownFigures(first, known) ? first : "";
}

const ASKS_US = /\b(?:can|could|will|would) you\b[^.?!]*\b(?:book|pay|file|submit|apply|order|arrange|call|report|register)\b|\b(?:book|pay|file|submit|arrange|order)\b[^.?!]*\bfor me\b|(?:예약|신청|신고|납부|결제|접수)\s?(?:좀 |대신 )?(?:해\s?(?:줘|주|줄)|대신)/i;
/** Said first when the visitor asks the helper to act outside this page. */
export const cannotAct = (question, ko) => (!ASKS_US.test(question) ? "" : ko ? "이 사이트는 예약, 수수료 납부, 신고를 대신할 수 없습니다. 직접 하는 방법은 다음과 같습니다." : "This site cannot book, pay or file anything for you. Here is how to do it yourself.");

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
