// The site's rules. The page's own controls and the assistant's actions both call this one object,
// so they always give the same answer.
import { ITEMS, LINES, MOVE, PHONES, SOURCES, STATIONS, TRANSFER, WAYS } from "./data.js";

const KEY = "anyang-helper-checklist-v2";
const DAY = 86_400_000;
const LONGEST = 40;

const refuse = (reason, field) => ({ ok: false, reason, field });
const tidy = (text) => String(text ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, 한: 1, 하나: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 네: 4, 넷: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };
/** How many things "5 desk fans", "five fans" or "선풍기 5대" names, or null. "iPhone 5" names no count. */
export function countIn(text) {
  const query = tidy(text);
  const found = /^(\d{1,3}|[a-z]+|[가-힣]{1,2}) /.exec(query)?.[1] ?? /(\d{1,3}|[가-힣]{1,2}) ?(?:대|개)(?: |$)/.exec(query)?.[1];
  return Number(found) || NUMBERS[found] || null;
}
// Words that say nothing about what kind of thing it is.
const FILLER = new Set("a an the my our some old new used broken dead empty small big large leftover household home apartment 헌 낡은 고장난 빈 큰 작은 오래된".split(" "));
const tokensOf = (item) => item.words.flatMap((word) => word.split(" "));
const isHangul = (word) => /\p{Script=Hangul}/u.test(word);

function parseDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || "");
  if (!match) return null;
  const time = Date.parse(`${text}T00:00:00Z`);
  return Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== text ? null : time;
}

function dateFacts(time) {
  const label = new Date(time).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", year: "numeric", month: "short", day: "numeric" });
  return { date: new Date(time).toISOString().slice(0, 10), label };
}

export class Desk {
  constructor({ storage = null, now = () => Date.now() } = {}) {
    this.storage = storage;
    this.now = now;
    this.listeners = [];
    this.version = 0;
    this.tasks = [];
    this.move = null;
    try {
      const saved = JSON.parse(storage?.getItem(KEY) || "null");
      if (Array.isArray(saved?.tasks)) {
        this.tasks = saved.tasks;
        this.move = saved.move || null;
        this.version = Number(saved.version) || 0;
        // A list saved by an earlier version of the page gets the present wording and dates.
        const planned = MOVE[this.move?.status] ? this.moveTasks(this.move.status, this.move.renting, dateFacts(Date.parse(this.move.date.date) + MOVE[this.move.status].days * DAY)) : [];
        this.tasks = this.tasks.map((task) => ({ ...task, ...planned.find((one) => one.id === task.id), done: !!task.done }));
      }
    } catch {
      // A damaged save starts an empty list.
    }
  }

  onChange(listener) {
    this.listeners.push(listener);
  }

  /** Midnight UTC of today's date in Korea. */
  today() {
    return Math.floor((this.now() + 9 * 3_600_000) / DAY) * DAY;
  }

  about() {
    return {
      helpsWith: ["how to throw something away in Anyang", "subway rides between Anyang's stations on Lines 1 and 4", "move-in reports, lease stamps and a checklist with deadlines"],
      cannot: ["book pickups", "pay fees or tell label prices", "file reports", "tell train times, fares or bus routes", "tell bin collection hours"],
      phones: Object.values(PHONES).map((phone) => ({ ...phone })),
      links: Object.values(SOURCES).map((source) => ({ ...source })),
      note: "This is not an official city site.",
    };
  }

  // ---- Waste

  item(id, count = null) {
    const item = ITEMS.find((one) => one.id === id);
    if (!item) return null;
    const { words, fromFive, way, source, ...facts } = { ...item, ...(count >= 5 ? item.fromFive : null) };
    return { ...facts, steps: [...facts.steps], way: { ...WAYS[way] }, wayId: way, source: { ...SOURCES[source] } };
  }

