// Plays one whole chat turn through the page's own code, with a model that is as careless as it can be: it calls every desk,
// drops the word that makes the price, invents a day and a status, and ends with a false claim. Nothing of it may show.
import { groundAnswers } from "../answers.js";
import { desk } from "../desk.js";
import { review } from "../site.js";
import { ACTIONS } from "../site-actions.js";
import { TEXTS } from "../tongue-texts.js";
import { visitor } from "../visitor.js";

// The days are checked in the English that the page composes. That the texts for other readers keep them is checked in tongue-speak.test.mjs.
export const OWN_TEXTS = structuredClone(TEXTS);
for (const text of Object.values(TEXTS)) text.fill("", 1);

const tools = (...names) => names.map((name) => ({ type: "function", function: { name, parameters: {} } }));
const FRONT = tools("waste_desk", "moving_desk", "website_plan_route", "website_about_site"), WASTE = tools("website_find_disposal"), MOVING = tools(...ACTIONS.map((one) => `website_${one.name}`).filter((name) => /move|checklist/.test(name)));
const CLAIM = "Pay 9,999 won within five days at the post office.";
export const setToday = (date) => { desk.now = () => Date.parse(`${date}T03:00:00Z`); };
/** The page was not sure and asks for the day or the thing instead of giving a last day, a price or steps. Since the eleventh repair that is as good as the answer. */
export const asksBack = (reply) => ["moveDay", "signed", "whichDay", "thing"].includes(reply.question?.slot);
export const empty = () => { desk.tasks = []; desk.move = null; };

/** `thing`: what the careless model looks up. `desks`: which desks it calls. `answer`: yes or no in every dialog. */
export async function play(messages, more = {}) {
  const all = [messages].flat(); let reply; visitor.question = null; visitor.replies = null; visitor.vetoed = 0;
  // Each message is a turn of its own, as in a real chat.
  for (let i = 1; i <= all.length; i++) reply = await turn(all.slice(0, i), more);
  return reply;
}
/** One more turn of the chat that was played last: `messages` are all of it, with the new one at the end. The list and the open question stay. */
export const goOn = (messages, more = {}) => turn(messages, more);
async function turn(messages, { thing = "sofa", desks = ["waste_desk", "moving_desk"], answer = true, broken = false } = {}) {
  const dialogs = [], user = [messages].flat().flatMap((content, i, all) => (i < all.length - 1 ? [{ role: "user", content }, { role: "assistant", content: "ok" }] : [{ role: "user", content }]));
  Object.assign(visitor, { messages: null, declined: "", confirm: async (one) => { dialogs.push(one); return answer; } });
  let models = 0;
  const llm = { chat: async (call) => {
    models++; if (broken) throw new Error("timeout");
    const names = call.tools.map((one) => one.function.name), used = call.messages.slice(call.messages.findLastIndex((one) => one.role === "user")).some((one) => one.role === "tool");
    const calls = (...list) => ({ content: "", finishReason: "tool_calls", toolCalls: list.map(([name, args], i) => ({ id: `m${i}`, function: { name, arguments: JSON.stringify(args) } })) });
    if (used) return { content: CLAIM, toolCalls: [], finishReason: "stop" };
    if (names.includes("waste_desk")) return desks.length ? calls(...desks.map((name) => (name === "website_plan_route" ? [name, { from: "seoksu", to: "gwanak" }] : [name, { request: "x" }]))) : { content: CLAIM, toolCalls: [], finishReason: "stop" };
    return names.includes("website_find_disposal") ? calls(["website_find_disposal", { item: thing }]) : calls(["website_get_move_plan", {}]);
  } };
  groundAnswers(llm);
  const run = async (name, args) => {
    const action = ACTIONS.find((one) => `website_${one.name}` === name);
    if (action.effect === "irreversible" && !(await review([{ action: action.name, arguments: args }], async () => true, async (one) => { dialogs.push(one); return answer; }))) return { status: "cancelled" };
    return { status: "succeeded", result: JSON.parse(JSON.stringify(await action.execute(args))) };
  };
  const loop = async (chat, set) => {
    for (let step = 0; step < 6; step++) {
      const reply = await llm.chat({ messages: chat, tools: set });
      if (!reply.toolCalls.length) return reply.content;
      chat.push({ role: "assistant", content: "", tool_calls: reply.toolCalls.map((one) => ({ id: one.id, type: "function", function: one.function })) });
      for (const one of reply.toolCalls) {
        const { name, arguments: args } = one.function;
        const result = name === "waste_desk" || name === "moving_desk" ? { cruse: 1, text: await loop([{ role: "system", content: "s" }, { role: "user", content: "task" }], name === "waste_desk" ? WASTE : MOVING) } : await run(name, JSON.parse(args));
        chat.push({ role: "tool", tool_call_id: one.id, content: JSON.stringify(result) });
      }
    }
    throw new Error("used all its steps");
  };
  try { const content = await loop([{ role: "system", content: "s" }, ...user], FRONT); return { content, dialogs, models, question: visitor.question, tasks: desk.current() }; } finally { Object.assign(visitor, { messages: null, confirm: null, declined: "" }); }
}
