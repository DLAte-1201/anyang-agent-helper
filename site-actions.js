// The actions the agents can call. Each one runs the same function as the page's own controls.
import { STATIONS } from "./data.js";
import { desk, elsewhere } from "./desk.js";
import { isTheirs, keepsList, said, visitor, withCount } from "./visitor.js";

const nothing = { type: "object", properties: {}, additionalProperties: false };
const station = (description) => ({ type: "string", enum: Object.keys(STATIONS), description });

/** The same facts, with the bag's Korean name beside every "city bag", so that the model does not translate it word for word. */
export function nameBags(facts) {
  return JSON.parse(JSON.stringify(facts).replace(/\bcity bags?\b(?! \(종량제봉투\))/gi, "$& (종량제봉투)"));
}

const day = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", year: "numeric", month: "short", day: "numeric" });

/** Looks a thing up. A name in a third language comes back with the request to try its English name. */
function findItem({ item }) {
  const words = said(desk.today());
  if (words?.city) return elsewhere(words.city);
  const found = desk.findDisposal(withCount(item));
  if (!found.ok && words?.language === "other" && !/\p{Script=Hangul}/u.test(item) && (/[^\x00-\x7f]/.test(item) || words.last.toLowerCase().includes(item.toLowerCase()))) {
    return { ...found, retry: true, reason: `${found.reason} Call this again now with the English name of the thing.` };
  }
  return nameBags(found);
}

/** Asks on the page before a change the visitor's own words did not ask for, and before moving tasks are replaced. */
async function agreed(wanted, items, replaces = []) {
  if (!visitor.messages || (wanted && !replaces.length)) return true;
  if (!visitor.confirm) return false;
  // One no is enough: the model gets no second dialog for the same message.
  const asked = `${visitor.messages.length} ${visitor.messages.at(-1)}`;
  if (visitor.declined === asked) return false;
  const yes = await visitor.confirm(replaces.length ? replaceQuestion(items, replaces) : { title: "Put this on your checklist?", items, yes: "Add it", no: "No, leave my list as it is" });
  visitor.declined = yes ? "" : asked;
  return yes;
}

const replaceQuestion = (items, replaces) => ({ title: "Replace the moving tasks on your checklist?", items: [...replaces.map((text) => `Goes: ${text}`), ...items.map((text) => `Comes: ${text}`)], note: "Your own items stay.", yes: "Replace them", no: "No, leave my list as it is" });

const kept = (more = {}) => ({ ok: false, field: "kept", reason: "The visitor said not to change the checklist. Nothing was changed. Do not try again.", ...more });

/** Takes date, status and home from the visitor's own words, asks for what is missing, and never lets a guess through. */
async function planMove({ moveDate, weekday, status, home }) {
  const words = said(desk.today());
  if (words?.city) return elsewhere(words.city);
  if (words) {
    // One date in the visitor's words is the moving day, whatever the model made of it.
    if (words.dates.length === 1 && weekday === "not_said") moveDate = words.dates[0];
    else if (words.dates.length && !words.dates.includes(moveDate)) return { ok: false, field: "moveDate", reason: `Nothing was planned. The visitor named ${words.dates.join(" and ")}, not ${moveDate}. Use one of those, or ask which day they move in.` };
    const known = words.language !== "other";
    status = words.status || (known ? "not_said" : status);
    home = words.home || (known ? "not_said" : home);
  }
  const missing = [
    status === "not_said" ? "whether they are a Korean citizen, a registered foreign resident, or a Korean with a foreign nationality and an F-4 card" : "",
    home === "not_said" ? "whether they are renting" : "",
  ].filter(Boolean);
  if (missing.length) return { ok: false, field: missing.length > 1 ? "statusAndHome" : status === "not_said" ? "status" : "home", reason: `Nothing was planned. Ask the visitor ${missing.join(" and ")}.` };
  const wanted = { moveDate, status, renting: home === "rents", weekday: weekday === "not_said" ? null : weekday };
  const preview = desk.previewMove(wanted);
  // "March 3" said in December means next year. The model often picks this year, so name the right date.
  const nextYear = desk.nextYearIfPast(moveDate);
  if (!preview.ok) return nextYear ? { ...preview, reason: `Nothing was planned yet: ${moveDate} has passed. If the visitor did not name a year, they mean ${nextYear}. Call this again now with moveDate ${nextYear}.` } : preview;
  if (words?.keepList) return kept({ preview });
  const items = [`Moving day: ${preview.move.date.label}`, ...preview.checklist.map((task) => `${task.text}${task.due ? `, by ${task.due.label}` : ""}`)];
  if (!await agreed(words?.wantsPlan, items, preview.replaces)) return { ok: false, field: "declined", reason: "The visitor said no. The checklist was not changed. Do not try again.", preview };
  return desk.planMove(wanted);
}

