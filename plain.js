// Writes the site's facts as text, in English, Korean or Spanish. No model has a word in it.

import { ITEMS, MOVE, NO_COLLECTION, NO_FACTS, PHONES, SOURCES, TOPICS } from "./data.js";
import { countedFrom, koreanTown } from "./desk.js";
import { ITEMS_ES, TASKS_ES, WAYS_ES } from "./spanish.js";

/** "en", "ko" or "es". Any other language gets the English facts. */
const codeOf = (lang) => (lang === true ? "ko" : ["ko", "es"].includes(lang) ? lang : "en");
export const pick = (lang, en, ko, es) => ({ en, ko, es })[lang];

const list = (lines) => lines.map((line, i) => `${i + 1}. ${line}`).join("\n");
const stop = (text) => (/[.!?…]["”)]?$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);
const koreanDate = ({ date }) => { const [year, month, day] = date.split("-").map(Number); return `${year}년 ${month}월 ${day}일(${"일월화수목금토"[new Date(`${date}T00:00:00Z`).getUTCDay()]})`; };

const MONTHS_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"], DAYS_ES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const spanishDate = ({ date }) => { const [year, month, day] = date.split("-").map(Number); return `${DAYS_ES[new Date(`${date}T00:00:00Z`).getUTCDay()]}, ${day} de ${MONTHS_ES[month - 1]} de ${year}`; };
export const dateIn = (day, lang) => (lang === "ko" ? koreanDate(day) : lang === "es" ? spanishDate(day) : day.label);

const PROOF = "그 집에 산다는 것을 보여 주는 서류(임대차계약서, 공공요금 영수증, 숙소제공확인서 등)";
const LATE_KO = "이 기한 안에 하이코리아(www.hikorea.go.kr)에서 온라인으로도 신고할 수 있습니다. 기한이 지나면 행정복지센터가 아니라 관할 출입국·외국인관서에서만 신고를 받습니다.";
const LATE_TASK_KO = "되도록 빨리 관할 출입국·외국인관서에 새 주소를 신고하세요. 기한이 지나 행정복지센터, 구청, 시청에서는 이 신고를 받지 않습니다.";
const KOREAN_TASKS = {
  citizen: "새 동네 행정복지센터나 정부24에서 전입신고를 하세요. 센터에 갈 때는 본인 신분증과 함께 전입하는 사람의 신분증을 가져가세요. 배우자, 부모, 자녀는 본인 신분증만 있으면 됩니다. 신고서에는 신고인이, 세대주가 따로 있으면 세대주도 서명하거나 도장을 찍습니다. 안양시 안내에는 아직 세대주 신분증과 도장을 가져오라고 되어 있으니, 세대주가 함께 못 가면 먼저 031-8045-7000에 물어보세요. 정부24에서는 간편인증이나 공동인증서로 로그인합니다. 수수료는 없습니다. 재외국민이나 해외체류자로 등록된 사람은 정부24로 신고할 수 없으니 새 동네 행정복지센터를 방문하세요.",
  foreigner: `새 주소의 행정복지센터, 구청, 시청 또는 관할 출입국·외국인관서에 새 주소를 신고하세요. 외국인등록증, 여권, ${PROOF}를 가져가세요. 수수료는 없습니다. 국내거소신고증(F-4)을 가진 외국국적동포는 기한이 15일이 아니라 14일입니다. ${LATE_KO}`,
  foreignerLate: `${LATE_TASK_KO} 외국인등록증, 여권, ${PROOF}를 가져가세요.`,
  overseasLate: `${LATE_TASK_KO} 국내거소신고증, 여권, ${PROOF}를 가져가세요.`,
  overseas: `새 거소의 행정복지센터, 구청, 시청 또는 관할 출입국·외국인관서에 국내거소 이전을 신고하세요. 국내거소신고증, 여권, ${PROOF}를 가져가세요. 수수료는 없습니다. ${LATE_KO}`,
  leaseReport: "보증금이 6천만 원을 넘거나 월세가 30만 원을 넘으면 임대차 계약일부터 30일 안에 주택임대차신고를 하세요. 서명을 나중에 했어도 계약일부터 셉니다. 임대인과 임차인이 함께 하는 신고이고, 한쪽이 국가나 공공기관이면 그 기관이 신고합니다. 서명한 계약서를 첨부하면 한 사람만 해도 됩니다. 그 집의 행정복지센터나 rtms.molit.go.kr에서 합니다. 계약서를 첨부하면 확정일자가 자동으로 나옵니다. 그 30일 안에 행정복지센터에서 전입신고를 하면서 임대차계약서를 함께 내면 임대차신고도 한 것으로 봅니다. 계약서를 쓰지 않은 경우에만 임대차신고서를 대신 낼 수 있습니다. 금액이 그대로인 갱신 계약은 신고하지 않습니다.",
  lease: "늦어도 전입신고를 하는 날까지 임대차계약서에 확정일자를 받으세요. 임대차신고로 이미 받았다면 다시 받지 않아도 됩니다. 임대인과 임차인이 서명하거나 도장을 찍은 계약서 원본이 필요합니다. 수수료는 600원이고, 계약서가 4장을 넘으면 초과 4장마다 100원을 더 냅니다. 국민기초생활보장 수급자 등은 수수료를 면제받을 수 있으니 센터에 물어보세요. 집이 경매되면 나중에 생긴 채권보다 보증금을 먼저 받을 수 있습니다. 먼저 생긴 채권보다 앞서지는 않으며, 보증금 전액을 보장하지도 않습니다. 이 효력은 이사와 전입신고를 모두 마친 다음 날부터 생깁니다(그때까지 확정일자를 받은 경우).",
};
const REFUSED = {
  en: { moveDate: "I could not plan that date. Please tell me the day you move in, with the year.", text: "I added nothing. Please write in one message what to put on your list, in your own words.", other: "" },
  ko: { moveDate: "그 날짜로는 계획을 만들지 못했습니다. 이사하는 날을 연도까지 알려 주세요.", text: "아무것도 추가하지 않았습니다. 목록에 넣을 말을 한 메시지에 그대로 적어 주세요.", other: "요청을 처리하지 못했습니다. 아무것도 바뀌지 않았습니다." },
  es: { moveDate: "No he podido planear esa fecha. Dime el día en que te mudas, con el año.", text: "No he añadido nada. Escribe en un solo mensaje, con tus palabras, qué poner en tu lista.", other: "No se ha podido hacer. No ha cambiado nada." },
};
const DETAILS = {
  en: { moveDay: "the day you move in", status: "whether you are a Korean citizen, a registered foreign resident, or a Korean with a foreign nationality and an F-4 card", home: "whether you are renting", signed: "the contract date of your lease (계약일, usually the day you signed)" },
  ko: { moveDay: "이사하는 날", status: "대한민국 국민인지, 등록외국인인지, 국내거소신고를 한 외국국적동포(F-4)인지", home: "세를 들어 사는지", signed: "임대차 계약일" },
  es: { moveDay: "qué día te mudas", status: "si tienes la nacionalidad coreana, si eres residente extranjero registrado o si eres coreano con nacionalidad extranjera y tarjeta F-4", home: "si vives de alquiler", signed: "la fecha del contrato de alquiler (계약일, normalmente el día de la firma)" },
};
/** One short question for what the visitor has not said. */
export function askFor(missing, language) {
  const lang = codeOf(language), names = missing.map((one) => DETAILS[lang][one]).filter(Boolean);
  if (!names.length) return "";
  return pick(lang, `Please tell me ${names.join(", and ")}.`, `알려 주세요: ${names.join(", ")}.`, `Dime, por favor, ${names.join(", y ")}.`);
}
const MISSING = { statusAndHome: ["status", "home"], status: ["status"], home: ["home"], moveDay: ["moveDay"] };

const won = (price, lang) => `${price.toLocaleString("en-US")}${pick(lang, " won", "원", " wones")}`;
/** The rows of the city's price list for the thing: its own row, or the rows with a like name to choose from. */
export function feeText(fee, language) {
  if (!fee) return "";
  const lang = codeOf(language), size = { en: 0, ko: 1, es: 2 }[lang];
  const lines = fee.lines.map((line) => `${line[lang]}: ${line.rows.map((row) => [row[size], won(row[3], lang)].filter(Boolean).join(lang === "ko" ? " " : ": ")).join("; ")}`);
  const notes = fee.lines.map((line) => line.note?.[lang]).filter(Boolean).map((note) => ` ${note}`).join("");
  if (fee.sure) return `${pick(lang, "Price on the city's list", "안양시 수수료표", "Precio en la lista de la ciudad")} (${pick(lang, "read December 25, 2026", "2026년 12월 25일 확인", "leída el 25 de diciembre de 2026")}), ${lines[0]}.${notes}`;
  return `${pick(lang, `I cannot tell for certain which line of the city's price list is yours, so choose the one that fits. If none does, ask ${PHONES.city.number}.`, `안양시 수수료표에서 어느 줄에 해당하는지 확실하지 않습니다. 맞는 줄을 골라 주세요. 맞는 줄이 없으면 ${PHONES.city.number}에 물어보세요.`, `No puedo saber con seguridad qué línea de la lista de precios de la ciudad es la tuya, así que elige la que corresponda. Si no hay ninguna, pregunta al ${PHONES.city.number}.`)}\n${lines.map((line) => `- ${line}`).join("\n")}${notes && `\n${notes.trim()}`}`;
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

/** The line about days without collection: { text, source }, or null when none are near. `today`: desk.today(). */
export const wasteNotice = (today, lang) => { const day = new Date(today).toISOString().slice(0, 10), { from, until, source } = NO_COLLECTION; return day >= from && day <= until ? { text: NO_COLLECTION[codeOf(lang)], source: SOURCES[source] } : null; };
export function waste(item, lang) {
  const { name, way, steps, extra } = wasteText(item, lang), thing = item.fee?.sure ? item.fee.lines[0][lang] : "";
  const head = lang === "ko" ? `**${thing || name}**의 배출 방법은 ${way}입니다.` : name === way ? `**${name}**` : `**${thing ? thing.replace(/^./, (letter) => letter.toUpperCase()) : name}**: ${stop(way)}`;
  return [head, list(steps.map(stop)), ...extra, sourcesOf([item.source, ...(item.fee?.lines || []).map((line) => line.page), ...(item.more || [])], lang)].filter(Boolean).join("\n\n");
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
export function route(result, lang) {
  const text = rideText(result, lang);
  return [list(text.rides), text.change, text.note].filter(Boolean).join("\n\n");
}

export function sourcesOf(sources, lang) {
  const urls = [...new Set(sources.filter(Boolean).map((source) => source.url))];
  return urls.length ? `${pick(lang, urls.length > 1 ? "Sources" : "Source", "출처", urls.length > 1 ? "Fuentes" : "Fuente")}:${urls.length > 1 ? "\n" : " "}${urls.join("\n")}` : "";
}

const sourcesFor = (one) => [one.source, ...(one.more || [])];
const TASK = { "plan-lease": "lease", "plan-lease-report": "leaseReport" };

const dayKind = (signed, status) => (signed ? "계약일" : { foreigner: "체류지를 옮긴 날", overseas: "거소를 옮긴 날" }[status] || "이사일");
/** One task in Korean or Spanish: what to do, and the last day with how it was counted. null for the visitor's own item. */
export function taskText(task, status, language) {
  const lang = codeOf(language), planned = TASK[task.id] || (task.id === "plan-report" ? (task.late && status !== "citizen" ? `${status}Late` : status) : "");
  if (!planned || lang === "en") return null;
  const due = task.due && dateIn(task.due, lang), ko = lang === "ko";
  // The day a last day was counted from stands in the same sentence, so that a wrong one is seen at once.
  const start = task.signed || task.from, day = start && dateIn(start, lang), lines = [];
  // The lease counts from the contract, the report of a card holder from the change of the registered address, a citizen's from the move.
  const kind = dayKind(!!task.signed, status);
  const front = start && ko ? `${kind}(${day}) 기준${task.late ? "" : "으로"} 신고 ` : "", back = !start || ko ? "" : `, contado desde ${task.signed ? "la fecha del contrato" : "el día de la mudanza"}, ${day}`;
  if (task.due && task.late) lines.push(ko ? `${front}기한은 ${due}까지였습니다. 되도록 빨리 신고하세요.` : `El último día fue el ${due}${back}. Decláralo cuanto antes.`);
  else if (task.due) lines.push(ko ? `${front}기한은 ${due}까지입니다.` : `Hazlo a más tardar el ${due}${back}.`);
  if (task.far) lines.push(ko ? "계약한 날이 오늘과 1년 넘게 차이가 나서 신고 기한을 계산하지 않았습니다." : "Aquí no se calcula el último día, porque la fecha del contrato está a más de un año de hoy.");
  if (task.movedDate) lines.push(ko ? `${task.days}일째인 ${dateIn({ date: task.movedDate }, lang)}이 쉬는 날이라 법에 따라 다음 근무일로 넘어갑니다.` : `El día ${task.days} es ${dateIn({ date: task.movedDate }, lang)}, que no es laborable, así que la ley pasa el último día al siguiente día laborable.`);
  return { text: (ko ? KOREAN_TASKS : TASKS_ES)[planned], due: lines.join(" ") };
}

const IF_RENT = { en: "If you rent: ", ko: "세를 들어 산다면: ", es: "Si vives de alquiler: " };
/** Beside each last day that hangs on a day the visitor has disputed. */
export const doubtMark = (lang) => pick(lang, "In question: the day this counts from.", "기준 날짜 확인 필요", "En duda: el día desde el que se cuenta.");
/** What a list says that was saved from such a day. */
export const stillCounts = (day, lang) => pick(lang, `Your checklist still counts from ${day}. Give me the right day and ask for the list again.`, `체크리스트는 아직 ${day} 기준입니다. 맞는 날짜를 알려 주시고 체크리스트를 다시 요청해 주세요.`, `Tu lista todavía cuenta desde el ${day}. Dime el día correcto y pide la lista otra vez.`);
/** The lines at the top of the list, one for each disputed day that a last day on it hangs on. */
export const doubtLines = ({ checklist, move }, lang) => checklist.filter((task) => task.doubt).map((task) => stillCounts(dateIn(task.signed || task.from || move.date, lang), lang));

export function checklist(result, lang, only = false) {
  if (!result.checklist.length) return pick(lang, "Your checklist is empty.", "체크리스트가 비어 있습니다.", "Tu lista está vacía.");
  const marked = (task, line) => (task.doubt ? `${line} **${doubtMark(lang)}**` : line);
  const lines = result.checklist.map((task) => {
    const local = taskText(task, result.move?.status, lang), maybe = result.ifRent && TASK[task.id] ? IF_RENT[lang] : "";
    if (local) return marked(task, maybe + [local.text, local.due].filter(Boolean).join(" "));
    const own = task.id.startsWith("own-") ? pick(lang, "Your own note: ", "직접 적은 항목: ", "Tu propia nota: ") : "";
    const due = task.due && task.late ? pick(lang, `The last day was ${task.due.label}${countedFrom(task)}.${/as soon as/.test(task.text) ? "" : " Do it as soon as you can."}`, `기한은 ${dateIn(task.due, lang)}까지였습니다.`, `El último día fue el ${dateIn(task.due, lang)}.`) : task.due ? pick(lang, `Do it by ${task.due.label}${countedFrom(task)}.`, `기한은 ${dateIn(task.due, lang)}까지입니다.`, `Hazlo a más tardar el ${dateIn(task.due, lang)}.`) : task.when ? stop(task.when) : "";
    return marked(task, maybe + own + [stop(task.text), due, task.note ? stop(task.note) : ""].filter(Boolean).join(" "));
  });
  const late = result.overdue ? pick(lang, "The deadline has already passed, so report as soon as you can.", "신고 기한이 이미 지났습니다. 되도록 빨리 신고하세요.", "El plazo ya ha pasado, así que declárala cuanto antes.") : "";
  const head = only ? pick(lang, "This is what the rules ask of you:", "해야 할 일은 다음과 같습니다.", "Esto es lo que te piden las normas:") : pick(lang, "This is on your checklist on the page:", "페이지의 체크리스트입니다.", "Esto está en tu lista de la página:");
  return [head, list(lines), late, sourcesOf(result.checklist.flatMap(sourcesFor), lang)].filter(Boolean).join("\n\n");
}

/** The day kept from an earlier message, shown again before anything is counted from it. */
export const dayAgain = (role, date, lang, picked = false, status = "") => pick(lang, `You told me earlier when you ${role === "sign" ? "signed the lease" : "move"}: ${date}.`, `${picked ? "고르신" : "입력하신"} ${dayKind(role === "sign", status)}: ${date}`, `El día de la ${role === "sign" ? "firma" : "mudanza"} que diste antes: ${date}.`);

/** The rules for the visitor's own case, or for every case when they have not said which it is. */
export function rules({ rules: { citizen, foreigner, overseas, leaseReport, lease }, leaseCase }, lang, words) {
  const status = words?.status, rents = words?.home !== "owns" || !!words?.leaseOnly;
  // Asked about the lease alone, the visitor gets the lease alone.
  const leaseOnly = !!words?.leaseOnly;
  const use = [!leaseOnly && (!status || status === "citizen") && citizen, !leaseOnly && (!status || status === "foreigner") && foreigner, !leaseOnly && (!status || status === "overseas") && overseas, rents && leaseReport, rents && lease];
  const chosen = (lines) => list(lines.filter((_, i) => use[i]));
  const sources = sourcesOf(use.filter(Boolean).flatMap(sourcesFor), lang);
  const moved = leaseOnly ? "" : pick(lang, "A last day for reporting the move that falls on a Saturday, a Sunday or a public holiday moves to the next working day.", "전입신고의 마지막 날이 토요일, 일요일, 공휴일이면 다음 근무일까지입니다.", "Si el último día para declarar la mudanza cae en sábado, domingo o festivo, pasa al siguiente día laborable.");
  if (lang !== "en") {
    const TASKS = lang === "ko" ? KOREAN_TASKS : TASKS_ES, rent = words?.home === "rents" ? "" : IF_RENT[lang];
    const say = (ko, es, rule, text) => (lang === "ko" ? `${ko} ${rule.days}일 안에 신고합니다. ${text}` : `${es} ${rule.days} días desde la mudanza. ${text}`);
    const signed = leaseCase?.due ? ` ${taskText(leaseCase, "", lang).due}` : "";
    return [chosen([say("대한민국 국민은 전입한 날부터", "Con nacionalidad coreana tienes", citizen, TASKS.citizen), say("등록외국인은 전입한 날부터", "Como residente extranjero registrado tienes", foreigner, TASKS.foreigner), say("국내거소신고를 한 외국국적동포는 거소를 옮긴 날부터", "Como coreano con nacionalidad extranjera y tarjeta F-4 tienes", overseas, TASKS.overseas), `${rent}${TASKS.leaseReport}${signed}`, `${rent}${TASKS.lease}`]), moved, sources].filter(Boolean).join("\n\n");
  }
  const say = (who, rule) => `${who} have ${rule.days} days from the move. ${stop(rule.task)} ${stop(rule.bring)}`;
  const rent = (rule, task) => `${words?.home === "rents" ? "" : IF_RENT.en}${stop(rule.task)} ${task?.due ? `${task.late ? `The last day was ${task.due.label}${countedFrom(task)}. Do it as soon as you can.` : `Do it by ${task.due.label}${countedFrom(task)}.`} ${stop(task.note)}` : `${stop(rule.when)} ${stop(rule.bring)}`}`;
  return [chosen([say("Korean citizens", citizen), say("Registered foreign residents", foreigner), say("Koreans with a foreign nationality and a domestic residence card", overseas), rent(leaseReport, leaseCase), rent(lease)]), moved, sources].filter(Boolean).join("\n\n");
}

export function about(result, lang) {
  const city = result.phones[0];
  return pick(lang,
    `I can help with ${result.helpsWith.join("; ")}.\n\nI cannot ${result.cannot.join("; ")}. ${result.note} For anything else, call the ${city.name}: ${city.number}.`,
    "안양에서 물건을 버리는 방법, 안양과 바로 옆 군포 금정역까지 8개 역의 1호선·4호선 이용, 이사 신고와 체크리스트를 도와드립니다. 수거 예약, 수수료 납부, 신고 접수는 할 수 없습니다. 안양시 공식 사이트가 아닙니다. 다른 문의는 안양시 콜센터 031-8045-7000으로 하세요.",
    "Puedo ayudarte con esto: cómo tirar cosas en Anyang; viajes en metro entre ocho estaciones de Anyang y alrededores en las líneas 1 y 4; la declaración de la mudanza y del contrato de alquiler, el sello del contrato y una lista con plazos.\n\nNo puedo pedir recogidas, pagar tarifas ni presentar declaraciones, y no sé horarios de trenes, autobuses ni recogida de basura. Este no es un sitio oficial de la ciudad. Para lo demás, llama a la ciudad de Anyang: 031-8045-7000.");
}

/** What the page says when it has nothing for a thing. A price or a claim in the visitor's words is not said again. */
const nameOnly = (asked) => (/\d{3}|[₩$€]|won\b|원/i.test(asked) ? "" : asked);
export function noEntry(asked, lang) {
  const name = nameOnly(asked);
  if (lang === "ko") return `${name ? `“${name}”: ` : ""}이 사이트에는 그 품목의 정보가 없습니다. 안양시 콜센터 031-8045-7000에 물어보세요.`;
  if (lang === "es") return `${name ? `**${name}**: ` : ""}Este sitio no tiene información sobre eso. Pregunta al centro de llamadas de la ciudad de Anyang: 031-8045-7000.`;
  return `${name ? `**${name}**: ` : ""}This site has no entry for that. Ask the Anyang City call center: 031-8045-7000.`;
}

/** Why the desk refused, in the visitor's language. The page's own boxes use it too. */
export function refusalText(result, language) {
  const lang = codeOf(language), city = result.city === "another city" ? pick(lang, "", "다른 도시", "otra ciudad") : lang === "ko" ? koreanTown(result.city) : result.city;
  if (result.field === "item") return result.asked ? noEntry(result.asked, lang) : pick(lang, stop(result.reason), "버릴 물건 하나를 적어 주세요. 예: 소파.", "Escribe una sola cosa para tirar, por ejemplo: sofá.");
  if (result.field === "city" && result.abroad && lang !== "en") return pick(lang, "", `이 사이트는 안양시 규정만 알고 있는데 ${city} 이야기를 하셨습니다. 그곳의 규정은 이 사이트에 없으니 그 도시에 물어보세요. 집이 안양에 있으면 그렇게 알려 주세요.`, `Este sitio solo conoce las normas de Anyang y has nombrado ${city}. No tiene nada sobre ese lugar: pregunta en esa ciudad. Si tu casa está en Anyang, dímelo.`);
  if (result.field === "city") return lang === "en" ? result.reason : result.known
    ? pick(lang, "", `이 사이트는 안양시 규정만 알고 있는데 ${city} 이야기를 하셨습니다. 쓰레기, 수도요금, 신고의 규정과 담당 기관은 도시마다 다릅니다. 그 도시의 시청이나 구청에 묻거나, 전국 정부민원 안내 110에 전화하세요. 집이 안양에 있으면 그렇게 알려 주세요.`, `Este sitio solo conoce las normas de Anyang y has nombrado ${city}. Cada ciudad tiene sus propias normas y oficinas para la basura, el agua y las declaraciones. Pregunta en esa ciudad o llama al 110, la línea de ayuda del gobierno para todas las ciudades. Si tu casa está en Anyang, dímelo.`)
    : pick(lang, "", `${result.city}이(가) 안양에 있나요? 이 사이트는 안양시 규정만 알고 있고 그곳은 모릅니다. 안양이면 “네, 안양이에요”라고 알려 주세요. 아니면 그 도시에 물어보세요. 한국 안이면 전국 정부민원 안내 110에 전화해도 됩니다.`, `¿${result.city} está en Anyang? No conozco ese lugar y este sitio solo conoce las normas de Anyang. Si está en Anyang, responde «sí, en Anyang». Si no, pregunta en esa ciudad. Dentro de Corea también puedes llamar al 110, la línea de ayuda del gobierno.`);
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
  if (result.rules) return result.yourCase ? checklist(result.yourCase, lang, true) : result.checklist.length && !words ? checklist(result, lang) : rules(result, lang, words);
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

export function topicsText(ids, language) {
  const lang = codeOf(language);
  return ids.length ? [...ids.map((id) => TOPICS[id][lang]), sourcesOf(ids.flatMap((id) => TOPICS[id].sources).map((name) => SOURCES[name]), lang)].join("\n\n") : "";
}

const PART = { en: "**The other part of your question.** ", ko: "**질문의 다른 부분.** ", es: "**La otra parte de tu pregunta.** " };
/** The fixed referral. `beside`: other parts of the same message were answered. */
export const noFacts = (language, beside = false) => { const lang = codeOf(language); return (beside ? PART[lang] : "") + NO_FACTS[lang]; };

const WHOSE = {
  en: { head: "**Who reports a move, and by when.** It goes by the card of each person who moves. These are the rules side by side.", days: (n) => `${n} days from the move`, last: (move, due, late) => ` For a move on ${move} the last day ${late ? "was" : "is"} ${due}.`, rest: "A last day on a Saturday, a Sunday or a public holiday moves to the next working day.",
    foreigner: ["Registered foreign resident (외국인등록증)", "Where: the community center, the district office (구청) or city hall of the new address, its immigration office, or online at www.hikorea.go.kr within the term. With: the residence card, the passport and a paper that shows the address. Late: a criminal fine (벌금) of up to 1,000,000 won is possible, and only the immigration office takes the report."],
    overseas: ["F-4 with a domestic residence card (국내거소신고증)", "Where: the community center, the district office (구청) or city hall of the new address, its immigration office, or online at www.hikorea.go.kr within the term. With: the domestic residence card, the passport and a paper that shows the address. Late: a fine (과태료) of up to 2,000,000 won is possible, and only the immigration office takes the report."],
    citizen: ["Korean citizen (대한민국 국민)", "Where: the community center (행정복지센터) of the new neighborhood or gov.kr. A Korean registered as living or staying abroad (재외국민, 해외체류자) has to go to the center. With: the ID card. Late without a good reason: a fine (과태료) of up to 50,000 won."],
    none: "**Card not issued yet, run out or lost, or no registration:** this site has no last day and no fine for that. The Immigration Contact Center answers: 1345." },
  ko: { head: "**이사 신고는 누가 언제까지 하나요.** 이사하는 사람이 가진 자격에 따라 다릅니다. 자격별 규정은 다음과 같습니다.", days: (n) => `이사한 날부터 ${n}일 안`, last: (move, due, late) => ` ${move} 이사라면 마지막 날은 ${due}${late ? "이었습니다" : "입니다"}.`, rest: "마지막 날이 토요일, 일요일, 공휴일이면 다음 근무일까지입니다.",
    foreigner: ["등록외국인(외국인등록증)", "새 주소의 행정복지센터, 구청, 시청 또는 관할 출입국·외국인관서에서 신고할 수 있습니다. 기한 안에는 하이코리아(www.hikorea.go.kr)에서 온라인 신고도 가능합니다. 외국인등록증, 여권, 주소를 보여 주는 서류를 가져갑니다. 늦으면 100만원 이하의 벌금에 처해질 수 있고, 출입국·외국인관서에서만 신고를 받습니다."],
    overseas: ["국내거소신고를 한 F-4(국내거소신고증)", "새 주소의 행정복지센터, 구청, 시청 또는 관할 출입국·외국인관서에서 신고할 수 있습니다. 기한 안에는 하이코리아(www.hikorea.go.kr)에서 온라인 신고도 가능합니다. 국내거소신고증, 여권, 주소를 보여 주는 서류를 가져갑니다. 늦으면 200만원 이하의 과태료가 나올 수 있고, 출입국·외국인관서에서만 신고를 받습니다."],
    citizen: ["대한민국 국민", "신고하는 곳은 새 동네 행정복지센터나 정부24입니다. 재외국민과 해외체류자는 행정복지센터를 방문해야 합니다. 신분증을 가져갑니다. 정당한 사유 없이 늦으면 5만원 이하의 과태료가 나올 수 있습니다."],
    none: "**카드가 아직 안 나왔거나 만료·분실된 경우, 등록을 하지 않은 경우:** 이 사이트에는 그 경우의 기한과 벌금이 없습니다. 외국인종합안내센터 1345에서 알려 줍니다." },
  es: { head: "**Quién declara la mudanza y hasta cuándo.** Depende de la tarjeta de cada persona que se muda. Estas son las normas, una al lado de otra.", days: (n) => `${n} días desde la mudanza`, last: (move, due, late) => ` Para una mudanza el ${move}, el último día ${late ? "fue" : "es"} el ${due}.`, rest: "Un último día en sábado, domingo o festivo pasa al siguiente día laborable.",
    foreigner: ["Residente extranjero registrado (외국인등록증)", "Dónde: el centro comunitario, la oficina del distrito (구청) o el ayuntamiento de la nueva dirección, su oficina de inmigración o, dentro del plazo, en línea en www.hikorea.go.kr. Con: la tarjeta de residencia, el pasaporte y un documento que muestre la dirección. Tarde: puede haber una multa penal (벌금) de hasta 1,000,000 wones, y solo la oficina de inmigración acepta la declaración."],
    overseas: ["F-4 con tarjeta de residencia nacional (국내거소신고증)", "Dónde: el centro comunitario, la oficina del distrito (구청) o el ayuntamiento de la nueva dirección, su oficina de inmigración o, dentro del plazo, en línea en www.hikorea.go.kr. Con: la tarjeta de residencia nacional, el pasaporte y un documento que muestre la dirección. Tarde: puede haber una multa (과태료) de hasta 2,000,000 wones, y solo la oficina de inmigración acepta la declaración."],
    citizen: ["Nacionalidad coreana (대한민국 국민)", "Dónde: el centro comunitario (행정복지센터) del nuevo barrio o gov.kr. Un coreano registrado como residente o ausente en el extranjero (재외국민, 해외체류자) tiene que ir al centro. Con: el documento de identidad. Tarde sin causa justificada: una multa (과태료) de hasta 50,000 wones."],
    none: "**Tarjeta aún no emitida, caducada o perdida, o sin registro:** este sitio no tiene plazo ni multa para ese caso. Lo dice el centro de atención de inmigración: 1345." },
};
/** The rules by status, for a message with more than one person or status, or an uncertain one. Nobody in it is told which is theirs. `plans`: the moving plan of each status when the day is known. */
export function byStatus(plans, language) {
  const lang = codeOf(language), words = WHOSE[lang];
  const row = (kind) => { const plan = plans[kind], task = plan?.ok && plan.checklist[0]; return `- **${words[kind][0]}:** ${words.days(MOVE[kind].days)}.${task ? words.last(dateIn(plan.move.date, lang), dateIn(task.due, lang), task.late) : ""} ${words[kind][1]}`; };
  return [words.head, [row("foreigner"), row("overseas"), row("citizen"), `- ${words.none}`].join("\n"), words.rest, sourcesOf(["foreigners", "latefine", "gov24overseas", "late", "hikorea", "latef4", "movein", "registeract"].map((name) => SOURCES[name]), lang)].join("\n\n");
}

const SCOPE = {
  en: "**For homes and things in Anyang.** Anywhere else in Korea, ask that town's office or 110.",
  ko: "**안양에 있는 집과 물건에 대한 안내입니다.** 다른 곳이면 그곳 시·군·구청이나 110에 물어보세요.",
  es: "**Para casas y cosas en Anyang.** En otro lugar de Corea, pregunta en la oficina de esa ciudad o al 110.",
};
const SCOPE_SHORT = { en: "**For Anyang only.**", ko: "**안양 기준입니다.**", es: "**Solo para Anyang.**" };
/** Once the whole line has stood in a visit, a short one does. */
export const shortScope = (language) => SCOPE_SHORT[codeOf(language)];
/** The first line of every answer that names an office, a number, a price or a booking of Anyang. */
export const scopeOf = (language) => SCOPE[codeOf(language)];

const BAGS = {
  en: { general: "Standard city bag (일반용 종량제봉투)", food: "Food waste bag (음식물용)", reuse: "Reusable shopping bag that is a city bag (재사용 종량제봉투)", workshop: "Bag for home workshops (가내공업용)", sack: "Non-burnable waste sack (불연성마대)", won: (price) => `${price.toLocaleString("en-US")} won`, no: (size, near, kind) => `A ${size} L ${kind === "sack" ? "sack" : "bag"} is not sold. The next sizes: ${near}.`, head: "**What one city bag costs.**", all: "All sizes" },
  ko: { general: "일반용 종량제봉투", food: "음식물용 봉투", reuse: "재사용 종량제봉투", workshop: "가내공업용 봉투", sack: "불연성 마대", won: (price) => `${price.toLocaleString("en-US")}원`, no: (size, near, kind) => `${size}L ${kind === "sack" ? "마대는 판매하지" : "봉투는 팔지"} 않습니다. 가까운 크기는 ${near}입니다.`, head: "**종량제봉투 한 장 값.**", all: "전체 크기" },
  es: { general: "Bolsa oficial normal (일반용 종량제봉투)", food: "Bolsa para restos de comida (음식물용)", reuse: "Bolsa de compra reutilizable que vale como bolsa oficial (재사용 종량제봉투)", workshop: "Bolsa para talleres en casa (가내공업용)", sack: "Saco para residuos no combustibles (불연성마대)", won: (price) => `${price.toLocaleString("en-US")} wones`, no: (size, near, kind) => `No se vende ${kind === "sack" ? "ningún saco" : "ninguna bolsa"} de ${size} L. Los tamaños más cercanos: ${near}.`, head: "**Lo que cuesta una bolsa oficial.**", all: "Todos los tamaños" },
};
export function bagText(tables, language) {
  const words = BAGS[codeOf(language)], one = ([size, price]) => `${size} L ${words.won(price)}`;
  return [words.head, tables.map(({ kind, rows, asked }) => `- **${words[kind]}:** ${[...asked.map((item) => (item.price ? `${one([item.liters, item.price])}.` : words.no(item.liters, item.near.map(one).join(", "), kind))), `${words.all}: ${rows.map(one).join(", ")}.`].join(" ")}`).join("\n"), sourcesOf([SOURCES.oldbags], codeOf(language))].join("\n\n");
}
