// Draws the page and connects its controls to the desk.
import { ITEMS, LINES, SOURCES, STATIONS } from "./data.js";
import { countedFrom, desk } from "./desk.js";
import { fold } from "./things.js";
import { calendarFile, dated } from "./calendar.js";
import { PAGE } from "./page-text.js";
import { ITEMS_ES } from "./spanish.js";
import { clearLines, planLines } from "./site-actions.js";
import { doubtLines, doubtMark, refusalText, rideText, scopeOf, taskText, wasteNotice, wasteText } from "./plain.js";
import { chineseOf, dress, into, textOf } from "./tongue-speak.js";
import { languageOf } from "./visitor.js";

const $ = (id) => document.getElementById(id);

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((child) => child !== null && child !== undefined));
  return node;
}
const ko = (text, className = "") => el("span", { lang: "ko", className }, text);


// `tongue`: Chinese or Vietnamese. Then `lang` is "en", and the English that was drawn is put into that language.
let lang = "en", tongue = "";
const word = (key, n, own = lang) => into(PAGE[own][key] || PAGE.en[key], own === "en" ? tongue : "").replace("{n}", n);
/** The official pages. Their titles are ours and in English, so elsewhere the address says whose page it is. */
const links = (sources, own = lang) => el("span", { className: "src" }, ...[...new Map(sources.map((source) => [source.url, source])).values()].map((source) => el("a", { href: source.url, target: "_blank", rel: "noopener" }, own === "en" ? (tongue ? `${textOf("K.source", tongue)}: ${new URL(source.url).host}` : source.title) : `${own === "ko" ? "공식 안내" : "Página oficial"}: ${new URL(source.url).host}`)));
const taskLines = (task, status) => taskText(task, status, lang);
let lastWaste = null;

/** A Korean or Spanish name gets its answer in that language, whatever the page is set to. */
function drawWaste(result, own = lang) {
  lastWaste = [result, own];
  const box = $("waste-result");
  box.replaceChildren();
  if (!result.ok) {
    box.append(el("p", { className: "error", lang: own }, refusalText(result, own)));
    return;
  }
  // Two things in one lookup are two answers.
  const shown = result.every ? result.matches : result.matches.slice(0, 1), others = result.matches.slice(shown.length);
  if (shown.length) box.append(el("p", { className: "scope", lang: own }, scopeOf(own).replaceAll("**", "")));
  for (const item of shown) {
  const text = wasteText(item, own);
  box.append(
    el("article", { className: `label ${item.wayId}`, lang: own },
      el("header", {}, el("strong", {}, text.way), own === "ko" ? null : ko(item.way.ko)),
      el("h3", {}, text.name, " ", own === "ko" ? null : ko(item.ko)),
      el("ol", {}, ...text.steps.map((step) => el("li", {}, step))),
      ...text.extra.map((line) => el("p", { className: line === item.not ? "not" : "price" }, line)),
      el("blockquote", {}, ko(item.city), " ", links([item.source, ...(item.fee?.lines || []).map((line) => line.page), ...item.more].filter(Boolean), own)),
    ),
  );
  }
  if (others.length) {
    box.append(el("p", { className: "others" }, word("other", 0, own), " ", ...others.flatMap((other, i) => {
      const pick = el("button", { type: "button", className: "link" }, wasteText(other, own).name);
      pick.addEventListener("click", () => drawWaste({ ok: true, matches: [other, ...result.matches.filter((one) => one !== other)] }, own));
      return i ? [word("or", 0, own), pick] : [pick];
    }), own === "ko" ? "" : "?"));
  }
}

function drawRide() {
  const [from, to] = [$("ride-from").value, $("ride-to").value];
  const plan = desk.planRoute(from, to);
  const box = $("ride-result");
  if (!plan.ok) {
    box.replaceChildren(el("p", { className: "error" }, lang === "en" ? plan.reason : { ko: "서로 다른 두 역을 고르세요.", es: "Elige dos estaciones distintas." }[lang]));
    return;
  }
  const text = rideText(plan, lang);
  const rides = plan.rides.map((ride, i) => {
    const { stops } = LINES[ride.line];
    const at = (name) => stops.findIndex((id) => STATIONS[id].en === name);
    const [a, b] = [at(ride.from.en), at(ride.to.en)];
    const passed = stops.slice(Math.min(a, b), Math.max(a, b) + 1);
    if (a > b) passed.reverse();
    return el("div", { className: `ride line${ride.line}` },
      el("p", {}, el("b", { className: "badge" }, String(ride.line)), lang === "en" ? ` Line ${ride.line}, ${ride.direction}, ${ride.stops} ${ride.stops === 1 ? "stop" : "stops"}` : ` ${text.rides[i]}`),
      el("ol", {}, ...passed.map((id) => el("li", {}, STATIONS[id].en, ko(STATIONS[id].ko)))));
  });
  box.replaceChildren(...rides, el("p", { className: "fine" }, [text.change, text.note].filter(Boolean).join(" ")));
}

