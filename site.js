// Starts the agent runtime inside the page and asks before anything is deleted.
import { groundAnswers, tidyAnswers } from "./answers.js";
import { desk } from "./desk.js";
import { keepKeysForThisVisit, showKeyDoor } from "./own-key.js";
import { DESTINATION, clearLines } from "./site-actions.js";
import { buttonIn, into, isTongue, textOf } from "./tongue-speak.js";
import { SAY, keepsList, noteNo, saidNo, visitor } from "./visitor.js";

export const GREETING = "Tell me what you are throwing away, where you are going, or when you are moving in. Ask in English, Korean or Spanish, and about moving in also in Chinese or Vietnamese. In another language I look things up and answer with the checked facts in English.";

const OFFLINE = "The helper could not load. The tools on this page still work.";
const READY = "Three agents are ready: front desk, waste desk and moving desk.";

/** What the dialog says before an action that cannot be undone, or why the site refuses it. */
export function question(item) {
  if (item.action !== "clear_checklist") return null;
  if (saidNo()) return { refusal: into("You said no, so nothing on your checklist is changed for this message.", visitor.tongue) };
  if (keepsList()) return { refusal: into("You said not to change the checklist, so nothing was deleted.", visitor.tongue) };
  const check = desk.checkClear(item.arguments?.expectedVersion);
  if (!check.ok) return { refusal: check.reason };
  return { title: "Delete your whole checklist?", items: clearLines(check), note: `This cannot be undone. ${DESTINATION.replace("Goes to", "Deletes from")} List version: ${item.arguments.expectedVersion}.`, yes: "Delete it", no: "Keep it" };
}

/** Shows the dialog and resolves to true only when the visitor presses the yes button. */
function ask(content) {
  // The window speaks as the visitor does.
  const own = (text) => into(text || "", visitor.tongue);
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    const title = Object.assign(document.createElement("h2"), { textContent: own(content.title), tabIndex: -1, autofocus: true, id: "ask-title" });
    dialog.setAttribute("aria-labelledby", "ask-title");
    // Tells a test, and nobody else, that the visitor's own words asked for this.
    dialog.dataset.asked = String(!!content.asked);
    const list = document.createElement("ul");
    for (const text of content.items) list.append(Object.assign(document.createElement("li"), { textContent: own(text) }));
    const note = Object.assign(document.createElement("p"), { textContent: own(content.note) });
    const yes = Object.assign(document.createElement("button"), { textContent: own(content.yes) });
    const no = Object.assign(document.createElement("button"), { textContent: own(content.no), className: "quiet" });
    yes.addEventListener("click", () => dialog.close("yes"));
    no.addEventListener("click", () => dialog.close("no"));
    dialog.addEventListener("close", () => {
      dialog.remove();
      document.querySelector("#ns-input")?.focus();
      resolve(dialog.returnValue === "yes");
    });
    dialog.append(title, list, note, yes, no);
    document.body.append(dialog);
    dialog.showModal();
  });
}

export async function review(items, fallback, show = ask) {
  const mine = items.map(question);
  if (mine.some(Boolean) && items.length > 1) throw new Error("Nothing ran. Ask for that on its own.");
  if (!mine[0]) return fallback(items);
  if (mine[0].refusal) throw new Error(mine[0].refusal);
  for (let asked = mine[0]; ;) {
    // A no counts for the whole turn, whatever the agents call next.
    if (!await show(asked)) { noteNo(); return false; }
    // What goes is what was shown: a list that reads otherwise now, as after midnight, is shown anew.
    const now = question(items[0]);
    if (now.refusal) throw new Error(now.refusal);
    if (now.items.join("\n") === asked.items.join("\n")) return true;
    asked = now;
  }
}

/** Sends a sentence as if the visitor had typed it. */
function send(text) {
  const input = document.querySelector("#ns-input");
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus();
  document.querySelector("#ns-send")?.click();
}

