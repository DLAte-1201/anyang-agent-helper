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

  reserve(visitor, cost, now) {
    this.roll(now);
    const mine = this.book.visitors[visitor] || { spent: 0, recent: [] };
    mine.recent = mine.recent.filter((at) => now - at < 600_000);
    if (this.book.spent + cost > this.limit) {
      return "The free assistant has used up today's allowance. It starts again at 09:00 Korean time. The tools on the page still work, or add your own key in AI model settings.";
    }
    if (mine.spent + cost > this.limit * LIMITS.shareOfDayPerVisitor) {
      return "You have used your share of today's free assistant. The tools on the page still work, or add your own key in AI model settings.";
    }
    if (mine.recent.length >= LIMITS.callsPerTenMinutes) {
      return "That is a lot of questions at once. Try again in ten minutes.";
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
