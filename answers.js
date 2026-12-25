// Around the unchanged runtime: answers are written from checked facts, and drawn with working lists and links.
import { PHONES } from "./data.js";
import { asksOutside, cannotAct, noFacts, onlyChecked, stillNeeded, topicsIn, topicsText } from "./plain.js";
import { cityIn, desk, elsewhere, otherNamed } from "./desk.js";
import { languageOf, said, visitor } from "./visitor.js";

/** The model name the router puts on its "used up" answer. The same word stands in router/src/rules.js. */
export const USED_UP = "allowance-used-up";

export const CUT_OFF = "That answer was cut off. Please ask once more, or use the tools on this page.";
export const STOPPED = "There was more, but it did not fit. Please ask about one thing at a time.";
/** The most rounds of tool calls in one run, one less than max_steps in make-network.mjs: the last step writes the answer. */
const ROUNDS = 5;
const HELP = "I have not looked anything up for that. Ask me how to throw something away in Anyang, how to ride between its subway stations, or what to report when you move in. For anything else, call the city: 031-8045-7000.";
const KOREAN = { [HELP]: "그것에 대해서는 찾아본 것이 없습니다. 안양에서 물건을 버리는 방법, 지하철 이용, 이사할 때 하는 신고를 물어봐 주세요. 다른 문의는 안양시 콜센터 031-8045-7000으로 하세요.", [CUT_OFF]: "답변이 중간에 끊겼습니다. 다시 한 번 물어보시거나 이 페이지의 도구를 써 주세요.", [STOPPED]: "답변이 길어 여기서 멈췄습니다. 한 번에 한 가지씩 물어봐 주세요." };

const SPANISH = { [HELP]: "No he consultado nada sobre eso. Pregúntame cómo tirar algo en Anyang, cómo ir entre sus estaciones de metro o qué declarar al mudarte. Para lo demás, llama a la ciudad: 031-8045-7000.", [CUT_OFF]: "La respuesta se ha cortado. Pregunta otra vez o usa las herramientas de esta página.", [STOPPED]: "Había más, pero no cabía. Pregunta una sola cosa cada vez." };
const inWords = (text, lang) => (lang === "ko" ? KOREAN : lang === "es" ? SPANISH : {})[text] || text;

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

// One message can hold two errands. The model is asked to call a desk for each, and when it forgot one, the page calls it.
const THROWS = /\bthrow|\bdispos|\bget rid\b|\bput\b[^.?!]{0,40}\bout\b|\brecycl|\btrash\b|\bwaste\b|\bcollect|\btake\b[^.?!]{0,30}\baway\b|버리|버려|버릴|배출|내놓|내놔|내다|수거|\btir(?:o|ar|e)|\bdesech|\bdeshac|\brecicl|\bbotar/i;
const PRICES = /\bhow much\b|\bfees?\b|\bprices?\b|\bcosts?\b|수수료|얼마|요금|\bcu[aá]nto (?:cuesta|vale|es)|\btarifa|\bprecio/i;
const LEASES = /\blease\b|임대차|전월세 ?신고|확정 ?일자|\bcontrato\b/i;
const MOVES = /\bmov(?:e|ed|ing)\b|이사|전입|\bmud/i, FILES = /\breport|\bregist(?:er|ration)\b|\bdeadline|\bby when\b|\buntil when\b|\bcheck ?list|\bpaperwork|\bplan\b|\bstamp\b|신고|기한|언제까지|체크리스트|확정일자|계획|\bdeclar|\bplazo|\blista\b/i;
/** The desks a message needs and that have not been asked in this turn. */
export function forgotten(text, facts, asked, things) {
  const waste = facts.some(({ result }) => result?.matches || ["item", "city"].includes(result?.field));
  const move = facts.some(({ status, result }) => status === "cancelled" || result?.rules || result?.move || result?.checklist || (result?.ok === false && result.field !== "item"));
  return [!waste && (THROWS.test(text) || PRICES.test(text)) && things(text).length && "waste_desk", !move && (MOVES.test(text) || LEASES.test(text)) && FILES.test(text) && "moving_desk"].filter((name) => name && !asked.includes(name));
}

