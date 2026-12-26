// Around the unchanged runtime: the agents choose desks and carry out changes, the page writes the answer, and links and lists work.
import { into } from "./tongue-speak.js";
import { TEXTS } from "./tongue-texts.js";
import { NOT_SIGNED, answerTongue, fold, hasTongue, isEven } from "./tongues.js";
import { desk } from "./desk.js";
import { askFor, doubtLines, scopeOf } from "./plain.js";
import { compose, openWrites } from "./reply.js";
import { SAY, noteNo, said, saidNo, visitor, yearAnswer } from "./visitor.js";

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

/** The saved list is marked for as long as something that it was made from is in doubt, and after an answer that differs from it. */
function markOpen({ open, unsigned, pressed, home }) {
  if (!desk.move) return;
  const lease = desk.move.signed ? "sign" : "move";
  if (open.move) desk.doubt("move", true); if (open.sign || (unsigned && desk.move.signed)) desk.doubt("sign", true);
  if (open.home) desk.doubt(lease, true); else if (pressed === "home" && !open[lease]) desk.doubt(lease, (home === "rents") !== !!desk.move.renting);
}
/** The first open question, the home before the days: { text, question }. */
function askOpen(open, lang) {
  const role = ["home", "move", "sign"].find((one) => open[one]), slot = { home: "home", move: "moveDay", sign: "signed" }[role], { days, lunar } = open[role];
  // No lunar day stands on a button, and the common calendar is asked for by name. Where both days are in doubt, one may be the other.
  const offer = lunar || role === "home" ? [] : [...new Set([...days, ...(open.move && open.sign && !open.move.lunar && !open.sign.lunar ? [...open.move.days, ...open.sign.days] : [])])];
  const options = role === "home" ? SAY.home[lang] : [...offer.map((day) => SAY[slot](day, lang)), ...(role === "sign" ? [NOT_SIGNED[lang]] : [])];
  const marked = desk.move ? doubtLines({ checklist: desk.current(), move: desk.move }, lang) : [];
  return { text: [...marked, askFor([slot], lang), lunar ? TEXTS["K.solar"][0] : ""].filter(Boolean).join("\n\n"), question: { slot, text: askFor([slot], lang), options } };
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
    // A chat with Chinese or Vietnamese in it is read by tongues.js first. Any other goes to the readers as it was typed.
    const mixed = hasTongue(typed); const answered = visitor.question?.slot || visitor.sent; if (mixed && begins && typed.length > 1 && answered) visitor.dayAsked.set(typed.length - 1, answered);
    const heardAs = mixed ? fold(typed, today()) : null; visitor.messages = heardAs ? heardAs.messages : typed; visitor.tongue = answerTongue(typed);
    if (heardAs && (heardAs.open.sign || heardAs.unsigned || heardAs.pressed === "sign")) visitor.yearAnswers.clear();
    if (begins) {
      if (visitor.messages.length === 1) { visitor.scoped = null; visitor.dayAnswers.clear(); visitor.dayAsked.clear(); visitor.yearAnswers.clear(); }
      const at = visitor.messages.length - 1;
      visitor.replies = new Set([...(visitor.replies || [])].filter((one) => one < at));
      if ((visitor.question || visitor.sent) && !heardAs?.wish) visitor.replies.add(at);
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
    if (begins && heardAs) markOpen(heardAs);
    const lang = words?.answerIn || (["ko", "es"].includes(words?.language) ? words.language : "en");
    // The whole line that says for whom an answer holds stands once in a visit and language, then a short one.
    if (words) words.scoped = !!visitor.scoped?.has(lang);
    const facts = () => [...turn.facts, ...results];
    const finish = (reply) => {
      const answer = compose(words, facts(), lang);
      const tongue = lang === "en" ? visitor.tongue : "";
      visitor.question = answer.question && { ...answer.question, lang, tongue }; if (answer.years) { visitor.years = answer.years; visitor.yearsLang = lang; }
      if (answer.text.startsWith(scopeOf(lang))) (visitor.scoped ??= new Set()).add(lang);
      // Two languages in the first message, about even: the other one is offered in one line, in the page's own words.
      const even = typed.length === 1 && isEven(typed[0]), other = !even ? "" : tongue ? /^.*?\./.exec(TEXTS["J.lead"][0])[0] : /[^.]*tiếng Việt[^.]*\./.exec(TEXTS["K.greeting"][3])?.[0].trim();
      return done([answer.empty && turn.usedUp ? "" : into(answer.text, tongue), other, turn.usedUp].filter(Boolean).join("\n\n"), reply);
    };
    // Something the visitor said is in doubt: the page asks for it with buttons before anything else, and no agent is called.
    if (heardAs && !heardAs.raw && Object.keys(heardAs.open).length) { const answer = askOpen(heardAs.open, lang); visitor.question = { ...answer.question, lang, tongue: lang === "en" ? visitor.tongue : "" }; return done(into(answer.text, visitor.question.tongue)); }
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
