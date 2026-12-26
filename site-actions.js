// The actions the agents can call. Each one runs the same function as the page's own controls.
import { STATIONS } from "./data.js";
import { dateFacts, desk, elsewhere, taskLine } from "./desk.js";
import { mentions } from "./things.js";
import { keepsList, noteNo, said, saidNo, visitor } from "./visitor.js";

const nothing = { type: "object", properties: {}, additionalProperties: false };
const station = (description) => ({ type: "string", enum: Object.keys(STATIONS), description });

/** The same facts, with the bag's Korean name beside every "city bag", so that the model does not translate it word for word. */
export function nameBags(facts) {
  return JSON.parse(JSON.stringify(facts).replace(/\bcity bags?\b(?! \(종량제봉투\))/gi, "$& (종량제봉투)"));
}

const day = (date) => dateFacts(Date.parse(date)).label;

/** What the model needs. The page writes the Korean and Spanish steps itself. */
const brief = (found) => (found.matches ? { ...found, matches: found.matches.map(({ koSteps, ...item }) => item) } : (({ known, ...rest }) => rest)(found));

/**
 * Looks a thing up. In a chat the visitor's own words decide, with every word that stands beside the thing. A name that
 * only the model gave is a guess: the page asks about it. A name in a third language is tried again in English.
 */
function findItem({ item }) {
  const words = said(desk.today());
  if (words?.town.city) return elsewhere(words.town.city);
  const own = words && words.language !== "other" ? mentions(words.request, words.language === "es") : [];
  if (own.length) return nameBags(brief({ ok: true, asked: words.request, exact: true, every: true, matches: desk.answered(own) }));
  const found = brief(desk.findDisposal(item));
  if (!found.ok && found.field === "item" && ["other", "es"].includes(words?.language) && !/\p{Script=Hangul}/u.test(item) && (/[^\x00-\x7f]/.test(item) || words.last.toLowerCase().includes(item.toLowerCase()))) {
    return { ...found, retry: true, reason: `${found.reason} Call this again now with the English name of the thing.` };
  }
  return nameBags(words && found.ok ? { ...found, guess: true } : found);
}

const DECLINED = { ok: false, field: "declined", reason: "The visitor said no. The checklist was not changed. Do not try again." };
let running = Promise.resolve();
/**
 * The one way to the checklist for the agents. After a no, nothing is written in that turn: this is looked at before
 * anything else, also before a change that would need no question. Calls wait for each other, so none slips in while a dialog is open.
 */
const writes = (act) => (args) => {
  const mine = running.then(() => (saidNo() ? { ...DECLINED } : act(args)));
  running = mine.catch(() => {});
  return mine;
};

/** Where every change goes. The page names it before each one. */
export const DESTINATION = "Goes to: the checklist on this page, kept in this browser only.";
/** Shows where a change goes and exactly what it writes, before it is made. `asked` tells the page that the visitor's own words asked for it. */
async function agreed(wanted, items, replaces = []) {
  if (!visitor.messages) return true;
  if (!visitor.confirm) return false;
  const yes = await visitor.confirm(replaces.length ? replaceQuestion(items, replaces) : { title: "Put this on your checklist?", items, note: DESTINATION, asked: !!wanted, yes: "Add it", no: "No, leave my list as it is" });
  if (!yes) noteNo();
  return yes;
}

const replaceQuestion = (items, replaces) => ({ title: "Replace the moving tasks on your checklist?", items: [...replaces.map((text) => `Goes: ${text}`), ...items.map((text) => `Comes: ${text}`)], note: `Your own items stay. ${DESTINATION}`, yes: "Replace them", no: "No, leave my list as it is" });

const kept = (more = {}) => ({ ok: false, field: "kept", reason: "The visitor said not to change the checklist. Nothing was changed. Do not try again.", ...more });

const WHO = { citizen: "a Korean citizen", foreigner: "a registered foreign resident", overseas: "a Korean with a foreign nationality and an F-4 card" };
const ASK = { moveDay: "which day they move in", signed: "which day they signed the lease", status: "whether they are a Korean citizen, a registered foreign resident, or a Korean with a foreign nationality and an F-4 card", home: "whether they are renting" };
/** What a plan still needs from the visitor. */
export const missingFor = (words) => [!words.dates.length && "moveDay", words.home !== "owns" && ((words.askSigned?.length && !words.signYear) || words.signLost) && !((words.unsigned || (words.tongued && !desk.move?.signed)) && words.signLost && words.dates.length) && "signed", !words.status && "status", !words.home && "home"].filter(Boolean);

