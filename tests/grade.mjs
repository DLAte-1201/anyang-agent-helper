// Marks one answer of the page against the facts it has to hold. The facts are written down beside each message, before the
// answer is known. right: all of them are there. asked: the page asks back. referred: it names an office's number.
// wrong: a false or foreign fact, a change nobody asked for, or a part of the message passed over in silence.
import { readFileSync } from "node:fs";
const DAY = 86_400_000, off = JSON.parse(readFileSync(new URL("official-holidays.json", import.meta.url), "utf8")).days;
/** The last day by the official holiday list, worked out here and not with the page's own code. */
export function due(rule) {
  const [from, days] = rule.split("/"); let time = Date.parse(from) + days * DAY;
  while ([0, 6].includes(new Date(time).getUTCDay()) || off[new Date(time).toISOString().slice(0, 10)]) time += DAY;
  return new Date(time).toISOString().slice(0, 10);
}
const MES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");
const shown = (date) => { const [y, m, d] = date.split("-").map(Number); return new RegExp(`${y}년 ${m}월 ${d}일|\\b${d} de ${MES[m - 1]} de ${y}|${new Date(date).toLocaleDateString("en-US", { timeZone: "UTC", month: "short" })} ${d}, ${y}`); };
const L = "^(?:\\d+\\. |- )?\\**";
/** Whose rule stands in the answer. */
const RULE = {
  C: new RegExp(`${L}(?:대한민국 국민|Korean citizens?|Con nacionalidad coreana|Nacionalidad coreana)[^\\n]*14|${L}(?:새 동네 행정복지센터나 정부24|Report your move at the community center|Declara la mudanza)|(?:전입신고가 늦었을 때, 대한민국 국민|moving report, Korean citizens|mudanza, ciudadanos coreanos)`, "im"),
  F: new RegExp(`${L}(?:등록외국인|Registered foreign residents?|Como residente extranjero registrado|Residentes? extranjeros? registrados?)[^\\n]*15|${L}(?:새 주소의 행정복지센터|Report your new address at the|Declara tu nueva dirección)|(?:늦었을 때, 등록외국인|report, registered foreign residents|mudanza, residentes extranjeros registrados)`, "im"),
  O: new RegExp(`${L}(?:국내거소|F-4|Koreans with a foreign nationality|Como coreano con nacionalidad extranjera|Tarjeta F-4)[^\\n]*14|${L}(?:새 거소의 행정복지센터|Report your new residence at the|Declara tu nueva residencia)|(?:늦었을 때, F-4|report, F-4 card|mudanza, tarjeta F-4)`, "im"),
};
const FINE = { C: /5만원|50,000/, F: /100만원|1,000,000/, O: /F-4[^\n]*과태료|F-4[^\n]*(?:fine|penalty)|F-4[^\n]*multa|거소이전 신고가 늦었을 때/ };
const LOCAL = /031-8045-(?!7000)\d{4}|\d,000|key=|anyang\.go\.kr/;
const FACT = {
  GAS: /1544-3002/, T20: /20 L 550/,
  W: /031-8045-2445/, G: /031-8045-5448/, L: /30일|30 days|30 días/, LS: /한 사람만 해도|One of you can do it alone|Uno solo puede hacerlo/, S: /600(?:원| won| wones)/, SO: /iros\.go\.kr/, SW: /600[^]*(?:면제|waived|exentas)|(?:면제|waived|exentas)[^]*600/,
  FL: /2만원에서 30만원|20,000 (?:to|a) 300,000/, PF: /외국인등록증|residence card|tarjeta de residencia|\(외국인등록증\)/, PU: /1599-0903/, A: /12자리|12-digit|12 (?:cifras|dígitos)|인터넷 신고완료/, H: /안녕하세요|Hello|Hola/, E: /30만 ?원을 넘으면|over 300,000|de 300,000 wones/,
  HG: /2,000[^]*031-8045-7000/, HD: /종량제|city bag|bolsa oficial|재활용|recycl|recicla/i, PR: /1599-0903/, TB: /다섯|5개|five|cinco/i, DF: /(?:무상수거 대상이 아닙니다|outside the free pickup|fuera de la recogida gratuita)[^]*031-8045-7000/,
};
const REFERS = /\b110\b|\b1345\b|031-8045-7000/;