/** What a task says under its tick box, in the page's language. */
function taskBody(task, status) {
  const local = taskLines(task, status);
  const day = local ? (local.due ? el("b", { className: "when" }, local.due) : null)
    : task.due ? el("time", { dateTime: task.due.date }, lang === "en" ? `${task.late ? "The last day was" : "By"} ${task.due.label}${countedFrom(task)}` : task.due.date) : task.when ? el("b", { className: "when" }, task.when) : null;
  return [day, task.doubt ? el("b", { className: "when error" }, doubtMark(lang)) : null, !local && task.note ? el("p", {}, task.note) : null, task.source ? el("p", {}, links([task.source, ...(task.more || [])])) : null];
}

function drawChecklist() {
  const { checklist, version, move } = desk.getPlan();
  const box = $("checklist");
  if (!checklist.length) {
    box.replaceChildren(el("p", { className: "fine" }, word("empty")));
    return;
  }
  const rows = checklist.map((task) => {
    const text = taskLines(task, move?.status)?.text || task.text;
    const tick = el("input", { type: "checkbox", checked: task.done });
    tick.addEventListener("change", () => desk.setDone(task.id, tick.checked));
    const remove = el("button", { type: "button", className: "link" }, word("remove"));
    remove.setAttribute("aria-label", `${word("remove")}: ${text}`);
    remove.addEventListener("click", () => desk.removeTask(task.id));
    return el("li", { className: task.done ? "done" : "" }, el("label", {}, tick, el("span", {}, text)), ...taskBody(task, move?.status), remove);
  });
  const clear = el("button", { type: "button", className: "link" }, word("clear"));
  clear.addEventListener("click", () => {
    for (let shown = null; ;) {
      const check = desk.checkClear(version); if (!check.ok) return;
      const lines = clearLines(check).map((text) => `- ${into(text, tongue)}`).join("\n");
      if (lines === shown) return void desk.clearTasks(version);
      if (!window.confirm(`${word("sureClear", checklist.length)}\n\n${lines}`)) return;
      shown = lines;
    }
  });
  const save = el("button", { type: "button", className: "quiet", id: "save-calendar" }, word("calendar"));
  save.addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([calendarFile(desk.getPlan().checklist, move?.status, lang)], { type: "text/calendar;charset=utf-8" }));
    el("a", { href: url, download: "anyang-deadlines.ics" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });
  const doubts = doubtLines(desk.getPlan(), lang).map((line) => el("p", { className: "error" }, line));
  box.replaceChildren(...doubts, el("ul", {}, ...rows), ...(dated(checklist).length ? [save, el("p", { className: "fine" }, word("calendarNote"))] : []), clear);
  dress(box, tongue);
}

/** Tasks shown beside the list, without touching it. */
const shown = (tasks, status, ...more) => [el("ul", {}, ...tasks.map((task) => el("li", {}, el("b", {}, taskLines(task, status)?.text || task.text), ...taskBody(task, status)))), ...more.filter(Boolean).map((line) => el("p", { className: "fine" }, line))];
let redrawDates = () => {}, redrawLease = () => {};

/** The days without collection, above the waste box, until they are over. */
function drawNotice() {
  const notice = wasteNotice(desk.today(), lang), box = $("waste-notice"); box.hidden = !notice;
  box.replaceChildren(...(notice ? [`${into(notice.text, tongue)} `, links([notice.source])] : []));
}
document.addEventListener("visibilitychange", drawNotice);

/** Puts the whole page in one language. English is what index.html holds. */
const english = new Map();
function speak(next) {
  tongue = next === "zh" ? chineseOf() : next === "vi" ? "vi" : ""; lang = tongue ? "en" : next;
  document.documentElement.lang = tongue || next;
  for (const node of document.querySelectorAll("[data-t]")) {
    if (!english.has(node)) english.set(node, node.textContent);
    node.textContent = PAGE[lang][node.dataset.t] || (tongue ? textOf(`J.${node.dataset.t}`, tongue) : english.get(node));
  }
  for (const button of $("langs").children) button.setAttribute("aria-pressed", String(button.dataset.lang === next));
  $("waste-item").placeholder = word("placeholder");
  $("task-text").placeholder = word("ownPlaceholder");
  $("move-error").textContent = "";
  drawNotice(); drawChecklist(); drawRide(); redrawDates(); redrawLease();
  if (lastWaste) drawWaste(lastWaste[0]);
}

