// The router's limits, kept apart from the worker so they can be tested in Node.

export const LIMITS = {
  bodyBytes: 60_000,
  messages: 60,
  tools: 16,
  maxTokens: 1200,
  callsPerTenMinutes: 120,
  shareOfDayPerVisitor: 0.5,
  /** The largest call a short question makes, in bytes, with room to spare. When even this does not fit, the free use is over. */
  shortQuestion: 14_000,
};

/** Neurons per million tokens for the one model this router runs (Cloudflare's price list). */
export const PRICE = { input: 18182, output: 27273 };

export function neurons(inputTokens, outputTokens) {
  return (inputTokens * PRICE.input + outputTokens * PRICE.output) / 1e6;
}

/** The most one call can cost. One token per UTF-8 byte is more than any real text needs. */
export function worstCase(bytes) {
  return neurons(bytes, LIMITS.maxTokens);
}

/** Checks a chat request and rebuilds it from known fields only. */
export function cleanRequest(body, model) {
  if (!body || typeof body !== "object" || !Array.isArray(body.messages) || !body.messages.length) {
    return { error: "Send a JSON body with a messages list." };
  }
  if (body.messages.length > LIMITS.messages) return { error: "This chat is too long. Start a new chat." };
  if (body.tools !== undefined && (!Array.isArray(body.tools) || body.tools.length > LIMITS.tools)) {
    return { error: "Too many tools." };
  }
  const request = {
    // The runtime sends null content with a tool call, as OpenAI allows. This model wants text.
    messages: body.messages.map((message) => ({ ...message, content: message?.content ?? "" })),
    stream: true,
    stream_options: { include_usage: true },
    max_tokens: LIMITS.maxTokens,
    temperature: 0,
    reasoning_effort: "medium",
  };
  if (body.tools?.length) {
    request.tools = body.tools;
    // An agent looks something up before it answers. After that it is free to write.
    request.tool_choice = body.messages.at(-1)?.role === "user" ? "required" : "auto";
  }
  return { model, request };
}

/** Finds the token counts in a finished event stream, or null when there are none. */
export function usageFrom(text) {
  let usage = null;
  for (const line of text.split("\n")) {
    if (!line.startsWith("data:") || !line.includes('"usage"')) continue;
    try {
      usage = JSON.parse(line.slice(5)).usage || usage;
    } catch {
      // A line that is not JSON carries no count.
    }
  }
  return usage;
}

/** The model name on the answer below. The page looks for it, to put what is already done in front. */
export const USED_UP = "allowance-used-up";

/** Why a call did not run, in English and Korean. */
const REASONS = {
  day: ["**Today's free use of the helper is used up, for all visitors together.** It starts again at 09:00 Korean time.", "**오늘의 무료 이용이 모두 끝났습니다. 방문자 전체가 함께 쓰는 몫입니다.** 한국 시간 오전 9시에 다시 시작합니다."],
  share: ["**You have used your own share of today's free use.** Other visitors can still ask. Your share starts again at 09:00 Korean time.", "**오늘 한 사람이 쓸 수 있는 무료 이용을 다 썼습니다.** 다른 방문자는 아직 물어볼 수 있습니다. 한국 시간 오전 9시에 다시 시작합니다."],
  large: ["**This question is too large for what is left of today's free use.** A shorter question still works: ask about one thing, or reload the page to start a new chat.", "**남은 무료 이용에 비해 질문이 너무 큽니다.** 짧은 질문은 아직 됩니다. 한 가지만 묻거나 페이지를 새로 고쳐 새 대화를 시작하세요."],
  wait: ["**Other answers are being written right now, and the free use is held for them.** Please ask again in a minute.", "**지금 다른 답변을 쓰는 중이라 무료 이용이 잠시 묶여 있습니다.** 1분 뒤에 다시 물어봐 주세요."],
  busy: ["**That was a lot of questions in a short time.** Please ask again in ten minutes.", "**짧은 시간에 질문이 많았습니다.** 10분 뒤에 다시 물어봐 주세요."],
};