const UNDONE = {
  en: { waste_desk: "I did not finish the part about throwing things away. Please ask that again on its own.", moving_desk: "I did not finish the part about moving. Please ask that again on its own, or use the moving form on this page." },
  ko: { waste_desk: "버리는 방법은 답을 끝내지 못했습니다. 그것만 따로 다시 물어봐 주세요.", moving_desk: "이사에 대한 답을 끝내지 못했습니다. 그것만 따로 다시 묻거나 이 페이지의 이사 양식을 써 주세요." },
  es: { waste_desk: "No he terminado la parte sobre qué tirar. Pregúntala otra vez por separado.", moving_desk: "No he terminado la parte sobre la mudanza. Pregúntala otra vez por separado o usa el formulario de esta página." },
};

const LEFT = { en: (names) => `I did not look up: ${names}. Please ask about that on its own.`, ko: (names) => `찾아보지 못한 것: ${names}. 그것만 따로 다시 물어봐 주세요.`, es: (names) => `No he consultado: ${names}. Pregúntalo por separado.` };
const HELLO = /^\s*(?:hello|hi|hey|good (?:morning|afternoon|evening)|thanks?|thank you|안녕|감사|고마|hola|buen[oa]s|gracias)\b|^\s*(?:안녕|감사|고마|고맙)/i;
const WELCOME = { en: "Hello! ", ko: "안녕하세요. ", es: "¡Hola! " };

const SICK = /\bfever\b|\bpharmac|\bdoctor\b|\bhospital\b|\bclinic\b|\bambulance\b|\bemergency\b|열이 (?:나|있)|소아과|약국|응급|병원|\bfarmacia|\bmédico\b|\bfiebre\b|\burgencias?\b/i;
const HEALTH = {
  en: `This site cannot help with illness. In an emergency call ${PHONES.emergency.number}. Pharmacies open at night and on holidays, in Korean: http://www.pharm114.or.kr`,
  ko: `이 사이트는 진료 안내를 하지 않습니다. 응급이면 ${PHONES.emergency.number}에 전화하세요. 밤이나 휴일에 문을 여는 약국은 http://www.pharm114.or.kr 에서 찾을 수 있습니다.`,
  es: `Este sitio no puede ayudar con enfermedades. En una emergencia llama al ${PHONES.emergency.number}. Farmacias abiertas de noche y en festivos, en coreano: http://www.pharm114.or.kr`,
};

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
    if (!matches || fact.result.every) return fact;
    const line = facts.length === 1 ? text.toLowerCase() : lines.find((one) => one.includes(asked.toLowerCase())) || "";
    const match = matches.find((one) => new RegExp(`(?<![\\w-])${one.id}(?![\\w-])`).test(line.split("=").at(-1)));
    if (match) return { ...fact, result: { ...fact.result, matches: [match] } };
    if (!/\bnone\b/.test(line)) return { ...fact, result: { ...fact.result, matches: matches.slice(0, 1) } };
    return { ...fact, result: { ok: false, field: "item", asked, reason: `This site has no entry for that. Ask the ${PHONES.city.name}: ${PHONES.city.number}.` } };
  });
}