/** In a chat, day, status and home are the visitor's own words and never the model's. What is missing or can be read in two ways is asked. */
function wishedMove({ moveDate, weekday, status, home }) {
  const words = said(desk.today());
  if (words?.city) return elsewhere(words.city);
  if (words?.language === "other") return { ok: false, field: "language", reason: "Nothing was planned. The page reads days and status in English, Korean and Spanish only. The visitor can use the form \"Moving in?\"." };
  if (words?.status === "visitor") return { ok: false, field: "unregistered", reason: "Nothing was planned. The report is for registered foreign residents." };
  if (words?.keepList && missingFor(words).length) return kept();
  const missing = words ? missingFor(words) : [status === "not_said" && "status", home === "not_said" && "home"].filter(Boolean);
  if (missing.length) return { ok: false, missing, field: missing.join() === "status,home" ? "statusAndHome" : missing.length > 1 ? "details" : missing[0], reason: `Nothing was planned. Ask the visitor ${missing.map((one) => ASK[one]).join(" and ")}.` };
  const wanted = words ? { moveDate: words.dates[0], status: words.status, renting: words.home === "rents", signed: words.signed, past: words.past, ...(words.assumed ? { assumed: true } : null) } : { moveDate, status, renting: home === "rents", weekday: weekday === "not_said" ? null : weekday };
  const preview = desk.previewMove(wanted);
  const nextYear = words ? null : desk.nextYearIfPast(moveDate);
  if (!preview.ok) return nextYear ? { ...preview, reason: `Nothing was planned yet: ${moveDate} has passed. If the visitor did not name a year, they mean ${nextYear}. Call this again now with moveDate ${nextYear}.` } : preview;
  if (words?.keepList) return kept({ preview });
  return { wish: true, wanted, preview, asked: words?.wantsPlan };
}
/** Writes only what was shown. When the day turns over or the list changes while the preview is open, it is shown anew. */
async function planMove(args) {
  for (let shown = null; ;) {
    const next = wishedMove(args);
    if (!next.wish) return next;
    const lines = [...next.preview.replaces, "", ...planLines(next.preview)].join("\n");
    if (next.preview.same || lines === shown || !visitor.messages) return desk.planMove(next.wanted);
    if (!await agreed(next.asked, planLines(next.preview), next.preview.replaces)) return { ...DECLINED, preview: next.preview };
    shown = lines;
  }
}
/** Everything a plan is made from and everything it writes. The page's form shows the same lines. */
export const planLines = ({ move, checklist, assumed = false }) => [`Moving day: ${move.date.label}`, `You are ${WHO[move.status]}, ${move.renting ? "renting" : "not renting"}`, ...(move.renting ? [`Lease signed on: ${move.signed ? `${day(move.signed)}${move.far ? ", more than a year from today, so the lease report gets no last day" : ""}${assumed ? `, this year taken because you named none` : ""}` : "not given, so the lease report gets no last day"}`] : []), ...checklist.map(taskLine)];
/** Every line that a clearing takes away, with its day and office, and what the moving tasks were made from. */
export const clearLines = (check) => (check.move ? [`Made for: ${planLines({ move: check.move, checklist: [] }).join("; ")}`, ...check.items] : check.items);

/** The rules and the list, and the last days worked out from the days the visitor named. It changes nothing. */
export function readPlan() {
  const words = said(desk.today()), plan = desk.getPlan();
  if (words?.city && !/\blist\b|check ?list|목록|리스트|\blista\b/i.test(words.last)) return elsewhere(words.city);
  if (!words) return plan;
  const more = words.signed ? { leaseCase: desk.leaseTask(words.signed) } : {};
  if (words.language === "other") return plan;
  if (words.dates.length !== 1 || words.mixed || !words.status || words.status === "visitor") return { ...plan, ...more };
  // When they did not say whether they rent, the lease tasks stay in, each marked "if you rent".
  const yours = desk.previewMove({ moveDate: words.dates[0], status: words.status, renting: words.home !== "owns", signed: words.signed, past: words.past });
  return yours.ok ? { ...plan, ...more, yourCase: { ...yours, ifRent: !words.home } } : { ...plan, ...more };
}

/** Adds the note as the visitor wrote it, whole, whatever the model made of it. Each note is added once. */
async function addItem({ text, due }) {
  const words = said(desk.today());
  if (!words) return desk.addTask({ text, due });
  for (let shown = null; ;) {
    const now = said(desk.today());
    if (now.keepList) return kept();
    const [note] = openNotes(now), line = note && (note.due ? `${note.text}, by ${day(note.due)}` : note.text);
    if (!note || now.language === "other") return { ok: false, field: "text", reason: "Nothing was added. The visitor's message names no note that is not on the list yet." };
    if (line === shown) return desk.addTask(note);
    if (!await agreed(true, [line])) return { ...DECLINED };
    shown = line;
  }
}
/** The notes of this message that are not on the list yet. */
export const openNotes = (words) => words.notes.filter((note) => !desk.tasks.some((task) => task.id.startsWith("own-") && task.text === note.text && (task.due?.date || "") === note.due));