const PICK_DAY = { en: ["Another day", "Send"], ko: ["다른 날", "보내기"], es: ["Otro día", "Enviar"] };
/** The buttons under the last answer when it ends with a question. For a day there is a date box too. */
function showQuestion(box) {
  const messages = [...box.querySelectorAll(".ns-msg")], last = messages.at(-1), { question } = visitor, old = box.querySelector(".choices");
  const wanted = question && last?.classList.contains("bot") && !/^(?:true)$/.test(document.querySelector(".ns-inputbar")?.dataset.turnActive || "") ? question : null;
  if (old && old.question === wanted && old.previousElementSibling === last) return;
  old?.remove();
  if (!wanted || (!wanted.options.length && !SAY[wanted.slot]?.call)) return;
  const row = Object.assign(document.createElement("div"), { className: "choices starters", question: wanted }), { lang = "en", tongue = "" } = wanted;
  const answer = (text) => { visitor.question = null; visitor.sent = wanted.slot; row.remove(); send(text); };
  for (const text of wanted.options) { const button = Object.assign(document.createElement("button"), { type: "button", textContent: buttonIn(text, tongue) }); button.addEventListener("click", () => answer(button.textContent)); row.append(button); }
  if (typeof SAY[wanted.slot] === "function") {
    const [name, go] = PICK_DAY[lang].map((one) => into(one, tongue, "B")), label = Object.assign(document.createElement("label"), { textContent: `${name} ` }), day = Object.assign(document.createElement("input"), { type: "date" });
    const button = Object.assign(document.createElement("button"), { type: "button", textContent: go });
    button.addEventListener("click", () => { if (day.value) answer(buttonIn(SAY[wanted.slot](day.value, lang), tongue)); else day.focus(); });
    label.append(day); row.append(label, button);
  }
  last.after(row);
}

/** On the page in Chinese or Vietnamese one example in that language stands in place of the others, made of sentences the page knows. */
const ownStarter = (tongue) => (isTongue(tongue) ? ["B.status.2", "B.home.1", "J.make"].map((key) => textOf(key, tongue)).map((one) => (/[.。]$/.test(one) ? one : one + (tongue === "vi" ? "." : "。"))).join(tongue === "vi" ? " " : "") : "");
function addStarters(queries) {
  const box = document.querySelector("#starters"), choose = () => { const own = ownStarter(document.documentElement.lang), used = box.hidden && box.childElementCount > 0; box.replaceChildren(); fill(own ? [own] : queries); box.hidden = used; };
  const fill = (list) => { for (const text of list) {
    const button = Object.assign(document.createElement("button"), { type: "button", textContent: text });
    button.addEventListener("click", () => { send(text); box.hidden = true; });
    box.append(button);
  } };
  choose(); box.hidden = false;
  new MutationObserver(choose).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
}

/** The examples have done their job once the visitor has asked something. */
function hideStartersAfterFirstMessage() {
  const hide = () => { document.querySelector("#starters").hidden = true; };
  document.querySelector("#ns-send")?.addEventListener("click", () => { if (document.querySelector("#ns-input")?.value.trim()) hide(); }, true);
  document.querySelector("#ns-input")?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing && event.target.value.trim()) hide();
  }, true);
}

async function start() {
  const status = document.querySelector("#assistant-status");
  let say = status.textContent.trim(); const tell = () => { status.textContent = into(say, document.documentElement.lang); };
  new MutationObserver(tell).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] }); tell();
  const base = new URL("./", import.meta.url).href;
  try {
    keepKeysForThisVisit();
    const { boot } = await import("./runtime/index.js");
    const { engine } = await boot("#agent-app", {
      originUrl: base,
      sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", base).href,
    });
    groundAnswers(engine.top.llm);
    visitor.confirm = ask;
    showKeyDoor(engine);
    const chat = document.querySelector("#ns-msgs");
    tidyAnswers(chat);
    const redraw = new MutationObserver(() => showQuestion(chat));
    redraw.observe(chat, { childList: true });
    redraw.observe(document.querySelector(".ns-inputbar"), { attributes: true, attributeFilter: ["data-turn-active"] });
    const fallback = engine.onActionConfirm;
    engine.onActionConfirm = (items) => review(items, fallback);
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    // The first words follow the page's language until the visitor has written.
    const greet = () => { if (first && !document.querySelector("#ns-msgs .ns-msg.user")) first.textContent = textOf("K.greeting", document.documentElement.lang) === textOf("K.greeting", "") ? GREETING : textOf("K.greeting", document.documentElement.lang); say = READY; tell(); };
    new MutationObserver(greet).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    greet();
    const manifest = await (await fetch(new URL("agent-manifest.json", base))).json();
    addStarters(manifest.networks[0].sample_queries);
    hideStartersAfterFirstMessage();
  } catch (error) {
    // From here on the line follows the page's language with these words.
    say = OFFLINE; tell();
    console.error("Agent runtime did not start", error);
  }
}

if (typeof window !== "undefined") await start();