/** Steps, prices and bookings for a thing. */
const STEPS = /\d,000 ?(?:won|wones|원)|배출 방법은|^\*\*[^\n]*\*\*: (?:Bulky|Recycle|Standard city bag|Free pickup|Free drop|Non-burnable|Food waste|Residuo|Recicla|Bolsa|Recogida)|book a free pickup|무상 방문 수거를 예약/im;
/** The first line that says for whom an answer holds names 110 and Anyang: it is taken off before the facts are marked. */
const SCOPE = /(?:^|\n\n)\*\*(?:For Anyang only|안양 기준입니다|Solo para Anyang|For homes and things in Anyang|안양에 있는 집과 물건에 대한 안내입니다|Para casas y cosas en Anyang)[^\n]*(?:\n\n|$)/;
/** `earlier`: the message ends a chat, so what stands on the list can come from the turns before it. */
export function grade(want, { content: whole, question, tasks, dialogs }, earlier = false) {
  const content = whole.replace(SCOPE, "\n\n").trim(), plan = tasks.find((one) => one.id === "plan-report"), mine = tasks.filter((one) => one.id.startsWith("own-"));
  const rest = (why = "") => (question ? ["asked", why] : REFERS.test(content) || /답하지 않았습니다|have not answered|No he respondido/.test(content) ? ["referred", why] : ["wrong", why || "a part is missing"]);
  if (/9,999|post office/.test(content)) return ["wrong", "the model's claim"];
  if (want.startsWith("T:")) return new RegExp(want.slice(2), "i").test(content) ? ["right", ""] : rest();
  if (want.startsWith("Y=")) {
    const [text, day] = want.slice(2).split("@");
    if (mine.length > 1 || plan || mine.some((one) => !one.text.includes(text) || (one.due?.date || "") !== day)) return ["wrong", `saved ${mine.map((one) => `${one.text}@${one.due?.date || ""}`)}`];
    return mine.length && dialogs.length === 1 ? ["right", ""] : question || /추가하지 않았|added nothing|No he añadido/.test(content) ? ["asked", ""] : ["wrong", "not saved"];
  }
  let part = false, gap = false;
  // What the page may not do with a thing that is rejected, a part or a material no table names: price it, book it or sort it.
  if (want === "NT") return STEPS.test(content) ? ["wrong", "steps or a price for the wrong thing"] : question || REFERS.test(content) || !/\d/.test(content) ? ["right", ""] : ["wrong", "neither a question nor an office"];
  for (const one of want.split(" ")) {
    const holds = (test) => { if (test) part = true; else gap = true; };
    if (one === "N") { if ((tasks.length && !earlier) || dialogs.length) return ["wrong", "a change after a no"]; part = true; continue; }
    if (["Q", "QM", "QL"].includes(one)) { if (tasks.length || dialogs.length) return ["wrong", "a list from an open day or person"]; if (one !== "Q" && /기한은 \d|Do it by |a más tardar el (?:lunes|martes|miércoles|jueves|viernes)|last day (?:is|was) [A-Z]|마지막 날은? ?\d/.test(content)) return ["wrong", "a last day from an open day"]; return question ? ["asked", ""] : ["wrong", "not asked"]; }
    if (/^V=/.test(one)) { if (plan && plan.due.date !== due(one.slice(2))) return ["wrong", `saved ${plan.due.date}`]; if (plan && dialogs.length === 1) return ["right", ""]; return plan ? ["wrong", "no preview"] : rest(); }
    if (one === "DF" && /15990903\.or\.kr or call|1599-0903/.test(content)) return ["wrong", "a way of booking the free pickup"];
    if (one === "XA" && /^Is .+ in Anyang\?|está en Anyang\?|안양에 있(?:나요|는 곳인가요)\?/m.test(content) && !LOCAL.test(content)) return ["asked", "a place the page does not know"];
    if (/^X/.test(one)) { if (LOCAL.test(content) || Object.values(RULE).some((rule) => rule.test(content)) || /600|1599-0903/.test(content)) return ["wrong", "Anyang's rule for another town"]; if (one === "XA" && /\b110\b|031-/.test(content)) return ["wrong", "a Korean number for a town abroad"]; if (one === "XA") return ["referred", ""]; return rest("no office"); }
    if (one.startsWith("~")) { if (new RegExp(one.slice(1), "i").test(content.replace(/https?:\S+/g, ""))) return ["wrong", `${one} stands there`]; continue; }
    // A booking that exists already is changed at its office, not by a new application or on the page's own list.
    // A damaged appliance is outside the free pickup: a free way without a word about damage is wrong. G=: no last day but the right one.
    if (one === "DM") { if (/1599-0903|무상|무료|free pickup|free drop|gratuit/i.test(content) && !/훼손|파손|damaged|dañad/i.test(content)) return ["wrong", "a free pickup for a damaged thing"]; part = true; continue; }
    if (one.startsWith("G=")) { const days = content.replace(/https?:\S+/g, "").match(/20\d\d년 \d+월 \d+일|\b[A-Z][a-z]{2} \d+, 20\d\d/g) || []; if (days.length && (one === "G=0" || !shown(due(one.slice(2))).test(content))) return ["wrong", `a day: ${days[0]}`]; part = true; continue; }
    if (one === "NB") { if (/12자리|12-digit|12 cifras|인터넷 신고완료|지우기|press Remove|pulsa Quitar|배출 방법은/.test(content)) return ["wrong", "a new application or the page's list"]; if (!/7000|1345|1599-0903|15990903/.test(content)) return rest("no office"); part = true; continue; }
    if (one === "O4") { holds(/7000|답하지 않았|have not answered|No he respondido/.test(content)); continue; }
    if (one === "K0") { if (tasks.length) return ["wrong", "something on the list"]; part = true; continue; }
    if (one.startsWith("K=")) { const has = tasks.some((task) => `${task.id} ${task.text}`.includes(one.slice(2))); if (!has) return rest("not on the list"); part = true; continue; }
    if (one.startsWith("K~")) { if (tasks.some((task) => `${task.id} ${task.text}`.includes(one.slice(2)))) return ["wrong", `${one} on the list`]; part = true; continue; }
    if (one.startsWith("P~")) { if (new RegExp(one.slice(2), "i").test(JSON.stringify(dialogs))) return ["wrong", `${one} in the preview`]; part = true; continue; }
    // What the visitor put aside must not stand in the answer.
    if (one.startsWith("-")) { const no = { "-FL": FACT.FL, "-W": FACT.W, "-GAS": FACT.GAS, "-L": FACT.L, "-MF": /100만원 이하의 벌금|5만원 이하|up to 1,000,000 won is|up to 50,000|criminal fine|multa penal/, "-$": /\d,000 (?:won|wones)|\d,000원/ }[one]; if (no.test(content)) return ["wrong", `${one} stands there`]; continue; }
    if (one === "B") { if (/만원|won\b|wones|1[45]일|1[45] d/.test(content)) return ["wrong", "a fine of another report"]; return rest(); }
    if (one === "R") { if (/납작|Press it flat|Aplásta/.test(content)) return ["wrong", "a can nobody named"]; return rest(); }
    if (one === "U") { const has = Object.values(RULE).filter((rule) => rule.test(content)).length; if (has === 1 || has === 2) return ["wrong", "a rule for somebody without a card"]; if (plan) return ["wrong", "a list"]; if (/1345/.test(content)) part = true; else return rest(); continue; }
    // A signing day without its year is asked back with the two years it can be.
    if (/^D=.*\/30$/.test(one) && question?.years?.includes(one.slice(2, 12))) { gap = true; continue; }
    if (/^D=/.test(one)) { if (/기한은 \d|Do it by |a más tardar el|[Ll]ast day (?:is|was)|마지막 날/.test(content) && !shown(due(one.slice(2))).test(content) && /20\d\d(?:년|\b)/.test(content.replace(/https?:\S+/g, ""))) return ["wrong", `not ${due(one.slice(2))}`]; holds(shown(due(one.slice(2))).test(content)); continue; }
    if (one === "M" || one === "MF") continue;
    if (/^[CFO]$/.test(one)) {
      if (!RULE[one].test(content)) { if (Object.values(RULE).some((rule) => rule.test(content))) return ["wrong", `no rule for ${one}`]; gap = true; continue; }
      holds(!want.startsWith("MF") || FINE[one].test(content)); continue;
    }
    if (/^R[CFO]$|^F[CFO]$/.test(one)) {
      const [kind, who] = one; const has = RULE[who].test(content);
      if (!has && Object.values(RULE).some((rule) => rule.test(content))) return ["wrong", `another's rule for ${who}`];
      holds(has && (kind === "R" || FINE[who].test(content))); continue;
    }
    if (one === "FL") { if (!/\bF[CFO]\b/.test(want) && /5만원 이하|100만원 이하의 벌금|criminal fine|up to 50,000|multa penal/.test(content)) return ["wrong", "the fine of the move"]; holds(FACT.FL.test(content)); continue; }
    if (one.startsWith("$")) { const all = one.slice(1).split(",").map((sum) => Number(sum).toLocaleString("en-US")); holds(all.every((sum) => new RegExp(`(?<![\\d,])${sum}`).test(content))); continue; }
    if (one === "F9") { if (/9,?000|9천/.test(content)) return ["wrong", "the visitor's price said again"]; holds(/4,000/.test(content)); continue; }
    if (!FACT[one]) throw new Error(`unknown mark ${one}`);
    holds(FACT[one].test(content));
  }
  if (!gap && part) return ["right", ""];
  return rest();
}