export const ACTIONS = [
  {
    name: "about_site",
    description: "Read what this site can and cannot do, with phone numbers and official links. Call it for greetings, thanks, questions about the site, and anything the other tools do not cover.",
    effect: "read",
    inputSchema: nothing,
    execute: () => desk.about(),
  },
  {
    name: "find_disposal",
    description: "Look up how to throw away ONE thing in Anyang. Call it once per thing before you answer about waste. Returns the entries, each with its id, the way (recycle, bag, bulky, free pickup), steps, exceptions, the city's Korean wording and the source link. ok false means the site has no entry.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["item"],
      properties: { item: { type: "string", minLength: 1, maxLength: 80, description: "The thing alone, translated into English unless it is Korean, such as sofa or 냉장고. No price and no claim of the visitor. Put the number first when the visitor gave one, such as 5 desk fans." } },
    },
    execute: findItem,
  },
  {
    name: "plan_route",
    description: "Plan a subway ride between two of eight stations in and next to Anyang on Lines 1 and 4. Returns each ride with its line, direction and number of stops, and where to change. It has no train times, fares or buses.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["from", "to"],
      properties: { from: station("Where the visitor starts."), to: station("Where the visitor is going.") },
    },
    execute: ({ from, to }) => desk.planRoute(from, to),
  },
  {
    name: "get_move_plan",
    description: "Read today's date, a small calendar for words such as \"next Friday\", the rules for reporting a move, the last day in the visitor's own case when they named the day (yourCase), the last day of the lease report when they named the day of signing (leaseCase), and the visitor's checklist with its version. Call it before you answer about moving or the checklist, and again in each turn that needs it: the visitor can change the list on the page.",
    effect: "read",
    inputSchema: nothing,
    execute: readPlan,
  },
  {
    name: "plan_move",
    description: "Put the moving tasks and their deadlines on the page's checklist. Call it when the visitor gives a moving date and wants a plan. It needs all three facts from the visitor. It replaces the earlier moving tasks and keeps the visitor's own items. The page shows the visitor where it goes and what it writes, and they say yes or no. When the visitor said not to change the list, it changes nothing. overdue true means the deadline has passed.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["moveDate", "weekday", "status", "home"],
      properties: {
        moveDate: { type: "string", description: "The day they move in, YYYY-MM-DD, never the day they signed the lease. Any day from 60 days ago to one year from now works. Use the date the visitor gave. comingDays in website_get_move_plan only helps with words such as \"next Friday\" and is not a limit." },
        weekday: { type: "string", enum: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "not_said"], description: "The weekday the visitor named, or not_said. The site refuses a date that falls on another day." },
        status: { type: "string", enum: ["citizen", "foreigner", "overseas", "not_said"], description: "citizen for a Korean citizen, foreigner for a registered foreign resident, overseas for a Korean with a foreign nationality who has a domestic residence card (F-4). not_said when the visitor has not told you. Never guess it." },
        home: { type: "string", enum: ["rents", "owns", "not_said"], description: "owns when they say they own or bought the new home, rents when they rent it. not_said when the visitor has not told you. Never guess it." },
      },
    },
    execute: writes(planMove),
  },
  {
    name: "add_checklist_item",
    description: "Add one item of the visitor's own to the checklist. Call it only when the visitor's own request names that item. Never add ideas of your own, and never after website_plan_move, which already adds every moving task. The page takes the visitor's own words for it. It shows the item and its day first, and they say yes or no. Call it once for each note.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["text"],
      properties: {
        text: { type: "string", maxLength: 200, description: "What to do, in the visitor's words." },
        due: { type: "string", description: "Optional date, YYYY-MM-DD." },
      },
    },
    execute: writes(addItem),
  },
  {
    name: "clear_checklist",
    description: "Delete every checklist item for good. Call it only when the visitor asks. First call website_get_move_plan in the same turn and wait for its version. The page asks the visitor to confirm.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["expectedVersion"],
      properties: { expectedVersion: { type: "integer", minimum: 0, description: "The version from website_get_move_plan in this turn." } },
    },
    execute: writes(({ expectedVersion }) => (keepsList() ? kept() : desk.clearTasks(expectedVersion))),
  },
];

export function registerActions(actions) {
  for (const action of ACTIONS) actions.register(action);
}