/** The form shows the move the list was made for, also when the assistant planned it. */
function showMove() {
  const { move } = desk.getPlan();
  if (!move) return;
  $("move-date").value = move.date.date;
  $("move-status").value = move.status;
  $("move-renting").checked = move.renting;
  $("move-signed").value = move.signed || "";
  $("move-signed-label").hidden = !move.renting;
}

function start() {
  for (const [select, chosen] of [[$("ride-from"), "anyang"], [$("ride-to"), "beomgye"]]) {
    for (const [id, name] of Object.entries(STATIONS)) {
      select.append(el("option", { value: id, selected: id === chosen }, `${name.en} ${name.ko}${name.city ? ` (in ${name.city})` : ""}`));
    }
    select.addEventListener("change", drawRide);
  }
  $("waste-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = $("waste-item").value, own = languageOf(text);
    const result = desk.findDisposal(text);
    // "colchon" without its accent is Spanish too: only the Spanish names hold it.
    const name = fold(text.toLowerCase().trim()), id = result.matches?.[0].id;
    const spanish = ITEMS_ES[id]?.words?.includes(name) && !ITEMS.find((item) => item.id === id).words.includes(name);
    drawWaste(result, own === "ko" || own === "es" ? own : spanish ? "es" : lang);
  });
  const wish = () => ({ moveDate: $("move-date").value, status: $("move-status").value, renting: $("move-renting").checked, signed: $("move-renting").checked ? $("move-signed").value : "" });
  $("langs").addEventListener("click", (event) => { const next = event.target.dataset.lang; if (next) speak(next); });
  $("ride-form").addEventListener("submit", (event) => event.preventDefault());
  $("move-date").value = desk.getPlan().today.date;
  $("move-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const wanted = wish();
    const lines = (tasks) => tasks.map((text) => `- ${into(text, tongue)}`).join("\n");
    for (let shown = null; ;) {
      const preview = desk.previewMove(wanted), text = preview.ok && preview.replaces.length && !preview.same ? `${word("replace")}\n\n${word("goes")}:\n${lines(preview.replaces)}\n\n${word("comes")}:\n${lines(planLines(preview))}` : "";
      if (!text || text === shown) break;
      if (!window.confirm(text)) return showMove();
      shown = text;
    }
    const result = desk.planMove(wanted);
    redrawDates = () => {}; $("move-dates").replaceChildren();
    $("move-error").textContent = result.ok ? (result.overdue ? word("late") : "") : into(refusalText(result, lang), tongue);
  });
  $("move-renting").addEventListener("change", () => { $("move-signed-label").hidden = !$("move-renting").checked; });
  $("move-only").addEventListener("click", () => {
    const wanted = wish();
    redrawDates = () => {
      const result = desk.previewMove(wanted);
      $("move-error").textContent = result.ok ? "" : into(refusalText(result, lang), tongue);
      $("move-dates").replaceChildren(...(result.ok ? shown(result.checklist, wanted.status, result.overdue ? word("late") : "", word("noChange")) : []));
      dress($("move-dates"), tongue);
    };
    redrawDates();
  });
  $("lease-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const signed = $("lease-signed").value;
    redrawLease = () => $("lease-result").replaceChildren(...shown([desk.leaseTask(signed)], "", signed ? "" : word("signFirst"))) || dress($("lease-result"), tongue);
    redrawLease();
  });
  $("task-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const result = desk.addTask({ text: $("task-text").value });
    $("move-error").textContent = result.ok ? "" : lang === "en" ? result.reason : refusalText(result, lang);
    if (result.ok) $("task-text").value = "";
  });
  for (const source of Object.values(SOURCES)) {
    $("sources").append(el("li", {}, el("a", { href: source.url, target: "_blank", rel: "noopener" }, source.title)));
  }
  desk.onChange(drawChecklist);
  // A list that stays open overnight is read anew: after its last day a task names another office.
  let day = desk.getPlan().today.date;
  const newDay = () => { const { date } = desk.getPlan().today; if (date !== day) { day = date; drawChecklist(); redrawDates(); redrawLease(); } };
  setInterval(newDay, 60_000); document.addEventListener("visibilitychange", newDay); window.addEventListener("focus", newDay);
  desk.onChange(showMove);
  showMove();
  drawChecklist();
  drawRide();
  drawWaste(desk.findDisposal("sofa"));
  if (/^#(?:ko|es|zh|vi)$/.test(location.hash)) speak(location.hash.slice(1));
}

start();
