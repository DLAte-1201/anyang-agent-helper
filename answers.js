// Around the unchanged runtime: answers are written from checked facts, and drawn with working lists and links.
import { PHONES } from "./data.js";
import { cannotAct, leadOf, onlyKnownFigures, stillNeeded } from "./plain.js";
import { cityIn, elsewhere, otherNamed } from "./desk.js";
import { languageOf, said, visitor } from "./visitor.js";

/** The model name the router puts on its "used up" answer. The same word stands in router/src/rules.js. */
export const USED_UP = "allowance-used-up";

export const CUT_OFF = "That answer was cut off. Please ask once more, or use the tools on this page.";
export const STOPPED = "There was more, but it did not fit. Please ask about one thing at a time.";
const KOREAN = { [CUT_OFF]: "답변이 중간에 끊겼습니다. 다시 한 번 물어보시거나 이 페이지의 도구를 써 주세요.", [STOPPED]: "답변이 길어 여기서 멈췄습니다. 한 번에 한 가지씩 물어봐 주세요." };

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };

/** The text up to its last finished sentence, or "" when no sentence is finished. */
export function wholeSentences(text) {
  // The mark must follow a word, so the "2." of a list is no ending, and a space must follow it, so a link or 1.5 is none.
  const ends = [...text.matchAll(/(?<!(?:^|\n)[ \t]*\d+)[.!?。][)"”’*_]*(?=\s)/g)];
  const end = ends.at(-1);
  const kept = end ? text.slice(0, end.index + end[0].length).trim() : "";
  return (kept.match(/\*\*/g) || []).length % 2 ? `${kept}**` : kept;
}

/** A lookup that was asked again under the English name does not count once another lookup came back. */
const latest = (facts) => { const answered = facts.some((fact) => fact.result?.matches || (fact.result?.field === "item" && !fact.result.retry)); return facts.filter((fact) => !fact.result?.retry || !answered); };
const factsOf = (results) => latest(results.filter((one) => one?.result || one?.status === "cancelled" || one?.status === "unknown").map(({ status, result }) => ({ status, result })));

const refusedByVisitor = (fact) => ["declined", "kept"].includes(fact.result?.field);

/** The messages of the turn that is running. A finished answer has text and no tool call. */
export function turnOf(messages) {
  const from = messages.findLastIndex((message) => message.role === "assistant" && !message.tool_calls?.length) + 1;
  return messages.slice(Math.max(from, 1));
}

/** The matches the waste desk chose. It answers "thing = id" or "thing = none" for each lookup; the best match counts when it named none of them. */
export function chosen(facts, text) {
  const lines = text.toLowerCase().split(/\n|;/);
  return facts.map((fact) => {
    const { matches, asked = "" } = fact.result || {};
    if (!matches) return fact;
    const line = facts.length === 1 ? text.toLowerCase() : lines.find((one) => one.includes(asked.toLowerCase())) || "";
    const match = matches.find((one) => new RegExp(`(?<![\\w-])${one.id}(?![\\w-])`).test(line.split("=").at(-1)));
    if (match) return { ...fact, result: { ...fact.result, matches: [match] } };
    if (!/\bnone\b/.test(line)) return { ...fact, result: { ...fact.result, matches: matches.slice(0, 1) } };
    return { ...fact, result: { ok: false, field: "item", asked, reason: `This site has no entry for that. The ${PHONES.city.name} can tell you: ${PHONES.city.number}.` } };
  });
}

/**
 * Puts code between the model and the visitor. The model chooses the desk, the lookup and its arguments, and may explain
 * in one sentence. Steps, fees, dates and links are written from what the page's own functions returned.
 * `write` turns facts into a finished answer, `clean` tidies text the model wrote.
 */
export function groundAnswers(llm, { write, clean, today = () => Date.now(), things = () => [] }) {
  const ask = llm.chat.bind(llm);
  // A model that spent its whole reply thinking, before any lookup, is asked once more.
  const chat = async (call) => {
    const reply = await ask(call);
    if (reply.finishReason !== "length" || reply.content.trim() || reply.toolCalls.length || call.messages.at(-1)?.role !== "user") return reply;
    return ask({ ...call, messages: [...call.messages, { role: "user", content: "Do not think any longer. Call the first tool you need now." }] });
  };
  let turn = { facts: [], usedUp: "" };
  llm.chat = async (call) => {
    const names = (call.tools || []).map((tool) => tool.function.name);
    const front = names.includes("waste_desk");
    const messages = turnOf(call.messages);
    const results = factsOf(messages.filter((message) => message.role === "tool").map((message) => parse(message.content)));
    const done = (content, reply) => ({ usage: null, model: "", ...reply, content, toolCalls: [], finishReason: "stop" });

    if (!front) {
      // The specialist's own task text is not the visitor's language, so it is always told in English.
      const hand = (facts, reply) => { turn.facts.push(...facts); return done(write(facts, false), reply); };
      // Every lookup named one known thing and the request seems to hold no other: there is nothing left to choose.
      const task = call.messages.findLast((message) => message.role === "user")?.content || "";
      const found = results.flatMap((one) => (one.result?.matches || []).map((match) => match.id));
      if (names.includes("website_find_disposal") && languageOf(task) !== "other" && results.length && results.every((one) => one.result?.exact) && things(task).every((id) => found.includes(id))) return hand(chosen(results, ""));
      let reply = await chat(call);
      // The visitor said no, or wants the list left alone. A desk that only tries the same again is stopped here.
      const tried = messages.flatMap((message) => message.tool_calls || []).map((one) => one.function?.name);
      if (results.some(refusedByVisitor) && reply.toolCalls.every((one) => tried.includes(one.function?.name))) return hand(results);
      const words = said(today());
      // The visitor asked for the plan and gave every detail, and the model stopped at reading the rules. Remind it once.
      if (names.includes("website_plan_move") && !reply.toolCalls.length && reply.model !== USED_UP && words?.wantsPlan && words.dates.length === 1 && words.status && words.home && !results.some((one) => one.result?.move && !one.result.rules)) {
        const reminder = `The visitor asked for the plan on their checklist: moving day ${words.dates[0]}, ${words.status}, ${words.home}. Call website_plan_move now.`;
        reply = await chat({ ...call, messages: [...call.messages, { role: "assistant", content: reply.content || "Not planned yet." }, { role: "user", content: reminder }] });
      }
      if (reply.model === USED_UP) turn.usedUp = reply.content;
      else if (reply.toolCalls.length) return reply;
      if (!results.length) return { ...reply, content: reply.model === USED_UP ? "" : reply.content || CUT_OFF };
      return hand(chosen(results, reply.content), reply);
    }

    if (messages.every((message) => message.role === "user")) turn = { facts: [], usedUp: "" };
    visitor.messages = call.messages.filter((message) => message.role === "user" && !/^Browser action receipts/.test(message.content)).map((message) => String(message.content));
    const words = said(today());
    const korean = words?.language === "ko";
    const facts = [...turn.facts, ...results];
    // Another city's rules are not here, so no model is asked for them. A ride has its own list of stations.
    const city = cityIn(words?.last), ride = /subway|train|metro|\bride\b|station|\bline [1-9]|지하철|전철|역에서|역까지|호선/i.test(words?.last || "");
    if (city && !ride && !facts.length) return done(write([{ status: "succeeded", result: elsewhere(city) }], korean, words));
    // Once the allowance is used up, another call would only be refused again.
    const reply = turn.usedUp ? null : await chat(call);
    const again = reply?.toolCalls.length && facts.some(refusedByVisitor) && reply.toolCalls.every((one) => (one.function?.name || one.name) === "moving_desk");
    if (reply?.toolCalls.length && !again) return reply;
    if (again) reply.content = "";
    if (reply?.model === USED_UP) turn.usedUp = reply.content;
    if (turn.usedUp) return done([write(facts, korean, words), turn.usedUp].filter(Boolean).join("\n\n"), reply);

    const cut = reply.finishReason === "length";
    let spoken = clean(cut ? wholeSentences(reply.content) : reply.content).trim();
    const known = `${JSON.stringify(facts)}\n${call.messages.filter((message) => message.role === "user").map((message) => message.content).join("\n")}`;
    const onlyAbout = facts.every((fact) => fact.result?.helpsWith);
    // Small talk, or a question back to the visitor: there is nothing to look up, so the model answers, without figures of its own.
    if (onlyAbout) {
      if (spoken && onlyKnownFigures(spoken, known)) return done(cut ? `${spoken}\n\n${korean ? KOREAN[STOPPED] : STOPPED}` : spoken, reply);
      return done(write(facts, korean, words) || (korean ? KOREAN[CUT_OFF] : CUT_OFF), reply);
    }
    const checked = write(facts, korean, words);
    if (!checked) return done(korean ? KOREAN[CUT_OFF] : CUT_OFF, reply);
    if (words?.language === "other") {
      // The model translates. An empty reply is asked for once more, and one with figures of its own is left out.
      // Steps copied in English are no translation.
      const translated = (text) => languageOf(text) === "other" && !checked.split("\n").some((line) => line.length > 60 && !line.startsWith("http") && text.includes(line.replace(/^\d+\. /, "")));
      let own = translated(spoken) ? spoken : "";
      if (!own) {
        const again = await chat({ ...call, tools: undefined, messages: [...call.messages, { role: "user", content: `Do not think any longer and call no tool. Write the answer for the visitor now, in the language of this message: ${words.last}\nUse only these facts:\n${checked}` }] });
        if (again.model !== USED_UP) own = clean(again.finishReason === "length" ? wholeSentences(again.content) : again.content).trim();
      }
      spoken = own && translated(own) && onlyKnownFigures(own, `${known}\n${checked}`) ? own : "The translation did not work this time. These are the checked facts in English.";
    }
    if (words?.language === "other" && spoken) return done(`${spoken}\n\n**Checked against the official pages (English). Where the two differ, this part counts.**\n\n${checked}`, reply);
    let opening = cannotAct(words?.recent || "", korean) || (korean || facts.length > 1 || !facts[0].result?.matches ? "" : leadOf(spoken, `${known}\n${checked}`));
    // A sentence that only repeats the heading under it adds nothing.
    const plainWords = (text) => (text.toLowerCase().match(/\p{L}{3,}/gu) || []).sort().join(" ");
    if (checked.split("\n").some((line) => plainWords(line) === plainWords(opening))) opening = "";
    const beside = facts.some((fact) => fact.result?.matches || fact.result?.checklist) && otherNamed(words?.last || "");
    if (beside) opening = [opening, korean ? `아래 내용은 안양시 규정이고 ${beside}에는 맞지 않을 수 있습니다.` : `This holds for Anyang, not for ${beside}.`].filter(Boolean).join(" ");
    const more = facts.some((fact) => fact.result?.move || fact.result?.ok === false) ? "" : stillNeeded(words, korean);
    return done([opening, checked, more].filter(Boolean).join("\n\n"), reply);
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
