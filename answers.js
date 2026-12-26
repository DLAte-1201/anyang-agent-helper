// Around the unchanged runtime: the agents choose desks and carry out changes, the page writes the answer, and links and lists work.
import { into } from "./tongue-speak.js";
import { TEXTS } from "./tongue-texts.js";
import { answerTongue, heard, waitsForSolar } from "./tongues.js";
import { desk } from "./desk.js";
import { scopeOf } from "./plain.js";
import { compose, openWrites } from "./reply.js";
import { noteNo, said, saidNo, visitor, yearAnswer } from "./visitor.js";

/** The model name the router puts on its "used up" answer. The same word stands in router/src/rules.js. */
export const USED_UP = "allowance-used-up";
/** The most rounds of tool calls in one run, one less than max_steps in make-network.mjs: the last step writes the answer. */
const ROUNDS = 5;

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
/** A lookup that was asked again under the English name does not count once another lookup came back. */
const latest = (facts) => { const answered = facts.some((fact) => fact.result?.matches || (fact.result?.field === "item" && !fact.result.retry)); return facts.filter((fact) => !fact.result?.retry || !answered); };
const factsOf = (results) => latest(results.filter((one) => one?.result || one?.status === "cancelled" || one?.status === "unknown").map(({ status, result }) => ({ status, result })));
const refusedByVisitor = (fact) => ["declined", "kept"].includes(fact.result?.field);

/** The messages of the turn that is running. A finished answer has text and no tool call. */
export function turnOf(messages) {
  const from = messages.findLastIndex((message) => message.role === "assistant" && !message.tool_calls?.length) + 1;
  return messages.slice(Math.max(from, 1));
}

/** Puts the page's own words where the model's would stand. No sentence of the model reaches the visitor, in any language. */
export function groundAnswers(llm, { today = () => desk.today() } = {}) {
  const model = llm.chat.bind(llm);
  // A model that spent its whole reply thinking, before any lookup, is asked once more.
  const chat = async (call) => {
    const reply = await model(call);
    if (reply.finishReason !== "length" || reply.content.trim() || reply.toolCalls.length || call.messages.at(-1)?.role !== "user") return reply;
    return model({ ...call, messages: [...call.messages, { role: "user", content: "Do not think any longer. Call the first tool you need now." }] });
  };
  let turn = { facts: [], usedUp: "" };
  const done = (content, reply) => ({ usage: null, model: "", ...reply, content, toolCalls: [], finishReason: "stop" });
  const calls = (list, reply) => ({ usage: null, model: "", ...reply, content: "", finishReason: "tool_calls", toolCalls: list.map(([name, args], i) => ({ id: `page-${i}-${name}`, type: "function", function: { name, arguments: JSON.stringify(args) } })) });

  llm.chat = async (call) => {
    const names = (call.tools || []).map((tool) => tool.function.name), messages = turnOf(call.messages);
    const results = factsOf(messages.filter((message) => message.role === "tool").map((message) => parse(message.content)));
    const rounds = messages.filter((message) => message.tool_calls?.length).length, tried = messages.flatMap((message) => message.tool_calls || []).map((one) => one.function?.name);
    const read = () => said(today()), known = (words) => words && words.language !== "other";

    if (!names.includes("waste_desk")) {
      const words = read(), hand = (reply) => { turn.facts.push(...results); return done(results.length ? "Done." : "Nothing was found.", reply); };
      if (rounds >= ROUNDS || results.some(refusedByVisitor)) return hand();
      if (known(words) && results.length) {
        // The desk has read what it needs. The page finishes the changes that the visitor's own words ask for.
        const open = names.includes("website_plan_move") ? openWrites(words, results).filter(([name]) => names.includes(`website_${name}`) && tried.filter((one) => one === `website_${name}`).length < (name === "add_checklist_item" ? 4 : 1)) : [];
        if (open.length) return calls([[`website_${open[0][0]}`, open[0][1]]]);
        return hand();
      }
      let reply;
      try { reply = await chat(call); } catch (error) { if (!results.length || call.signal?.aborted) throw error; return hand(); }
      if (reply.model === USED_UP) turn.usedUp = reply.content;
      else if (reply.toolCalls.length) return reply;
      return hand(reply);
    }

    const begins = messages.every((message) => message.role === "user");
    if (begins) turn = { facts: [], usedUp: "" };
    const typed = call.messages.filter((message) => message.role === "user" && !/^Browser action receipts/.test(message.content)).map((message) => String(message.content));
    visitor.messages = heard(typed, today()); visitor.tongue = answerTongue(typed); visitor.tongued = visitor.messages.some((text, i) => text !== typed[i]); const lunar = visitor.tongued && waitsForSolar(typed, today());
    if (begins) {
      if (visitor.messages.length === 1) { visitor.scoped = null; visitor.dayAnswers.clear(); visitor.dayAsked.clear(); visitor.yearAnswers.clear(); }
      const at = visitor.messages.length - 1;
      visitor.replies = new Set([...(visitor.replies || [])].filter((one) => one < at));
      if (visitor.question || visitor.sent) visitor.replies.add(at);
      // The last answer took this year for a signing day: "it was 2025" puts it right.
      if (visitor.years && !visitor.question?.years) yearAnswer(at, visitor.years, visitor.yearsLang, today(), true); visitor.years = null;
      visitor.asked = visitor.question?.slot || ""; if (["moveDay", "signed"].includes(visitor.asked)) { visitor.dayAsked.set(at, visitor.asked); const { years } = visitor.question; if (!years) visitor.dayAnswers.set(at, visitor.asked); else yearAnswer(at, years, visitor.question.lang, today()); } visitor.question = null; visitor.sent = false;
      // A no typed in words ends the wishes before it, as the button does.
      if (saidNo()) noteNo();
    }
    for (const [at, text] of visitor.yearAnswers) if (at < visitor.messages.length) visitor.messages[at] = text;
    const words = read();
    // The newest message can put the day of a saved list in question, or settle it. Only the mark changes, never the list.
    if (begins && words) for (const [role, day] of [["move", desk.move?.date?.date], ["sign", desk.move?.signed]]) { const verdict = words.newest[role]; if (day && verdict) desk.doubt(role, verdict !== day); }
    // The saved day was a lunar one, or may have been: the list says so until the day is given.
    if (begins && words && lunar) for (const [role, day, known] of [["move", desk.move?.date?.date, words.dates.length], ["sign", desk.move?.signed, words.signed]]) if (day && !known) desk.doubt(role, true);
    const lang = words?.answerIn || (["ko", "es"].includes(words?.language) ? words.language : "en");
    // The whole line that says for whom an answer holds stands once in a visit and language, then a short one.
    if (words) words.scoped = !!visitor.scoped?.has(lang);
    const facts = () => [...turn.facts, ...results];
    const finish = (reply) => {
      const answer = compose(words, facts(), lang);
      const tongue = lang === "en" ? visitor.tongue : "";
      // A lunar day was told: no day stands on a button, and the common calendar is asked for by name.
      if (lunar && ["moveDay", "signed"].includes(answer.question?.slot)) { answer.question.options = []; answer.text += `\n\n${TEXTS["K.solar"][0]}`; }
      visitor.question = answer.question && { ...answer.question, lang, tongue }; if (answer.years) { visitor.years = answer.years; visitor.yearsLang = lang; }
      if (answer.text.startsWith(scopeOf(lang))) (visitor.scoped ??= new Set()).add(lang);
      return done([answer.empty && turn.usedUp ? "" : into(answer.text, tongue), turn.usedUp].filter(Boolean).join("\n\n"), reply);
    };
    // A question that only fixed words answer needs no agent.
    if (!facts().length && compose(words, [], lang).fixed) return finish();
    let reply = null;
    if (!turn.usedUp && rounds < ROUNDS) {
      try { reply = await chat(call); } catch (error) { if (call.signal?.aborted || (!facts().length && compose(words, [], lang).empty)) throw error; }
      if (reply?.model === USED_UP) turn.usedUp = reply.content;
      else if (reply?.toolCalls.length && !(facts().some(refusedByVisitor) && reply.toolCalls.every((one) => (one.function?.name || one.name) === "moving_desk"))) return reply;
      // A change the visitor asked for, and no agent has seen to it: the page sends it to the moving desk, once.
      if (reply && !turn.usedUp && !tried.includes("moving_desk") && openWrites(words, facts()).length) return calls([["moving_desk", { request: words.whole }]], reply);
    }
    return finish(reply);
  };
}

