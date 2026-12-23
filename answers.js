// Two repairs around the unchanged runtime: a model reply that ends with no text, and how answers are drawn.

export const CUT_OFF = "That answer was cut off. Please ask once more, or use the tools on this page.";

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };

/**
 * What to say when the model spent its reply thinking and wrote nothing, or was cut off.
 * A specialist hands on the facts its tools returned. The front desk repeats what the specialist said.
 */
export function rescue(messages, toolNames) {
  const results = [];
  for (let i = messages.length - 1; i >= 0 && messages[i].role === "tool"; i--) results.unshift(parse(messages[i].content));
  const facing = toolNames.includes("waste_desk");
  if (!facing) {
    const facts = results.filter((one) => one?.result).map((one) => ({ status: one.status, result: one.result }));
    return facts.length ? JSON.stringify(facts) : "";
  }
  const said = results.map((one) => (typeof one?.text === "string" ? one.text.trim() : "")).filter(Boolean);
  return said.length && said.length === results.length && !said.some((text) => /^[[{]/.test(text)) ? said.join("\n\n") : CUT_OFF;
}

export function rescueEmptyReplies(llm) {
  const chat = llm.chat.bind(llm);
  llm.chat = async (call) => {
    const reply = await chat(call);
    const names = (call.tools || []).map((tool) => tool.function.name);
    const written = reply.content.trim(), cut = reply.finishReason === "length";
    if (reply.toolCalls.length || (written && !cut)) return reply;
    // The visitor has already seen a half-written answer, so say that it stopped.
    if (written && names.includes("waste_desk")) {
      call.onContentDelta?.(`\n\n${CUT_OFF}`);
      return { ...reply, content: `${reply.content}\n\n${CUT_OFF}` };
    }
    const content = rescue(call.messages, names) || reply.content;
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
