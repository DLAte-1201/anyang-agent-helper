// Every message of all our sets and of the outside reader is played, and every day that stands on a button is followed through the whole
// path: press the button, choose the status, see the preview, save. The day on the button has to be the day of the event, written down here
// by hand, and the saved last day the one counted from that event: none later, none earlier. A button for a message not listed here fails.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { hasTongue } from "../tongues.js";
import { test } from "node:test";
import { SAY } from "../visitor.js";
import { due } from "./grade.mjs";
import { empty, play, setToday } from "./play.mjs";

/** The only messages that may offer a day, with the real day of the move. */
const EVENT = new Map([
  ["I'm waiting for my ARC. I rent and move January 12. Make my checklist.", "2027-01-12"],
  ["Soy coreana, casa propia. Me mudo el 8 de enero. Haz mi lista.", "2027-01-08"],
  ["I got an F-4 visa but made no residence report yet. I moved on December 14. Last day?", "2026-12-14"],
  ["My wife has F-4, I have an ARC. We move on January 20. Last days?", "2027-01-20"],
  ["저는 등록외국인이고 아내는 한국인이에요. 1월 9일 이사, 월세예요. 체크리스트 만들어 주세요", "2027-01-09"],
  ["My wife is F-4 and I'm a registered foreigner. We rent and move January 9. Make my checklist.", "2027-01-09"],
  ["외국인등록증 아직 안 나왔어요. 1월 9일 이사하고 월세예요. 목록 만들어줘", "2027-01-09"],
  ["Soy ciudadano coreano y no vivo de alquiler. Me mudo el 12 de enero. Haz mi lista.", "2027-01-12"],
  ["I'm a registered foreigner, I bought the flat. Moving in January 15. Make a checklist.", "2027-01-15"],
]);
const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
/** All messages, each chat also cut after each of its turns. */
export function messages() {
  const all = new Map(), add = (turns) => { const chat = turns.map((one) => one.trim()).filter(Boolean); for (let i = 1; i <= chat.length; i++) all.set(JSON.stringify(chat.slice(0, i)), chat.slice(0, i)); };
  for (const file of readdirSync(new URL("./", import.meta.url)).filter((name) => /-messages\.txt$/.test(name)).sort()) for (const line of read(file).trim().split(/\r?\n/)) add(line.split("\t").at(-1).split(/ (?:\|\||>>) /));
  for (const chat of JSON.parse(read("fresh10-chats.json"))) add(chat.turns.map((one) => one.q));
  for (const one of JSON.parse(read("reader-messages.json"))) add([one].flat());
  return [...all.values()];
}
const PLAN = { en: "Make my checklist.", ko: "체크리스트를 만들어 주세요.", es: "Haz mi lista." }, DAYS = [14, 15, 14];
const isoOf = (option) => { for (const lang of ["en", "ko", "es"]) for (let time = Date.UTC(2025, 0, 1); time < Date.UTC(2028, 0, 1); time += 86_400_000) { const date = new Date(time).toISOString().slice(0, 10); if (SAY.moveDay(date, lang) === option || SAY.signed(date, lang) === option) return { date, lang }; } return {}; };
/** Plays part `nth` of `of`. */
export function offeredDays(nth, of) {
  test(`every offered day of every message, part ${nth} of ${of}`, async () => {
    setToday("2026-12-26"); let played = 0, offered = 0, years = 0;
    for (const [i, turns] of messages().entries()) {
      if (i % of !== nth - 1) continue;
      empty(); const { question } = await play(turns); played++;
      if (!["moveDay", "signed"].includes(question?.slot)) continue;
      // A signing day without its year stands there twice, this year and the year before, and nothing is counted from it.
      if (question.years) { years++; const [now, before] = question.years; assert.deepEqual([question.options.map((option) => isoOf(option).date), Number(now.slice(0, 4)) - 1, now.slice(4)], [[now, before], Number(before.slice(0, 4)), before.slice(4)], turns.join(" || ")); continue; }
      for (const option of question.options) {
        const event = EVENT.get(turns.join(" || ")), { date, lang } = isoOf(option); offered++;
        // In Chinese and Vietnamese a correction is not worked out: both days that were told stand on buttons, and no other.
        if (!event && hasTongue(turns)) { const [, month, day] = date.split("-").map(Number), typed = turns.join(" ").match(/\d+/g)?.map(Number) || []; assert.ok(typed.includes(month) && typed.includes(day), `${turns.join(" || ")} offers ${option}`); continue; }
        assert.equal(date, event, `${turns.join(" || ")} offers ${option}`);
        for (const who of [0, 1, 2]) {
          // The press, the status, the home, the wish for the list: one of these turns shows the preview and saves.
          const more = [option, SAY.status[lang][who], SAY.home[lang][1], PLAN[lang]], previews = [];
          for (let k = 1; k <= more.length; k++) { empty(); const reply = await play([...turns, ...more.slice(0, k)]); previews.push(...reply.dialogs.map((one) => one.items.join("\n"))); if (k === more.length) assert.equal(reply.tasks.find((task) => task.id === "plan-report")?.due.date, due(`${event}/${DAYS[who]}`), `${turns.join(" || ")} + ${more[1]}`); }
          assert.ok(previews.length, `${turns.join(" || ")}: no preview`);
        }
      }
    }
    if (process.env.COUNT) console.log(JSON.stringify({ played, offered, years }));
    assert.ok(played > 500);
  });
}