/** First number of each numbered list. Details under a step split one list into several, so the count goes on. */
export function listStarts(blocks) {
  let count = 0, last = "";
  return blocks.map(({ tag, items }) => {
    if (tag === "OL") {
      const start = count + 1;
      count += items;
      last = tag;
      return start;
    }
    // Bullets, or text right under a step, belong to that step. Anything else ends the list.
    if (!(count && (tag === "UL" || (tag === "P" && last === "OL")))) count = 0;
    last = tag;
    return null;
  });
}

const LINK = /<?(https:\/\/[^\s<>"'()]*[^\s<>"'().,;:!?])>?/g;

function linkText(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found = [];
  while (walker.nextNode()) if (walker.currentNode.data.includes("https://") && !walker.currentNode.parentElement.closest("a, pre")) found.push(walker.currentNode);
  for (const node of found) {
    const parts = [];
    let end = 0;
    for (const match of node.data.matchAll(LINK)) {
      parts.push(node.data.slice(end, match.index), Object.assign(document.createElement("a"), { href: match[1], textContent: match[1], target: "_blank", rel: "noopener noreferrer" }));
      end = match.index + match[0].length;
    }
    if (parts.length) node.replaceWith(...parts, node.data.slice(end));
  }
}

export function tidyAnswer(answer) {
  const blocks = [...answer.children];
  const starts = listStarts(blocks.map((block) => ({ tag: block.tagName, items: block.children.length })));
  blocks.forEach((block, i) => { if (starts[i] && block.start !== starts[i]) block.start = starts[i]; });
  linkText(answer);
}

export function tidyAnswers(box) {
  const tidy = () => box.querySelectorAll(".ns-msg.bot.ns-rich").forEach(tidyAnswer);
  new MutationObserver(tidy).observe(box, { childList: true, subtree: true });
}