/** The rules and the list, and the last day worked out when the visitor named one moving day and their status. It changes nothing. */
function readPlan() {
  const words = said(desk.today()), plan = desk.getPlan();
  if (words?.city && !/\blist\b|check ?list|목록|리스트/i.test(words.last)) return elsewhere(words.city);
  if (words?.dates.length !== 1 || !words.status) return plan;
  const yours = desk.previewMove({ moveDate: words.dates[0], status: words.status, renting: words.home === "rents" });
  return yours.ok ? { ...plan, yourCase: yours } : plan;
}

/** Adds only what the visitor named. A date they did not name is left out. */
async function addItem({ text, due }) {
  const words = said(desk.today());
  if (words?.keepList) return kept();
  if (words && due && !words.dates.includes(due) && !(words.language !== "other" && words.recent.toLowerCase().includes(day(due).slice(0, 3).toLowerCase()))) due = undefined;
  if (!await agreed(words?.wantsAdd && isTheirs(text, words.all), [due ? `${text}, by ${day(due)}` : text])) return { ok: false, field: "declined", reason: "The visitor said no. The checklist was not changed. Do not try again." };
  return desk.addTask({ text, due });
}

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
    description: "Look up how to throw away ONE thing in Anyang. Call it once per thing before you answer about waste. Returns up to 3 matches, best first, each with its id, the way (recycle, bag, bulky, free pickup), steps, exceptions, the city's Korean wording and the source link. ok false means the site has no entry.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["item"],
      properties: { item: { type: "string", minLength: 1, maxLength: 80, description: "The thing alone, translated into English unless it is Korean, such as sofa or 냉장고. Put the number first when the visitor gave one, such as 5 desk fans." } },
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
    description: "Read today's date, a small calendar for words such as \"next Friday\", the rules for reporting a move, the last day in the visitor's own case when they named the day (yourCase), and the visitor's checklist with its version. Call it before you answer about moving or the checklist, and again in each turn that needs it: the visitor can change the list on the page.",
    effect: "read",
    inputSchema: nothing,
    execute: readPlan,
  },
  {
    name: "plan_move",
    description: "Put the moving tasks and their deadlines on the page's checklist. Call it when the visitor gives a moving date and wants a plan. It needs all three facts from the visitor. It replaces the earlier moving tasks and keeps the visitor's own items. The page asks the visitor first when they did not ask for a plan, or when it would replace moving tasks. When the visitor said not to change the list, it changes nothing. overdue true means the deadline has passed.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["moveDate", "weekday", "status", "home"],
      properties: {
        moveDate: { type: "string", description: "The day they move in, YYYY-MM-DD. Any day from 60 days ago to one year from now works. Use the date the visitor gave. comingDays in website_get_move_plan only helps with words such as \"next Friday\" and is not a limit." },
        weekday: { type: "string", enum: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "not_said"], description: "The weekday the visitor named, or not_said. The site refuses a date that falls on another day." },
        status: { type: "string", enum: ["citizen", "foreigner", "overseas", "not_said"], description: "citizen for a Korean citizen, foreigner for a registered foreign resident, overseas for a Korean with a foreign nationality who has a domestic residence card (F-4). not_said when the visitor has not told you. Never guess it." },
        home: { type: "string", enum: ["rents", "owns", "not_said"], description: "owns when they say they own or bought the new home, rents when they rent it. not_said when the visitor has not told you. Never guess it." },
      },
    },
    execute: planMove,
  },
  {
    name: "add_checklist_item",
    description: "Add one item of the visitor's own to the checklist. Call it only when the visitor's own request names that item. Never add ideas of your own, and never after website_plan_move, which already adds every moving task. The page asks the visitor first when the item is not in their words.",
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
    execute: addItem,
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
    execute: ({ expectedVersion }) => (keepsList() ? kept() : desk.clearTasks(expectedVersion)),
  },
];

export function registerActions(actions) {
  for (const action of ACTIONS) actions.register(action);
}