/**
 * Puts code between the model and the visitor. The model chooses the desk, the lookup and its arguments, and may explain
 * nothing by itself: steps, fees, dates and links are written from what the page's own functions returned.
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
      const hand = (facts, reply) => { turn.facts.push(...facts); return done(write(facts, "en"), reply); };
      // Every lookup named one known thing and the request seems to hold no other: there is nothing left to choose.
      const task = call.messages.findLast((message) => message.role === "user")?.content || "";
      const found = results.flatMap((one) => (one.result?.matches || []).map((match) => match.id));
      if (names.includes("website_find_disposal") && !["other", "es"].includes(languageOf(task)) && results.length && results.every((one) => one.result?.exact) && things(task).every((id) => found.includes(id))) return hand(chosen(results, ""));
      // The last step is kept for what is already there.
      if (messages.filter((message) => message.tool_calls?.length).length >= ROUNDS) return hand(chosen(results, ""));
      let reply;
      try { reply = await chat(call); } catch (error) { if (!results.length || call.signal?.aborted) throw error; return hand(chosen(results, "")); }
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
    const lang = ["ko", "es"].includes(words?.language) ? words.language : "en";
    const facts = [...turn.facts, ...results];
    // Another city's rules are not here, so no model is asked for them. A ride has its own list of stations.
    const topics = topicsIn(words?.last || "", words?.status || ""), city = topics.includes("oldbags") && !facts.length ? "" : cityIn(words?.last), ride = /subway|train|metro|\bride\b|station|\bline [1-9]|지하철|전철|역에서|역까지|호선/i.test(words?.last || "");
    if (city && !ride && !facts.length) return done(write([{ status: "succeeded", result: elsewhere(city) }], lang, words));
    const last = words?.last || "";
    const extra = topicsText(topics, lang);
    // A question that is only about one of the fixed topics needs no model.
    const files = MOVES.test(last) && /\bplan\b|check ?list|\bby when\b|\buntil when\b|\bhow (?:do|can) i (?:report|register)|언제까지|체크리스트|계획|\blista\b|\bplazo\b/i.test(last);
    const throwing = (THROWS.test(last) || PRICES.test(last)) && desk.thingsIn(last).some((id) => id !== "plastic-bag" && !(topics.includes("water") && id === "pet-bottle"));
    if (extra && !facts.length && !ride && !files && !throwing) return done([extra, asksOutside(last) ? noFacts(lang, true) : ""].filter(Boolean).join("\n\n"));
    // So does one about an errand this site holds nothing about.
    if (!facts.length && asksOutside(last) && !extra && !ride && !THROWS.test(last) && !PRICES.test(last) && !(MOVES.test(last) && FILES.test(last) && /\bmov|이사|전입|\bmud/i.test(last))) return done(noFacts(lang));
    if (SICK.test(last) && !THROWS.test(last) && !MOVES.test(last) && !ride && !facts.length) return done(HEALTH[lang]);
    // Once the allowance is used up, another call would only be refused again.
    // The last step is kept for the results that are there, and a call that failed does not take them away.
    const rounds = messages.filter((message) => message.tool_calls?.length).length;
    const finish = () => ({ content: "", toolCalls: [], finishReason: "stop", model: "", late: true });
    let reply = null;
    if (!turn.usedUp) {
      if (rounds >= ROUNDS) reply = finish();
      else try { reply = await chat(call); } catch (error) { if (!facts.length || call.signal?.aborted) throw error; reply = finish(); }
    }
    const again = reply?.toolCalls.length && facts.some(refusedByVisitor) && reply.toolCalls.every((one) => (one.function?.name || one.name) === "moving_desk");
    if (reply?.toolCalls.length && !again) return reply;
    const asked = messages.flatMap((message) => message.tool_calls || []).map((one) => one.function?.name);
    const missed = reply && !reply.late && reply.model !== USED_UP && !again ? forgotten(last, facts, asked, things) : [];
    if (missed.length) return { ...reply, content: "", finishReason: "tool_calls", toolCalls: missed.map((name) => ({ id: `page-${name}`, type: "function", function: { name, arguments: JSON.stringify({ request: last }) } })) };
    if (again) reply.content = "";
    if (reply?.model === USED_UP) turn.usedUp = reply.content;
    if (turn.usedUp) return done([write(facts, lang, words), extra, turn.usedUp].filter(Boolean).join("\n\n"), reply);

    // Nothing was looked up, or only what this site is for: no sentence of the model is shown, whatever its words.
    // A claim in other words ("닷새 안에") is a claim too, and no list of patterns finds them all.
    const outside = asksOutside(last) ? noFacts(lang, true) : "";
    if (facts.every((fact) => fact.result?.helpsWith)) {
      const needed = stillNeeded(words, lang);
      if (needed) return done([extra, needed].filter(Boolean).join("\n\n"), reply);
      if (extra) return done([extra, outside].filter(Boolean).join("\n\n"), reply);
      if (HELLO.test(last) && last.length < 40) return done(WELCOME[lang] + write([{ status: "succeeded", result: desk.about() }], lang, words), reply);
      if (reply.finishReason === "length" && !facts.length) return done(inWords(CUT_OFF, lang), reply);
      return done(asksOutside(last) ? noFacts(lang) : write(facts, lang, words) || inWords(HELP, lang), reply);
    }
    const checked = write(facts, lang, words);
    if (!checked) return done(inWords(CUT_OFF, lang), reply);
    let spoken = "";
    if (words?.language === "other") {
      // The model translates the checked text and nothing else: it is not asked the question again, so it has nothing to answer by itself.
      // A sentence with a figure that the checked text does not hold is left out. Steps copied in English are no translation.
      const translated = (text) => languageOf(text) === "other" && !checked.split("\n").some((line) => line.length > 60 && !line.startsWith("http") && text.includes(line.replace(/^\d+\. /, "")));
      const order = { role: "user", content: `Translate the text between the lines into the language of this message, and write nothing else. Do not answer the message.\nMessage: ${words.last}\n---\n${checked}\n---` };
      for (let tries = 0; tries < 2 && !spoken && !reply.late; tries++) {
        let own; try { own = await chat({ ...call, tools: undefined, messages: [{ role: "system", content: "You are a translator. You add nothing and leave nothing out." }, order] }); } catch (error) { if (call.signal?.aborted) throw error; break; }
        if (own.model === USED_UP) break;
        const text = onlyChecked(clean(own.finishReason === "length" ? wholeSentences(own.content) : own.content).trim(), checked);
        if (text && translated(text)) spoken = text;
      }
      spoken ||= "The translation did not work this time. These are the checked facts in English.";
    }
    if (words?.language === "other" && spoken) return done(`${spoken}\n\n**Checked against the official pages (English). Where the two differ, this part counts.**\n\n${[checked, extra, outside].filter(Boolean).join("\n\n")}`, reply);
    // In English, Korean and Spanish no sentence of the model is shown beside the facts: a claim of the visitor would come back as ours.
    const beside = facts.some((fact) => fact.result?.matches || fact.result?.checklist) && otherNamed(words?.last || "");
    const note = beside && { en: `This holds for Anyang, not for ${beside}.`, ko: `아래 내용은 안양시 규정이고 ${beside}에는 맞지 않을 수 있습니다.`, es: `Esto vale para Anyang, no para ${beside}.` }[lang];
    const more = facts.some((fact) => fact.result?.move || fact.result?.ok === false) ? "" : stillNeeded(words, lang);
    // A desk that was asked and brought nothing back is named, so that half an answer does not look whole.
    const undone = forgotten(last, facts, [], things).map((name) => UNDONE[lang][name]).join("\n\n");
    // Each thing they named is answered or named as left out.
    const found = facts.flatMap((fact) => (fact.result?.matches || []).map((match) => match.id));
    const forgot = found.length && !facts.some((fact) => fact.result?.field === "item") ? desk.leftOut(last, found, lang, facts.map((fact) => fact.result?.asked || "")) : [];
    const left = forgot.length ? LEFT[lang](forgot.join(", ")) : "";
    return done([cannotAct(words?.recent || "", lang), note, checked, extra, left, undone, outside, more].filter(Boolean).join("\n\n"), reply);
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
