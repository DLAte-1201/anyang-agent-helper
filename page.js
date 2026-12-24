// Draws the page and connects its controls to the desk.
import { LINES, SOURCES, STATIONS } from "./data.js";
import { desk } from "./desk.js";

const $ = (id) => document.getElementById(id);

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((child) => child !== null && child !== undefined));
  return node;
}
const ko = (text, className = "") => el("span", { lang: "ko", className }, text);

const links = (sources) => el("span", { className: "src" }, ...sources.map((source) => el("a", { href: source.url, target: "_blank", rel: "noopener" }, source.title)));

function drawWaste(result) {
  const box = $("waste-result");
  box.replaceChildren();
  if (!result.ok) {
    box.append(el("p", { className: "error" }, result.reason));
    return;
  }
  const [item, ...others] = result.matches;
  box.append(
    el("article", { className: `label ${item.wayId}` },
      el("header", {}, el("strong", {}, item.way.en), ko(item.way.ko)),
      el("h3", {}, item.en, " ", ko(item.ko)),
      el("ol", {}, ...item.steps.map((step) => el("li", {}, step))),
      item.not ? el("p", { className: "not" }, item.not) : null,
      item.tip ? el("p", {}, item.tip) : null,
      el("blockquote", {}, ko(item.city), " ", links([item.source, ...item.more])),
    ),
  );
  if (others.length) {
    box.append(el("p", { className: "others" }, "Or did you mean ", ...others.flatMap((other, i) => {
      const pick = el("button", { type: "button", className: "link" }, other.en);
      pick.addEventListener("click", () => drawWaste({ ok: true, matches: [other, ...result.matches.filter((one) => one !== other)] }));
      return i ? [" or ", pick] : [pick];
    }), "?"));
  }
}

function drawRide() {
  const [from, to] = [$("ride-from").value, $("ride-to").value];
  const plan = desk.planRoute(from, to);
  const box = $("ride-result");
  if (!plan.ok) {
    box.replaceChildren(el("p", { className: "error" }, plan.reason));
    return;
  }
  const rides = plan.rides.map((ride) => {
    const { stops } = LINES[ride.line];
    const at = (name) => stops.findIndex((id) => STATIONS[id].en === name);
    const [a, b] = [at(ride.from.en), at(ride.to.en)];
    const passed = stops.slice(Math.min(a, b), Math.max(a, b) + 1);
    if (a > b) passed.reverse();
    return el("div", { className: `ride line${ride.line}` },
      el("p", {}, el("b", { className: "badge" }, String(ride.line)), ` Line ${ride.line}, ${ride.direction}, ${ride.stops} ${ride.stops === 1 ? "stop" : "stops"}`),
      el("ol", {}, ...passed.map((id) => el("li", {}, STATIONS[id].en, ko(STATIONS[id].ko)))));
  });
  box.replaceChildren(...rides, el("p", { className: "fine" }, plan.change ? `Change at ${plan.change.en}. ${plan.note}` : plan.note));
}

function drawChecklist() {
  const { checklist, version } = desk.getPlan();
  const box = $("checklist");
  if (!checklist.length) {
    box.replaceChildren(el("p", { className: "fine" }, "Your checklist is empty. It stays in this browser."));
    return;
  }
  const rows = checklist.map((task) => {
    const tick = el("input", { type: "checkbox", checked: task.done });
    tick.addEventListener("change", () => desk.setDone(task.id, tick.checked));
    const remove = el("button", { type: "button", className: "link" }, "Remove");
    remove.setAttribute("aria-label", `Remove: ${task.text}`);
    remove.addEventListener("click", () => desk.removeTask(task.id));
    return el("li", { className: task.done ? "done" : "" },
      el("label", {}, tick, el("span", {}, task.text)),
      task.due ? el("time", { dateTime: task.due.date }, `By ${task.due.label}`) : task.when ? el("b", { className: "when" }, task.when) : null,
      task.note ? el("p", {}, task.note) : null,
      task.source ? el("p", {}, links([task.source, ...(task.more || [])])) : null,
      remove);
  });
  const clear = el("button", { type: "button", className: "link" }, "Delete the whole list");
  clear.addEventListener("click", () => {
    if (window.confirm(`Delete all ${checklist.length} items? This cannot be undone.`)) desk.clearTasks(version);
  });
  box.replaceChildren(el("ul", {}, ...rows), clear);
}

/** The form shows the move the list was made for, also when the assistant planned it. */
function showMove() {
  const { move } = desk.getPlan();
  if (!move) return;
  $("move-date").value = move.date.date;
  $("move-status").value = move.status;
  $("move-renting").checked = move.renting;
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
    drawWaste(desk.findDisposal($("waste-item").value));
  });
  $("ride-form").addEventListener("submit", (event) => event.preventDefault());
  $("move-date").value = desk.getPlan().today.date;
  $("move-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const wanted = { moveDate: $("move-date").value, status: $("move-status").value, renting: $("move-renting").checked };
    const { replaces = [], checklist = [] } = desk.previewMove(wanted);
    const lines = (tasks) => tasks.map((text) => `- ${text}`).join("\n");
    if (replaces.length && !window.confirm(`Replace the moving tasks on your checklist? Your own items stay.\n\nGoes:\n${lines(replaces)}\n\nComes:\n${lines(checklist.map((task) => `${task.text}${task.due ? `, by ${task.due.label}` : ""}`))}`)) return showMove();
    const result = desk.planMove(wanted);
    $("move-error").textContent = result.ok ? (result.overdue ? "That deadline has passed. Report as soon as you can." : "") : result.reason;
  });
  $("task-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const result = desk.addTask({ text: $("task-text").value });
    $("move-error").textContent = result.ok ? "" : result.reason;
    if (result.ok) $("task-text").value = "";
  });
  for (const source of Object.values(SOURCES)) {
    $("sources").append(el("li", {}, el("a", { href: source.url, target: "_blank", rel: "noopener" }, source.title)));
  }
  desk.onChange(drawChecklist);
  desk.onChange(showMove);
  showMove();
  drawChecklist();
  drawRide();
  drawWaste(desk.findDisposal("sofa"));
}

start();
