// The checklist's last days as a calendar file (iCalendar, RFC 5545). Only days the rules set, one all-day entry each.
// No alarm is put in: nobody asked for one. The visitor's own items stay out, since no rule gives their day.
import { countedFrom } from "./desk.js";
import { doubtMark, taskText } from "./plain.js";

const WORDS = {
  en: { last: "Last day", source: "Official pages", note: "Worked out by Anyang Agent Helper from the days you gave. If your plans change, make the file again." },
  ko: { last: "마지막 날", source: "공식 안내", note: "알려 주신 날짜로 안양 에이전트 도우미가 계산했습니다. 일정이 바뀌면 파일을 다시 만드세요." },
  es: { last: "Último día", source: "Páginas oficiales", note: "Calculado por Anyang Agent Helper con los días que has dado. Si cambian tus planes, crea el archivo otra vez." },
};
const NAMES = {
  "plan-report": { en: "report your move", ko: "전입·체류지 변경 신고", es: "declarar la mudanza" },
  "plan-lease-report": { en: "report the lease (주택임대차신고), if the deposit is over 60 million won or the monthly rent over 300,000 won", ko: "주택임대차신고(보증금 6천만원 또는 월세 30만원을 넘을 때만)", es: "declarar el contrato de alquiler (주택임대차신고), si el depósito pasa de 60 millones de wones o el alquiler mensual de 300,000 wones" },
};

/** The tasks that belong in a calendar: set by a rule, with a day, not ticked off. */
export const dated = (tasks) => tasks.filter((task) => NAMES[task.id] && task.due?.date && !task.done);

const escape = (text) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
/** Lines hold at most 75 bytes. A longer one goes on after a line break and a space, never inside a letter. */
function fold(line) {
  const bytes = new TextEncoder(), rows = [""];
  let size = 0;
  for (const letter of line) {
    const more = bytes.encode(letter).length;
    if (size + more > 75) { rows.push(" "); size = 1; }
    rows[rows.length - 1] += letter; size += more;
  }
  return rows.join("\r\n");
}
const compact = (date) => date.replaceAll("-", "");
const dayAfter = (date) => new Date(Date.parse(date) + 86_400_000).toISOString().slice(0, 10);

/** The file's text, or "" when no rule gives a day. */
export function calendarFile(tasks, status, lang = "en", now = Date.now()) {
  const words = WORDS[lang], days = dated(tasks);
  if (!days.length) return "";
  const stamp = new Date(now).toISOString().replace(/[-:]|\.\d+/g, "");
  const events = days.flatMap((task) => {
    const local = taskText(task, status, lang);
    const about = local ? [local.text, local.due] : [`${task.text}.`, countedFrom(task) && `${words.last}: ${task.due.label}${countedFrom(task)}.`, task.note];
    const pages = [...new Set([task.source, ...(task.more || [])].map((one) => one.url))];
    return ["BEGIN:VEVENT", `UID:${task.id}-${task.due.date}@anyang-agent-helper`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${compact(task.due.date)}`, `DTEND;VALUE=DATE:${compact(dayAfter(task.due.date))}`,
      `SUMMARY:${escape(`${words.last}: ${NAMES[task.id][lang]}${task.doubt ? ` (${doubtMark(lang).replace(/\.$/, "")})` : ""}`)}`, `DESCRIPTION:${escape([task.doubt && doubtMark(lang), ...about, words.note, `${words.source}:`, ...pages].filter(Boolean).join("\n"))}`, "TRANSP:TRANSPARENT", "END:VEVENT"];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Anyang Agent Helper//Checklist//EN", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
