// The router's limits, kept apart from the worker so they can be tested in Node.

export const LIMITS = {
  bodyBytes: 60_000,
  messages: 60,
  tools: 16,
  maxTokens: 1200,
  callsPerTenMinutes: 120,
  shareOfDayPerVisitor: 0.5,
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

/** What a visitor reads when the free use is over: what happened, how to go on, and what works without any agent. */
export function usedUpText(refusal, messages) {
  const last = String(messages.findLast((message) => message?.role === "user")?.content ?? "");
  const korean = (last.match(/[가-힣]/g) || []).length > (last.match(/[a-z]/gi) || []).length;
  const wait = refusal === "busy";
  return (korean ? [
    wait ? "**짧은 시간에 질문이 많았습니다.** 10분 뒤에 다시 물어봐 주세요." : "**오늘의 무료 이용이 끝났습니다.** 한국 시간 오전 9시에 다시 시작합니다.",
    "바로 이어서 하려면 대화창 아래 **Use your own AI key**를 누르고 본인의 AI 키를 넣으세요. 키는 고르신 AI 회사로만 갑니다.",
    "이 페이지의 버튼은 에이전트 없이도 됩니다. **Look it up**은 버리는 방법, **From**과 **To**는 지하철, **Make my checklist**는 이사 신고 기한을 알려 줍니다.",
  ] : [
    wait ? "**That was a lot of questions in a short time.** Please ask again in ten minutes." : "**The free use of the helper for today is used up.** It starts again at 09:00 Korean time.",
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
  }

  roll(now) {
    const day = new Date(now).toISOString().slice(0, 10);
    if (this.book.day !== day) this.book = { day, spent: 0, calls: 0, visitors: {} };
  }

  /** null when the call may run, or why not: "day", "share" or "busy". */
  reserve(visitor, cost, now) {
    this.roll(now);
    const mine = this.book.visitors[visitor] || { spent: 0, recent: [] };
    mine.recent = mine.recent.filter((at) => now - at < 600_000);
    if (this.book.spent + cost > this.limit) {
      return "day";
    }
    if (mine.spent + cost > this.limit * LIMITS.shareOfDayPerVisitor) {
      return "share";
    }
    if (mine.recent.length >= LIMITS.callsPerTenMinutes) {
      return "busy";
    }
    mine.recent.push(now);
    mine.spent += cost;
    this.book.visitors[visitor] = mine;
    this.book.spent += cost;
    this.book.calls += 1;
    return null;
  }

  settle(visitor, reserved, actual, day) {
    if (day !== this.book.day) return;
    this.book.spent += actual - reserved;
    const mine = this.book.visitors[visitor];
    if (mine) mine.spent += actual - reserved;
  }
}