  /** Finds what the visitor named. The best match comes first. */
  findDisposal(text) {
    const query = tidy(text);
    if (!query) return refuse("Name one thing to throw away, such as a sofa.", "item");
    const count = countIn(text);
    const words = query.split(" ");
    // "boxes" and "bottles" also count as "box" and "bottle".
    const forms = [query, words.map((word) => word.replace(/(?<=..)s$/, "")).join(" "), words.map((word) => word.replace(/(?<=..)es$/, "")).join(" ")];
    const singular = (word) => [word, word.replace(/(?<=..)s$/, ""), word.replace(/(?<=..)es$/, "")];
    const core = words.filter((word) => !FILLER.has(word) && !Number(word) && !NUMBERS[word] && !/^\d+(?:대|개)$/.test(word));
    const scored = [];
    for (const item of ITEMS) {
      let best = 0;
      for (const word of [...item.words, tidy(item.en), item.ko]) {
        const hit = isHangul(word)
          ? query.replace(/ /g, "").includes(word)
          : forms.some((form) => ` ${form} `.includes(` ${word} `));
        // The last word names the thing: a "desk fan" is a fan.
        const last = !isHangul(word) && forms.some((form) => ` ${form}`.endsWith(` ${word}`)) ? 20 : 0;
        if (hit) best = Math.max(best, word.length * (isHangul(word) ? 3 : 1) + last);
      }
      // "soju bottles" fits glass with both words and plastic with one.
      if (best) best += 30 * core.filter((word) => singular(word).some((one) => tokensOf(item).includes(one))).length;
      if (best) scored.push([best, item.id]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    if (!scored.length) {
      return {
        asked: String(text).trim(),
        ...refuse(`This site has no entry for that. The ${PHONES.city.name} can tell you: ${PHONES.city.number}.`, "item"),
        known: ITEMS.map((item) => item.en),
      };
    }
    const known = tokensOf(ITEMS.find((item) => item.id === scored[0][1]));
    const exact = core.length > 0 && core.every((word) => singular(word).some((one) => known.includes(one)));
    // exact: the words name one known thing, so there is nothing left to choose.
    return { ok: true, asked: String(text).trim(), exact, matches: scored.slice(0, 3).map(([, id]) => this.item(id, count)) };
  }

  /** The kinds of waste a request seems to name. A hint only: "no printer" names one too. */
  thingsIn(text) {
    const query = tidy(text), words = query.split(" ").flatMap((word) => [word, word.replace(/s$/, ""), word.replace(/es$/, "")]);
    return ITEMS.filter((item) => item.words.some((word) => (isHangul(word) ? word.length > 1 && query.includes(word) : !word.includes(" ") && word.length > 2 && words.includes(word)))).map((item) => item.id);
  }

  // ---- Subway

  planRoute(from, to) {
    for (const [field, id] of [["from", from], ["to", to]]) {
      if (!Object.hasOwn(STATIONS, id)) return refuse("Choose a station from the list.", field);
    }
    if (from === to) return refuse("Choose two different stations.", "to");
    const direct = Object.keys(LINES).find((line) => LINES[line].stops.includes(from) && LINES[line].stops.includes(to));
    const rides = direct
      ? [this.ride(direct, from, to)]
      : [this.ride(this.lineOf(from), from, TRANSFER), this.ride(this.lineOf(to), TRANSFER, to)];
    return {
      ok: true,
      from: { ...STATIONS[from] },
      to: { ...STATIONS[to] },
      rides,
      change: direct ? null : { ...STATIONS[TRANSFER] },
      stops: rides.reduce((sum, ride) => sum + ride.stops, 0),
      note: "This site has no train times. Check a map app before you leave.",
      source: "None. Do not cite a source or link for a ride.",
    };
  }

  lineOf(id) {
    return Object.keys(LINES).find((line) => LINES[line].stops.includes(id));
  }

  ride(line, from, to) {
    const { stops, up, down } = LINES[line];
    const [a, b] = [stops.indexOf(from), stops.indexOf(to)];
    return { line: Number(line), from: { ...STATIONS[from] }, to: { ...STATIONS[to] }, direction: b > a ? down : up, stops: Math.abs(b - a) };
  }

  // ---- Moving

  getPlan() {
    return {
      today: dateFacts(this.today()),
      comingDays: Array.from({ length: 14 }, (_, i) => dateFacts(this.today() + (i + 1) * DAY)),
      version: this.version,
      move: this.move ? { ...this.move } : null,
      checklist: this.tasks.map((task) => ({ ...task })),
      rules: Object.fromEntries(Object.entries(MOVE).map(([id, rule]) => [id, { ...rule, source: { ...SOURCES[rule.source] } }])),
    };
  }

  /** Checks a move and works out its tasks. It changes nothing. */
  previewMove({ moveDate, status, renting, weekday = null }) {
    const start = parseDate(moveDate);
    if (start === null) return refuse("Give the moving date as YYYY-MM-DD.", "moveDate");
    if (start < this.today() - 60 * DAY || start > this.today() + 365 * DAY) {
      return refuse("Choose a moving date from 60 days ago to one year from now.", "moveDate");
    }
    if (weekday && !dateFacts(start).label.startsWith(weekday)) {
      const next = this.getPlan().comingDays.filter((day) => day.label.startsWith(weekday)).map((day) => day.date).join(" and ");
      return refuse(`${moveDate} is not a ${weekday}. The next ones are ${next}.`, "moveDate");
    }
    if (status !== "citizen" && status !== "foreigner") return refuse("Say whether you are a Korean citizen or a registered foreign resident.", "status");
    if (typeof renting !== "boolean") return refuse("Say whether you are renting.", "renting");
    const rule = MOVE[status];
    const due = dateFacts(start + rule.days * DAY);
    const planned = this.moveTasks(status, renting, due);
    const own = this.tasks.filter((task) => !task.id.startsWith("plan-"));
    if (own.length + planned.length > LONGEST) return refuse(`The checklist holds ${LONGEST} items. Remove some first.`, "moveDate");
    return { ok: true, move: { date: dateFacts(start), status, renting }, overdue: start + rule.days * DAY < this.today(), checklist: planned };
  }

  planMove(wanted) {
    const plan = this.previewMove(wanted);
    if (!plan.ok) return plan;
    this.move = plan.move;
    this.tasks = [...plan.checklist, ...this.tasks.filter((task) => !task.id.startsWith("plan-"))];
    this.changed();
    return { ok: true, move: { ...this.move }, overdue: plan.overdue, ...this.receipt() };
  }

  /** The moving tasks. Only the report has a last day: the city ties the lease stamp to the report. */
  moveTasks(status, renting, due) {
    const add = (id, one, last) => ({ id, text: one.task, note: one.bring, when: one.when || "", due: last, done: false, source: { ...SOURCES[one.source] } });
    return [add("plan-report", MOVE[status], due), ...(renting ? [add("plan-lease", MOVE.lease, null)] : [])];
  }

  /** The same day one year later, when a date is too long ago to plan and that later day is not. */
  nextYearIfPast(moveDate) {
    const start = parseDate(moveDate);
    if (start === null || start >= this.today() - 60 * DAY) return null;
    const later = `${Number(moveDate.slice(0, 4)) + 1}${moveDate.slice(4)}`;
    const time = parseDate(later);
    return time !== null && time >= this.today() && time <= this.today() + 365 * DAY ? later : null;
  }

  addTask({ text, due }) {
    const clean = String(text ?? "").replace(/\s+/g, " ").trim();
    if (!clean) return refuse("Write what to do.", "text");
    if (clean.length > 120) return refuse("Keep it to 120 characters.", "text");
    const time = due ? parseDate(due) : null;
    if (due && time === null) return refuse("Give the date as YYYY-MM-DD.", "due");
    if (this.tasks.length >= LONGEST) return refuse(`The checklist holds ${LONGEST} items. Remove some first.`, "text");
    this.tasks.push({ id: `own-${this.version + 1}`, text: clean, note: "", due: time === null ? null : dateFacts(time), done: false });
    this.changed();
    return { ok: true, ...this.receipt() };
  }

  setDone(id, done) {
    const task = this.tasks.find((one) => one.id === id);
    if (!task) return refuse("That item is no longer on the list.", "id");
    task.done = !!done;
    this.changed();
    return { ok: true, ...this.receipt() };
  }

  removeTask(id) {
    if (!this.tasks.some((one) => one.id === id)) return refuse("That item is no longer on the list.", "id");
    this.tasks = this.tasks.filter((one) => one.id !== id);
    this.changed();
    return { ok: true, ...this.receipt() };
  }

  /** The whole check for clearing. It changes nothing. */
  checkClear(expectedVersion) {
    if (!this.tasks.length) return refuse("The checklist is already empty.", "expectedVersion");
    if (expectedVersion !== this.version) return refuse("The checklist changed. Read it again first.", "expectedVersion");
    return { ok: true, count: this.tasks.length, items: this.tasks.map((task) => task.text) };
  }

  clearTasks(expectedVersion) {
    const check = this.checkClear(expectedVersion);
    if (!check.ok) return check;
    this.tasks = [];
    this.move = null;
    this.changed();
    return { ok: true, removed: check.count, ...this.receipt() };
  }

  receipt() {
    return { version: this.version, checklist: this.tasks.map((task) => ({ ...task })) };
  }

  changed() {
    this.version += 1;
    try {
      this.storage?.setItem(KEY, JSON.stringify({ version: this.version, tasks: this.tasks, move: this.move }));
    } catch {
      // Private windows may refuse storage. The list then lasts until the page closes.
    }
    for (const listener of this.listeners) listener();
  }
}

let storage = null;
try {
  storage = globalThis.document ? globalThis.localStorage : null;
} catch {
  storage = null;
}
export const desk = new Desk({ storage });
