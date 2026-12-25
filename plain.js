// Writes the tools' facts as a finished answer, with no model. The page uses it when the model's own reply is empty or cut off.

import { ITEMS, NO_FACTS, PHONES, SOURCES, TOPICS } from "./data.js";
import { ITEMS_ES, TASKS_ES, WAYS_ES } from "./spanish.js";

/** "en", "ko" or "es". Any other language gets the English facts. */
const codeOf = (lang) => (lang === true ? "ko" : ["ko", "es"].includes(lang) ? lang : "en");
const pick = (lang, en, ko, es) => ({ en, ko, es })[lang];

const list = (lines) => lines.map((line, i) => `${i + 1}. ${line}`).join("\n");
const stop = (text) => (/[.!?…]["”)]?$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);
const koreanDate = ({ date }) => { const [year, month, day] = date.split("-").map(Number); return `${year}년 ${month}월 ${day}일(${"일월화수목금토"[new Date(`${date}T00:00:00Z`).getUTCDay()]})`; };

const MONTHS_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"], DAYS_ES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const spanishDate = ({ date }) => { const [year, month, day] = date.split("-").map(Number); return `${DAYS_ES[new Date(`${date}T00:00:00Z`).getUTCDay()]}, ${day} de ${MONTHS_ES[month - 1]} de ${year}`; };
const dateIn = (day, lang) => (lang === "ko" ? koreanDate(day) : lang === "es" ? spanishDate(day) : day.label);

const PROOF = "그 집에 산다는 것을 보여 주는 서류(임대차계약서, 공공요금 영수증, 숙소제공확인서 등)";
const LATE_KO = "기한이 지나면 행정복지센터가 아니라 관할 출입국·외국인관서에서만 신고를 받습니다.";
const LATE_TASK_KO = "되도록 빨리 관할 출입국·외국인관서에 새 주소를 신고하세요. 기한이 지나 행정복지센터와 시청에서는 이 신고를 받지 않습니다.";
const KOREAN_TASKS = {
  citizen: "새 동네 행정복지센터나 정부24에서 전입신고를 하세요. 센터에 갈 때는 본인 신분증과 함께 전입하는 사람의 신분증을 가져가세요. 배우자, 부모, 자녀는 본인 신분증만 있으면 됩니다. 신고서에는 신고인이, 세대주가 따로 있으면 세대주도 서명하거나 도장을 찍습니다. 안양시 안내에는 아직 세대주 신분증과 도장을 가져오라고 되어 있으니, 세대주가 함께 못 가면 먼저 031-8045-7000에 물어보세요. 정부24에서는 간편인증이나 공동인증서로 로그인합니다. 수수료는 없습니다.",
  foreigner: `새 주소의 행정복지센터나 시청, 또는 관할 출입국·외국인관서에 새 주소를 신고하세요. 외국인등록증, 여권, ${PROOF}를 가져가세요. 수수료는 없습니다. 국내거소신고증(F-4)을 가진 외국국적동포는 기한이 15일이 아니라 14일입니다. ${LATE_KO}`,
  foreignerLate: `${LATE_TASK_KO} 외국인등록증, 여권, ${PROOF}를 가져가세요.`,
  overseasLate: `${LATE_TASK_KO} 국내거소신고증, 여권, ${PROOF}를 가져가세요.`,
  overseas: `새 거소의 행정복지센터나 시청, 또는 관할 출입국·외국인관서에 국내거소 이전을 신고하세요. 국내거소신고증, 여권, ${PROOF}를 가져가세요. 수수료는 없습니다. ${LATE_KO}`,
  leaseReport: "보증금이 6천만 원을 넘거나 월세가 30만 원을 넘으면 계약한 날부터 30일 안에 주택임대차신고를 하세요. 임대인과 임차인이 함께 하는 신고이고, 서명한 계약서를 첨부하면 한 사람만 해도 됩니다. 그 집의 행정복지센터나 rtms.molit.go.kr에서 합니다. 계약서를 첨부하면 확정일자가 자동으로 나옵니다. 그 30일 안에 행정복지센터에서 전입신고를 하면서 임대차계약서나 임대차신고서를 함께 내면 임대차신고도 한 것으로 봅니다. 금액이 그대로인 갱신 계약은 신고하지 않습니다.",
  lease: "늦어도 전입신고를 하는 날까지 임대차계약서에 확정일자를 받으세요. 임대차신고로 이미 받았다면 다시 받지 않아도 됩니다. 임대인과 임차인이 서명하거나 도장을 찍은 계약서 원본이 필요합니다. 수수료는 600원이고, 계약서가 4장을 넘으면 초과 4장마다 100원을 더 냅니다. 집이 경매되면 나중에 생긴 채권보다 보증금을 먼저 받을 수 있습니다. 먼저 생긴 채권보다 앞서지는 않으며, 보증금 전액을 보장하지도 않습니다. 이 효력은 이사와 전입신고를 모두 마친 다음 날부터 생깁니다(그때까지 확정일자를 받은 경우).",
};
const REFUSED = {
  en: { moveDate: "I could not plan that date. Please tell me the day you move in, with the year.", text: "I added nothing. Please write in one message what to put on your list, in your own words.", other: "" },
  ko: { moveDate: "그 날짜로는 계획을 만들지 못했습니다. 이사하는 날을 연도까지 알려 주세요.", text: "아무것도 추가하지 않았습니다. 목록에 넣을 말을 한 메시지에 그대로 적어 주세요.", other: "요청을 처리하지 못했습니다. 아무것도 바뀌지 않았습니다." },
  es: { moveDate: "No he podido planear esa fecha. Dime el día en que te mudas, con el año.", text: "No he añadido nada. Escribe en un solo mensaje, con tus palabras, qué poner en tu lista.", other: "No se ha podido hacer. No ha cambiado nada." },
};
const DETAILS = {
  en: { moveDay: "the day you move in", status: "whether you are a Korean citizen, a registered foreign resident, or a Korean with a foreign nationality and an F-4 card", home: "whether you are renting", signed: "the day you signed the lease" },
  ko: { moveDay: "이사하는 날", status: "대한민국 국민인지, 등록외국인인지, 국내거소신고를 한 외국국적동포(F-4)인지", home: "세를 들어 사는지", signed: "계약서에 서명한 날" },
  es: { moveDay: "qué día te mudas", status: "si tienes la nacionalidad coreana, si eres residente extranjero registrado o si eres coreano con nacionalidad extranjera y tarjeta F-4", home: "si vives de alquiler", signed: "qué día firmaste el contrato" },
};
/** One short question for what the visitor has not said. */
export function askFor(missing, language) {
  const lang = codeOf(language), names = missing.map((one) => DETAILS[lang][one]).filter(Boolean);
  if (!names.length) return "";
  return pick(lang, `Please tell me ${names.join(", and ")}.`, `알려 주세요: ${names.join(", ")}.`, `Dime, por favor, ${names.join(", y ")}.`);
}
const MISSING = { statusAndHome: ["status", "home"], status: ["status"], home: ["home"], moveDay: ["moveDay"] };

const won = (price, lang) => `${price.toLocaleString("en-US")}${pick(lang, " won", "원", " wones")}`;
/** The city's own price for the thing, or "". */
export function feeText(fee, language) {
  if (!fee) return "";
  // The thing is named, so that two of them in one message do not melt into one.
  const named = fee.unclear && fee.asked && !/\d{3}|won\b|원/.test(fee.asked) ? pick(codeOf(language), `“${fee.asked}”: `, `“${fee.asked}”: `, `«${fee.asked}»: `) : "";
  if (fee.unclear) return named + pick(codeOf(language), `The city's price list has no line that surely fits this thing, so I give no price. Look at the list below or ask ${PHONES.city.number}.`, `안양시 수수료표에서 이 물건에 꼭 맞는 줄을 고를 수 없어 금액을 말씀드리지 않습니다. 아래 수수료표를 보거나 ${PHONES.city.number}에 물어보세요.`, `En la lista de precios de la ciudad no hay una línea que corresponda con seguridad a este objeto, así que no doy ningún precio. Mira la lista de abajo o pregunta al ${PHONES.city.number}.`);
  const lang = codeOf(language), size = { en: 0, ko: 1, es: 2 }[lang];
  const rows = fee.rows.map((row) => [row[size], won(row[3], lang)].filter(Boolean).join(lang === "ko" ? " " : ": "));
  return `${pick(lang, "Price on the city's list", "안양시 수수료표", "Precio en la lista de la ciudad")} (${pick(lang, "read December 25, 2026", "2026년 12월 25일 확인", "leída el 25 de diciembre de 2026")}), ${fee[lang]}: ${rows.join("; ")}.`;
}

/** The entry as data.js has it. A tool result leaves the Korean steps out to keep the model's reading short. */
const ownOf = (item) => { const entry = ITEMS.find((one) => one.id === item.id); return item.five ? { ...entry, ...entry.fromFive } : entry; };

/** Everything about one thing in the visitor's language. The page's label and the agents' answer are both drawn from this. */
export function wasteText(item, language) {
  const lang = codeOf(language), es = ITEMS_ES[item.five ? `${item.id}-five` : item.id];
  if (lang === "ko") return { name: item.ko, way: item.way.ko, steps: ownOf(item).koSteps, extra: [feeText(item.fee, lang)].filter(Boolean) };
  if (lang === "es" && es) return { name: es.name, way: WAYS_ES[item.wayId], steps: es.steps, extra: [feeText(item.fee, lang), ...(es.more || [])].filter(Boolean) };
  return { name: item.en, way: item.way.en, steps: item.steps, extra: [feeText(item.fee, "en"), item.not, item.tip].filter(Boolean) };
}

const pagesOf = (item) => [item.source, item.fee?.page, ...(item.more || [])];

function waste(item, lang) {
  const { name, way, steps, extra } = wasteText(item, lang);
  const head = lang === "ko" ? `**${name}**의 배출 방법은 ${way}입니다.` : name === way ? `**${name}**` : `**${name}**: ${stop(way)}`;
  return [head, list(steps.map(stop)), ...extra, sourcesOf(pagesOf(item), lang)].filter(Boolean).join("\n\n");
}

const DIRECTIONS_ES = { "toward Seoul": "dirección Seúl", "toward Suwon": "dirección Suwon", "toward Sadang and Seoul": "dirección Sadang y Seúl", "toward Oido": "dirección Oido" };
const DIRECTIONS_KO = { "toward Seoul": "서울 방면", "toward Suwon": "수원 방면", "toward Sadang and Seoul": "사당·서울 방면", "toward Oido": "오이도 방면" };
export function rideText({ rides, change, note }, language) {
  const lang = codeOf(language);
  return {
    rides: rides.map((ride) => pick(lang,
      `Take Line ${ride.line} from ${ride.from.en} to ${ride.to.en}, ${ride.direction}: ${ride.stops} ${ride.stops === 1 ? "stop" : "stops"}.`,
      `${ride.line}호선 ${DIRECTIONS_KO[ride.direction]} 열차를 타고 ${ride.from.ko}역에서 ${ride.to.ko}역까지 ${ride.stops}개 역을 가세요.`,
      `Toma la línea ${ride.line} de ${ride.from.en} a ${ride.to.en}, ${DIRECTIONS_ES[ride.direction]}: ${ride.stops} ${ride.stops === 1 ? "parada" : "paradas"}.`)),
    change: change ? pick(lang, `Change at ${change.en}.`, `${change.ko}역에서 갈아타세요.`, `Haz transbordo en ${change.en}.`) : "",
    note: pick(lang, note, "이 사이트에는 열차 시간이 없습니다. 출발 전에 지도 앱을 확인하세요.", "Este sitio no tiene horarios de trenes. Mira una aplicación de mapas antes de salir."),
  };
}
function route(result, lang) {
  const text = rideText(result, lang);
  return [list(text.rides), text.change, text.note].filter(Boolean).join("\n\n");
}

function sourcesOf(sources, lang) {
  const urls = [...new Set(sources.filter(Boolean).map((source) => source.url))];
  return urls.length ? `${pick(lang, urls.length > 1 ? "Sources" : "Source", "출처", urls.length > 1 ? "Fuentes" : "Fuente")}:${urls.length > 1 ? "\n" : " "}${urls.join("\n")}` : "";
}

const sourcesFor = (one) => [one.source, ...(one.more || [])];
const TASK = { "plan-lease": "lease", "plan-lease-report": "leaseReport" };

/** One task in Korean or Spanish: what to do, and the last day with how it was counted. null for the visitor's own item. */
export function taskText(task, status, language) {
  const lang = codeOf(language), planned = TASK[task.id] || (task.id === "plan-report" ? (task.late && status !== "citizen" ? `${status}Late` : status) : "");
  if (!planned || lang === "en") return null;
  const due = task.due && dateIn(task.due, lang), ko = lang === "ko";
  const lines = [];
  if (task.due && task.late) lines.push(ko ? `기한은 ${due}까지였습니다.` : `El último día fue el ${due}.`);
  else if (task.due) lines.push(ko ? `기한은 ${due}까지입니다.` : `Hazlo a más tardar el ${due}.`);
  if (task.signed) lines.push(ko ? `계약한 날인 ${dateIn(task.signed, lang)}부터 셌고, 이사하는 날과는 상관없습니다.` : `Se cuenta desde el día de la firma, ${dateIn(task.signed, lang)}, no desde la mudanza.`);
  if (task.movedDate) lines.push(ko ? `${task.days}일째인 ${dateIn({ date: task.movedDate }, lang)}이 쉬는 날이라 법에 따라 다음 근무일로 넘어갑니다.` : `El día ${task.days} es ${dateIn({ date: task.movedDate }, lang)}, que no es laborable, así que la ley pasa el último día al siguiente día laborable.`);
  return { text: (ko ? KOREAN_TASKS : TASKS_ES)[planned], due: lines.join(" ") };
}

const IF_RENT = { en: "If you rent: ", ko: "세를 들어 산다면: ", es: "Si vives de alquiler: " };
function checklist(result, lang, only = false) {
  if (!result.checklist.length) return pick(lang, "Your checklist is empty.", "체크리스트가 비어 있습니다.", "Tu lista está vacía.");
  const lines = result.checklist.map((task) => {
    const local = taskText(task, result.move?.status, lang), maybe = result.ifRent && TASK[task.id] ? IF_RENT[lang] : "";
    if (local) return maybe + [local.text, local.due].filter(Boolean).join(" ");
    const own = task.id.startsWith("own-") ? pick(lang, "Your own note: ", "직접 적은 항목: ", "Tu propia nota: ") : "";
    const due = task.due && task.late ? `The last day was ${task.due.label}.` : task.due ? pick(lang, `Do it by ${task.due.label}.`, `기한은 ${dateIn(task.due, lang)}까지입니다.`, `Hazlo a más tardar el ${dateIn(task.due, lang)}.`) : task.when ? stop(task.when) : "";
    return maybe + own + [stop(task.text), due, task.note ? stop(task.note) : ""].filter(Boolean).join(" ");
  });
  const day = result.move?.date?.date && result.checklist.some((task) => task.id === "plan-report") ? pick(lang, `Counted from your moving day, ${dateIn(result.move.date, lang)}.`, `이사하는 날인 ${dateIn(result.move.date, lang)}부터 셌습니다.`, `Contado desde el día de la mudanza, ${dateIn(result.move.date, lang)}.`) : "";
  const late = result.overdue ? pick(lang, "The deadline has already passed, so report as soon as you can.", "신고 기한이 이미 지났습니다. 되도록 빨리 신고하세요.", "El plazo ya ha pasado, así que declárala cuanto antes.") : "";
  const head = only ? pick(lang, "This is what the rules ask of you:", "해야 할 일은 다음과 같습니다.", "Esto es lo que te piden las normas:") : pick(lang, "This is on your checklist on the page:", "페이지의 체크리스트입니다.", "Esto está en tu lista de la página:");
  return [head, list(lines), day, late, sourcesOf(result.checklist.flatMap(sourcesFor), lang)].filter(Boolean).join("\n\n");
}

const LEASE_WORDS = /\blease\b|\bstamp\b|\bcontract\b|임대차|계약|확정일자|\bcontrato\b|\bsello\b/i;
const MOVE_WORDS = /\bmov(?:e|ed|ing)\b|\baddress\b|이사|전입|주소|\bmud|\bdirección\b/iu;

/** The rules for the visitor's own case, or for every case when they have not said which it is. */
function rules({ rules: { citizen, foreigner, overseas, leaseReport, lease }, leaseCase }, lang, words) {
  const status = words?.status, rents = words?.home !== "owns", last = words?.last || "";
  // Asked about the lease alone, the visitor gets the lease alone.
  const leaseOnly = rents && LEASE_WORDS.test(last) && !MOVE_WORDS.test(last);
  const use = [!leaseOnly && (!status || status === "citizen") && citizen, !leaseOnly && (!status || status === "foreigner") && foreigner, !leaseOnly && (!status || status === "overseas") && overseas, rents && leaseReport, rents && lease];
  const chosen = (lines) => list(lines.filter((_, i) => use[i]));
  const sources = sourcesOf(use.filter(Boolean).flatMap(sourcesFor), lang);
  const moved = leaseOnly ? "" : pick(lang, "A last day for reporting the move that falls on a Saturday, a Sunday or a public holiday moves to the next working day.", "전입신고의 마지막 날이 토요일, 일요일, 공휴일이면 다음 근무일까지입니다.", "Si el último día para declarar la mudanza cae en sábado, domingo o festivo, pasa al siguiente día laborable.");
  const asked = words && !words.wantsPlan ? leaseOnly ? (words.signed ? "" : askFor(["signed"], lang)) : words.dates?.length === 1 && !status ? askFor(["status"], lang) : "" : "";
  if (lang !== "en") {
    const TASKS = lang === "ko" ? KOREAN_TASKS : TASKS_ES, rent = words?.home === "rents" ? "" : IF_RENT[lang];
    const say = (ko, es, rule, text) => (lang === "ko" ? `${ko} ${rule.days}일 안에 신고합니다. ${text}` : `${es} ${rule.days} días desde la mudanza. ${text}`);
    const signed = leaseCase ? ` ${taskText(leaseCase, "", lang).due}` : "";
    return [chosen([say("대한민국 국민은 전입한 날부터", "Con nacionalidad coreana tienes", citizen, TASKS.citizen), say("등록외국인은 전입한 날부터", "Como residente extranjero registrado tienes", foreigner, TASKS.foreigner), say("국내거소신고를 한 외국국적동포는 거소를 옮긴 날부터", "Como coreano con nacionalidad extranjera y tarjeta F-4 tienes", overseas, TASKS.overseas), `${rent}${TASKS.leaseReport}${signed}`, `${rent}${TASKS.lease}`]), moved, asked, sources].filter(Boolean).join("\n\n");
  }
  const say = (who, rule) => `${who} have ${rule.days} days from the move. ${stop(rule.task)} ${stop(rule.bring)}`;
  const rent = (rule, task) => `${words?.home === "rents" ? "" : IF_RENT.en}${stop(rule.task)} ${task ? `Do it by ${task.due.label}. ${stop(task.note)}` : `${stop(rule.when)} ${stop(rule.bring)}`}`;
  return [chosen([say("Korean citizens", citizen), say("Registered foreign residents", foreigner), say("Koreans with a foreign nationality and a domestic residence card", overseas), rent(leaseReport, leaseCase), rent(lease)]), moved, asked, sources].filter(Boolean).join("\n\n");
}

function about(result, lang) {
  const city = result.phones[0];
  return pick(lang,
    `I can help with ${result.helpsWith.join("; ")}.\n\nI cannot ${result.cannot.join("; ")}. ${result.note} For anything else, call the ${city.name}: ${city.number}.`,
    "안양에서 물건을 버리는 방법, 안양과 바로 옆 군포 금정역까지 8개 역의 1호선·4호선 이용, 이사 신고와 체크리스트를 도와드립니다. 수거 예약, 수수료 납부, 신고 접수는 할 수 없습니다. 안양시 공식 사이트가 아닙니다. 다른 문의는 안양시 콜센터 031-8045-7000으로 하세요.",
    "Puedo ayudarte con esto: cómo tirar cosas en Anyang; viajes en metro entre ocho estaciones de Anyang y alrededores en las líneas 1 y 4; la declaración de la mudanza y del contrato de alquiler, el sello del contrato y una lista con plazos.\n\nNo puedo pedir recogidas, pagar tarifas ni presentar declaraciones, y no sé horarios de trenes, autobuses ni recogida de basura. Este no es un sitio oficial de la ciudad. Para lo demás, llama a la ciudad de Anyang: 031-8045-7000.");
}

/** What the page says when it has nothing for a thing. A price or a claim in the visitor's words is not said again. */
const nameOnly = (asked) => (/\d{3}|[₩$€]|won\b|원/i.test(asked) ? "" : asked);
function noEntry(asked, lang) {
  const name = nameOnly(asked);
  if (lang === "ko") return `${name ? `“${name}”: ` : ""}이 사이트에는 그 품목의 정보가 없습니다. 안양시 콜센터 031-8045-7000에 물어보세요.`;
  if (lang === "es") return `${name ? `**${name}**: ` : ""}Este sitio no tiene información sobre eso. Pregunta al centro de llamadas de la ciudad de Anyang: 031-8045-7000.`;
  return `${name ? `**${name}**: ` : ""}This site has no entry for that. Ask the Anyang City call center: 031-8045-7000.`;
}

/** Why the desk refused, in the visitor's language. The page's own boxes use it too. */
export function refusalText(result, language) {
  const lang = codeOf(language), city = result.city === "another city" ? pick(lang, "", "다른 도시", "otra ciudad") : result.city;
  if (result.field === "item") return result.asked ? noEntry(result.asked, lang) : pick(lang, stop(result.reason), "버릴 물건 하나를 적어 주세요. 예: 소파.", "Escribe una sola cosa para tirar, por ejemplo: sofá.");
  if (result.field === "city") return lang === "en" ? result.reason : result.known
    ? pick(lang, "", `이 사이트는 안양시 규정만 알고 있는데 ${city} 이야기를 하셨습니다. 쓰레기 배출 규정과 담당 기관은 도시마다 다릅니다. 그 도시의 시청이나 구청에 묻거나, 전국 정부민원 안내 110에 전화하세요. 집이 안양에 있으면 그렇게 알려 주세요.`, `Este sitio solo conoce las normas de Anyang y has nombrado ${city}. Cada ciudad tiene sus propias normas y oficinas. Pregunta en esa ciudad o llama al 110, la línea de ayuda del gobierno para todas las ciudades. Si tu casa está en Anyang, dímelo.`)
    : pick(lang, "", `${result.city}이(가) 안양에 있나요? 이 사이트는 안양시 규정만 알고 있고 그곳은 모릅니다. 안양이면 “네, 안양이에요”라고 알려 주세요. 아니면 그 도시의 시청이나 구청에 묻거나 110에 전화하세요.`, `¿${result.city} está en Anyang? No conozco ese lugar y este sitio solo conoce las normas de Anyang. Si está en Anyang, responde «sí, en Anyang». Si no, pregunta en esa ciudad o llama al 110, la línea de ayuda del gobierno.`);
  const missing = result.missing || MISSING[result.field];
  if (missing) return askFor(missing, lang);
  return REFUSED[lang][result.field] || REFUSED[lang].other || stop(result.reason);
}

function one({ status, result }, lang, words) {
  if (status === "cancelled") return pick(lang, "Nothing was changed.", "아무것도 바뀌지 않았습니다.", "No ha cambiado nada.");
  if (status === "unknown") return pick(lang, "I could not confirm that. Please look at the checklist on the page.", "처리되었는지 확인하지 못했습니다. 페이지의 체크리스트를 확인해 주세요.", "No he podido confirmarlo. Mira la lista de la página.");
  if (!result) return "";
  if (result.field === "declined" || result.field === "kept") return [pick(lang, "I left your checklist as it was.", "체크리스트는 바꾸지 않았습니다.", "He dejado tu lista como estaba."), result.preview ? checklist(result.preview, lang, true) : ""].filter(Boolean).join("\n\n");
  if (result.ok === false) return refusalText(result, lang);
  if (result.matches) return (result.every ? result.matches : result.matches.slice(0, 1)).map((item) => waste(item, lang)).join("\n\n");
  if (result.rides) return route(result, lang);
  if (result.removed) return pick(lang, "Your checklist was deleted.", "체크리스트를 모두 지웠습니다.", "Tu lista se ha borrado.");
  if (result.rules) {
    const last = words?.last || "", wantsList = /\blist\b|check ?list|목록|리스트|\blista\b/i.test(last), law = !wantsList || /report|rule|deadline|how (?:long|many)|stamp|lease|registr|until when|by when|신고|확정|기한|plazo|declar|contrato/i.test(last);
    // "Leave my checklist as it is" is no question about the list.
    const show = wantsList && !words?.keepList && !(words?.wantsPlan && !result.checklist.length && law);
    return [show || (result.checklist.length && !words) ? checklist(result, lang) : "", law && result.yourCase ? checklist(result.yourCase, lang, true) : law ? rules(result, lang, words) : ""].filter(Boolean).join("\n\n");
  }
  if (result.checklist) return checklist(result, lang);
  return result.helpsWith ? about(result, lang) : "";
}

/** One finished text for all the facts of a turn, or "" when there is nothing to say. `language` is "en", "ko" or "es"; true means Korean. */
export function plainAnswer(facts, language = "en", words = null) {
  const lang = codeOf(language);
  // Reading the list comes before changing it. After a change, only the last change counts.
  const changes = facts.filter((fact) => ["cancelled", "unknown"].includes(fact.status) || (fact.result?.checklist && !fact.result.rules));
  const last = changes.at(-1);
  const kept = last ? facts.filter((fact) => fact === last || fact.result?.matches || fact.result?.rides || ["item", "city", "declined"].includes(fact.result?.field)) : facts;
  const refused = kept.filter((fact) => fact.result?.ok === false && !["item", "city"].includes(fact.result.field));
  // The refusal that shows the dates says more than a bare one after it.
  const shown = refused.findLast((fact) => fact.result.preview) || refused.at(-1);
  const useful = refused.length ? kept.filter((fact) => !fact.result?.rules && (!refused.includes(fact) || fact === shown)) : kept;
  return [...new Set(useful.map((fact) => one(fact, lang, words)).filter(Boolean))].join("\n\n");
}

// ---- What the model may say in its own words. Prices, dates, deadlines, offices and numbers come from the data files only.

/** The fixed answers to things no tool covers, for what the message asks. A late report's fine depends on who is late. */
export function topicsIn(text, status = "") {
  const found = [], has = (pattern) => pattern.test(text);
  if (has(/\bwater\b[^.?!]{0,20}\b(?:bills?|fees?|charges?|costs?|meter)\b|\b(?:bills?|pay|settle)\b[^.?!]{0,30}\bwater\b(?! bottle)|(?:상하)?수도 ?(?:요금|세|계량)|\b(?:factura|recibo|cuenta)s?\b[^.?!]{0,20}\bagua\b/i)) found.push("water");
  const bags = /\bbags?\b|봉투|\bbolsas?\b/i, elsewhereBought = /\b(?:old|other|another|previous|former|last|different) (?:city|town|district|place|address|home|neighbou?rhood)|\b(?:bought|buy|got|used) (?:them )?(?:in|from)\b|\bbags? from\b|\bus(?:e|ing)\b[^.?!]{0,20}\b(?:old|leftover|remaining|previous)\b[^.?!]{0,15}\bbags?\b|(?:쓰던|남은|남았) ?(?:종량제 ?)?봉투|다른 ?(?:시|지역|도시|동네|구|곳)|(?:전|이전|예전)에 ?살던|이사 ?(?:오기 )?전|[가-힣]+에서 ?(?:쓰던|사용하던|산|샀던|가져온|구입한)|\b(?:otra|anterior|antigua) ciudad\b|\bciudad anterior\b|\bbolsas? de (?!basura|pl)\p{Lu}/iu;
  if (has(bags) && has(elsewhereBought)) found.push("oldbags");
  if (has(/\bfined?s?\b|\blate (?:fees?|charges?|penalt)|\bpenalt|과태료|벌금|범칙금|\bmultas?\b/i) && has(/\breport|\bregist|\blate\b|\bdeadline|\baddress\b|\bmov|신고|전입|체류지|늦|\bdeclar|\btarde\b|\bmudanza\b|\bplazo\b/i) && !has(/\blease report|임대차 ?신고|\bam fine\b|\bfine with\b/i)) found.push(...(status ? [`fine${status}`] : ["finecitizen", "fineforeigner", "fineoverseas"]));
  if (has(/확정 ?일자|\bfixed[- ]date|\bstamp\b|\bsello\b/i) && has(/\bonline\b|\binternet\b|\bwebsite\b|\bgov\.?kr\b|정부24|온라인|인터넷|\ben línea\b|\bpor internet\b/iu)) found.push("stamponline");
  return found;
}
export function topicsText(ids, language) {
  const lang = codeOf(language);
  return ids.length ? [...ids.map((id) => TOPICS[id][lang]), sourcesOf(ids.flatMap((id) => TOPICS[id].sources).map((name) => SOURCES[name]), lang)].join("\n\n") : "";
}

// Errands people bring to a city office that this site holds nothing about.
const OUTSIDE = /\b(?:birth|newborn|regist\w* (?:my|our|a|the) (?:\w+ )?(?:baby|son|daughter|child)|marriage|marry|wedding|divorce|death|funeral|passport|visa (?:extension|renewal)|extend my visa|driv(?:er'?s|ing) licen[cs]e|health insurance|pension|tax(?:es)?|school|kindergarten|day ?care|parking|electric(?:ity)? bill|gas bill|internet (?:line|contract|provider)|bank account|seal certificate|dog|cat (?:regist|licen)|pet registration|job|library)\b|출생|출산|혼인|결혼 ?신고|이혼|사망|장례|여권|비자 ?연장|운전면허|건강보험|국민연금|세금|재산세|주민세|학교|유치원|어린이집|주차|전기 ?요금|가스 ?요금|인감|반려동물 ?등록|도서관|통장 ?개설|\b(?:nacimiento|recién nacid[oa]|matrimonio|divorcio|defunción|pasaporte|renovar (?:mi |el )?visado|carné de conducir|seguro (?:médico|de salud)|impuestos?|escuela|colegio|guardería|aparcamiento|biblioteca)\b/iu;
export const asksOutside = (text) => OUTSIDE.test(text);
const PART = { en: "**The other part of your question.** ", ko: "**질문의 다른 부분.** ", es: "**La otra parte de tu pregunta.** " };
/** The fixed referral. `beside`: other parts of the same message were answered. */
export const noFacts = (language, beside = false) => { const lang = codeOf(language); return (beside ? PART[lang] : "") + NO_FACTS[lang]; };

/** What is still missing when the visitor asked for a moving plan and none was made, or "". */
export function stillNeeded(words, language) {
  if (!words?.wantsPlan || words.city || !/\bmov(?:e|ing)\b|\blease\b|이사|전입|계약|\bmud|\bcontrato\b/i.test(words.recent)) return "";
  const missing = [!words.dates.length && !words.weekdays.length && "moveDay", !words.status && "status", !words.home && "home"].filter(Boolean);
  const lang = codeOf(language), names = missing.map((one) => DETAILS[lang][one]);
  return missing.length ? pick(lang, `To put this on your checklist, please tell me ${names.join(", and ")}.`, `체크리스트를 만들려면 알려 주세요: ${names.join(", ")}.`, `Para ponerlo en tu lista, dime ${names.join(", y ")}.`) : "";
}

const sentencesOf = (text) => text.replace(/[*_`#]/g, "").split(/(?<=[.!?。！？])(?=\s)|\n+/).map((one) => one.replace(/^\s*(?:\d+[.)]|[-•])\s+/, "").trim()).filter(Boolean);

// Words that state a rule, a price, a day or an office. A sentence with one of them needs the site's own facts behind it.
const CLAIM = new RegExp([
  "\\d|[₩$€]|https?:", "\\b(?:won|krw|free|fees?|prices?|costs?|charges?|cash|pay|paid|hundred|thousand|million|billion)\\b",
  "\\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\\b|\\b(?:january|february|march|april|june|july|august|september|october|november|december|tomorrow|deadline|within)\\b",
  "\\b(?:offices?|cent(?:er|re)s?|hall|embassy|police|immigration|ministry|curb|bins?|bags?|bulky|recycl\\w*|labels?|stickers?|pickups?)\\b", "\\b(?:must|have to|has to|need to|should|allowed|illegal|required|yes|correct|right)\\b",
  "\\byou(?:['’]re| are) (?:a |an )?(?:korean|citizen|foreign\\w*|f-4)\\b",
  "원(?![가-힣]{2})|무료|수수료|요금|요일|기한|이내|까지|시청|구청|센터|사무소|봉투|스티커|재활용|해야|하세요|맞습니다|네[,.]",
  "\\b(?:wones|gratis|precio|tarifa|cuesta|oficina|centro|ayuntamiento|bolsa|etiqueta|debes?|tienes que|hay que|plazo|lunes|martes|miércoles|jueves|viernes|sábado|domingo|mil)\\b",
].join("|"), "i");
const TALK = /^(?:hello|hi|hey|welcome|thanks?|thank you|you['’]re welcome|sorry|glad|good (?:morning|afternoon|evening)|i can|i am|i['’]m|안녕|감사|고맙|천만|죄송|저는|.*도와드|hola|buen[oa]s|gracias|de nada|puedo|soy|lo siento)/iu;
/** The model's sentences that claim nothing: a greeting, what it can help with, or a question back. "Sofas go in the river" is none of these. */
export const withoutClaims = (text, anyLanguage = false) => sentencesOf(text).filter((one) => !CLAIM.test(one) && (anyLanguage || TALK.test(one) || /[?？]$/.test(one))).join(" ");

const WORD_NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }, MONTH_NAMES = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const figuresOf = (text) => (text.match(/\d[\d.,:-]*\d|\d/g) || []).map((one) => one.replace(/\D/g, ""));
/** The figures a line holds, with its number words and months, since "January 8" is "8.1." elsewhere. */
function heldBy(line) {
  const low = line.toLowerCase(), phones = /\b\d{2,4}-\d{3,4}(?:-\d{4})?\b/g;
  const held = new Set([...figuresOf(line), ...(line.replace(phones, " ").match(/\d+/g) || [])]);
  for (const word of low.match(/[a-z]+/g) || []) { if (WORD_NUMBERS[word]) held.add(String(WORD_NUMBERS[word])); const month = MONTH_NAMES.indexOf(word.slice(0, 3)); if (month >= 0) held.add(String(month + 1)); }
  return held;
}
/**
 * A translation by the model, without each sentence that brings a figure of its own. All figures of a sentence must stand
 * together in one line of the checked text. A price never stays: it stands in the checked part only, beside its own thing.
 */
export function onlyChecked(text, checked) {
  const lines = checked.split("\n").map(heldBy);
  const fits = (sentence) => {
    const figures = figuresOf(sentence.replace(/https?:\S+/g, ""));
    return !/[₩$€]|\bwons?\b|вон|ウォン|韩元|韓元/i.test(sentence) && (!figures.length || lines.some((held) => figures.every((one) => held.has(one)))) && (sentence.match(/https?:\/\/[^\s<>)"']+/g) || []).every((url) => checked.includes(url.replace(/[.,;:]+$/, "")));
  };
  return text.split("\n").map((line) => {
    const mark = /^\s*(?:\d+[.)]|[-•*])\s+/.exec(line)?.[0] || "";
    const kept = line.slice(mark.length).split(/(?<=[.!?。！？])(?=\s|\p{L})/u).filter(fits).join("").trim();
    return kept ? mark + kept : "";
  }).filter((line, i, all) => line || all[i - 1]).join("\n").trim();
}

const ASKS_US = /\b(?:can|could|will|would) you\b[^.?!]*\b(?:book|pay|file|submit|apply|order|arrange|call|report|register)\b|\b(?:book|pay|file|submit|arrange|order)\b[^.?!]*\bfor me\b|(?:예약|신청|신고|납부|결제|접수)\s?(?:좀 |대신 )?(?:해\s?(?:줘|주|줄)|대신)|\b(?:puedes|podrías|podéis) [^.?!]*(?:reservar|pagar|pedir|solicitar|declarar)/i;
/** Said first when the visitor asks the helper to act outside this page. */
export const cannotAct = (question, language) => (!ASKS_US.test(question) ? "" : pick(codeOf(language), "This site cannot book, pay or file anything for you. Here is how to do it yourself.", "이 사이트는 예약, 수수료 납부, 신고를 대신할 수 없습니다. 직접 하는 방법은 다음과 같습니다.", "Este sitio no puede reservar, pagar ni declarar nada por ti. Así puedes hacerlo tú."));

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
