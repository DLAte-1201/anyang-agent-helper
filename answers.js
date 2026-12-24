// Two repairs around the unchanged runtime: a model reply that is empty or cut off, and how answers are drawn.

export const CUT_OFF = "That answer was cut off. Please ask once more, or use the tools on this page.";
export const STOPPED = "There was more, but it did not fit. Please ask about one thing at a time.";
const KOREAN = { [CUT_OFF]: "답변이 중간에 끊겼습니다. 다시 한 번 물어보시거나 이 페이지의 도구를 써 주세요.", [STOPPED]: "답변이 길어 여기서 멈췄습니다. 한 번에 한 가지씩 물어봐 주세요." };

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
const isData = (text) => /^[[{]/.test(text);

/** Whether the visitor's latest message is mostly Korean. */
export function asksInKorean(messages) {
  const text = String(messages.findLast((message) => message.role === "user")?.content ?? "");
  return (text.match(/\p{Script=Hangul}/gu) || []).length > (text.match(/\p{Script=Latin}/gu) || []).length;
}

/** The text up to its last finished sentence, or "" when no sentence is finished. */
export function wholeSentences(text) {
  // The mark must follow a word, so the "2." of a list is no ending, and a space must follow it, so a link or 1.5 is none.
  const ends = [...text.matchAll(/(?<!(?:^|\n)[ \t]*\d+)[.!?。][)"”’*_]*(?=\s)/g)];
  const end = ends.at(-1);
  const kept = end ? text.slice(0, end.index + end[0].length).trim() : "";
  return (kept.match(/\*\*/g) || []).length % 2 ? `${kept}**` : kept;
}

/** What the tools and specialists returned since the visitor's last message. */
function resultsOf(messages) {
  const from = messages.findLastIndex((message) => message.role === "user") + 1;
  return messages.slice(from).filter((message) => message.role === "tool").map((message) => parse(message.content));
}
const factsOf = (results) => results.filter((one) => one?.result || one?.status === "cancelled" || one?.status === "unknown").map(({ status, result }) => ({ status, result }));

/**
 * What to say when the model spent its reply thinking and wrote nothing, or was cut off.
 * A specialist hands on the facts its tools returned. The front desk repeats what the specialist said,
 * and `plain` turns facts into a finished answer. `known` maps a specialist's text to the facts behind it.
 */
export function rescue(messages, toolNames, plain = () => "", known = new Map()) {
  const results = resultsOf(messages);
  if (!toolNames.includes("waste_desk")) {
    const facts = factsOf(results);
    return facts.length ? JSON.stringify(facts) : "";
  }
  const korean = asksInKorean(messages);
  const said = results.map((one) => {
    if (typeof one?.text !== "string") return plain(factsOf([one]), korean);
    const text = one.text.trim();
    if (isData(text)) return plain([parse(text)].flat().filter(Boolean), korean);
    return (korean && known.has(text) && plain(known.get(text), korean)) || text;
  });
  return said.length && said.every(Boolean) ? said.join("\n\n") : korean ? KOREAN[CUT_OFF] : CUT_OFF;
}

/** `plain` writes facts as an answer. `clean` repairs an answer before the visitor sees it. */
export function rescueEmptyReplies(llm, plain, clean = (text) => text) {
  const chat = llm.chat.bind(llm);
  const known = new Map();
  llm.chat = async (call) => {
    const reply = await chat(call);
    const names = (call.tools || []).map((tool) => tool.function.name);
    const front = names.includes("waste_desk");
    const written = reply.content.trim(), cut = reply.finishReason === "length";
    if (reply.toolCalls.length) return reply;
    if (written && !cut) {
      if (!front) {
        known.set(written, factsOf(resultsOf(call.messages)));
        return reply;
      }
      const tidy = clean(reply.content);
      // A reply that was nothing but raw data counts as empty.
      if (tidy.trim()) return { ...reply, content: tidy };
    }
    let content = rescue(call.messages, names, plain, known);
    const korean = asksInKorean(call.messages);
    // No facts to fall back on: keep the sentences that were finished, and say that there was more.
    const kept = cut ? wholeSentences(reply.content) : "";
    if (kept && (!content || content === CUT_OFF || content === KOREAN[CUT_OFF])) content = front ? `${kept}\n\n${korean ? KOREAN[STOPPED] : STOPPED}` : kept;
    if (front) content = clean(content);
    if (content && !written) call.onContentDelta?.(content);
    return { ...reply, content };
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