/** What a visitor reads when a call did not run: what happened, how to go on, and what works without any agent. */
export function usedUpText(refusal, messages) {
  const last = String(messages.findLast((message) => message?.role === "user")?.content ?? "");
  const korean = (last.match(/[가-힣]/g) || []).length > (last.match(/[a-z]/gi) || []).length;
  const why = (REASONS[refusal] || REASONS.day)[korean ? 1 : 0];
  return (korean ? [
    why,
    "바로 이어서 하려면 대화창 아래 **Use your own AI key**를 누르고 본인의 AI 키를 넣으세요. 키는 고르신 AI 회사로만 갑니다.",
    "이 페이지의 버튼은 에이전트 없이도 됩니다. **Look it up**은 버리는 방법, **From**과 **To**는 지하철, **Make my checklist**는 이사 신고 기한을 알려 줍니다.",
  ] : [
    why,
    "To go on now, press **Use your own AI key** under this chat. Your key goes only to the AI provider you choose.",
    "The buttons on this page work without any agent. **Look it up** tells you how to throw something away, **From** and **To** plan a subway ride, and **Make my checklist** works out your moving deadlines.",
  ]).join("\n\n");
}

/** That text as an ordinary streamed answer in the OpenAI format. No model runs, so it costs nothing. */
export function usedUpStream(refusal, messages) {
  const chunk = (delta, finish_reason = null) => `data: ${JSON.stringify({ id: "used-up", object: "chat.completion.chunk", created: 0, model: USED_UP, choices: [{ index: 0, delta, finish_reason }] })}\n\n`;
  const parts = usedUpText(refusal, messages).split(/(?<=\n\n)/);
  return [chunk({ role: "assistant", content: "" }), ...parts.map((content) => chunk({ content })), chunk({}, "stop"), "data: [DONE]\n\n"].join("");
}

/** One day's spending. Reserve the worst case before a call and settle the real cost after it. */
export class DayBook {
  constructor(limit, saved) {
    this.limit = limit;
    this.book = saved || { day: "", spent: 0, calls: 0, visitors: {} };
    // What running calls hold beyond their real cost. Kept out of the book: after a restart nothing is running.
    this.held = { all: 0 };
  }

  roll(now) {
    const day = new Date(now).toISOString().slice(0, 10);
    if (this.book.day === day) return;
    this.book = { day, spent: 0, calls: 0, visitors: {} };
    this.held = { all: 0 };
  }

  /** null when `cost` fits under `limit`, or why not: `over` (used up), "wait" (held by running calls) or "large" (a short question would fit). */
  room(limit, spent, held, cost, over) {
    if (spent + cost <= limit) return null;
    if (spent - held + cost <= limit) return "wait";
    return spent + Math.min(cost, worstCase(LIMITS.shortQuestion)) <= limit ? "large" : spent - held + Math.min(cost, worstCase(LIMITS.shortQuestion)) <= limit ? "wait" : over;
  }

  /** null when the call may run, or why not: "day", "share", "large", "wait" or "busy". */
  reserve(visitor, cost, now) {
    this.roll(now);
    const mine = this.book.visitors[visitor] || { spent: 0, recent: [] };
    mine.recent = mine.recent.filter((at) => now - at < 600_000);
    const full = this.room(this.limit, this.book.spent, this.held.all, cost, "day")
      || this.room(this.limit * LIMITS.shareOfDayPerVisitor, mine.spent, this.held[visitor] || 0, cost, "share");
    if (full) return full;
    if (mine.recent.length >= LIMITS.callsPerTenMinutes) {
      return "busy";
    }
    mine.recent.push(now);
    mine.spent += cost;
    this.book.visitors[visitor] = mine;
    this.book.spent += cost;
    this.book.calls += 1;
    this.held.all += cost;
    this.held[visitor] = (this.held[visitor] || 0) + cost;
    return null;
  }

  settle(visitor, reserved, actual, day) {
    if (day !== this.book.day) return;
    for (const who of ["all", visitor]) if (this.held[who]) this.held[who] = Math.max(0, this.held[who] - reserved);
    this.book.spent += actual - reserved;
    const mine = this.book.visitors[visitor];
    if (mine) mine.spent += actual - reserved;
  }
}
