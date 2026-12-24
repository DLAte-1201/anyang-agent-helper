// A small OpenAI-style router in front of Workers AI, so visitors can use the assistant without a
// key. It runs one model, stores no messages, and stops for the day before the free allowance ends.
import { DurableObject } from "cloudflare:workers";
import { DayBook, LIMITS, cleanRequest, neurons, usageFrom, usedUpStream, worstCase } from "./rules.js";

const plain = (status, text, headers) =>
  new Response(text, { status, headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } });

function cors(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = env.SITE_ORIGINS.split(",");
  return {
    ok: !origin || allowed.includes(origin),
    headers: {
      "Access-Control-Allow-Origin": origin && allowed.includes(origin) ? origin : allowed[0],
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    },
  };
}

/** A one-way name for a visitor that changes every day, so no address is stored. */
async function visitorName(request) {
  const text = `${new Date().toISOString().slice(0, 10)} ${request.headers.get("CF-Connecting-IP") || "local"}`;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    const { ok, headers } = cors(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: ok ? 204 : 403, headers });
    if (!ok) return plain(403, "This router only serves the Anyang Agent Helper site.", headers);
    const budget = env.BUDGET.get(env.BUDGET.idFromName("day"));

    if (request.method === "GET" && pathname === "/v1/models") {
      return Response.json({ object: "list", data: [{ id: env.MODEL, object: "model", owned_by: "cloudflare" }] }, { headers });
    }
    if (request.method === "GET" && pathname === "/v1/allowance") {
      return Response.json(await budget.today(), { headers });
    }
    if (request.method !== "POST" || pathname !== "/v1/chat/completions") return plain(404, "Not found.", headers);

    const raw = await request.text();
    const bytes = new TextEncoder().encode(raw).length;
    if (bytes > LIMITS.bodyBytes) return plain(413, "This chat is too long. Start a new chat.", headers);
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return plain(400, "Send a JSON body with a messages list.", headers);
    }
    const cleaned = cleanRequest(body, env.MODEL);
    if (cleaned.error) return plain(400, cleaned.error, headers);

    const visitor = await visitorName(request);
    const held = worstCase(bytes);
    const ticket = await budget.reserve(visitor, held);
    if (ticket.refusal) {
      return new Response(usedUpStream(ticket.refusal, cleaned.request.messages), {
        headers: { ...headers, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    let stream;
    try {
      stream = await env.AI.run(cleaned.model, cleaned.request);
    } catch (error) {
      console.error("model call failed", error?.message);
      // Count the text that was sent, in case the model read it before it failed.
      await budget.settle(visitor, held, neurons(bytes / 3, 0), ticket.day);
      return plain(502, "The assistant's model did not answer. Try again in a moment.", headers);
    }
    const [toVisitor, toMeter] = stream.tee();
    ctx.waitUntil(
      new Response(toMeter).text().then((text) => {
        const usage = usageFrom(text);
        // Without a count the whole reservation stays spent. It is no longer held.
        return budget.settle(visitor, held, usage ? neurons(usage.prompt_tokens, usage.completion_tokens) : held, ticket.day);
      }).catch(() => budget.settle(visitor, held, held, ticket.day)),
    );
    return new Response(toVisitor, {
      headers: { ...headers, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store" },
    });
  },
};

export class Budget extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.days = new DayBook(Number(env.DAILY_NEURONS), await ctx.storage.get("book"));
    });
  }

  async reserve(visitor, cost) {
    const refusal = this.days.reserve(visitor, cost, Date.now());
    await this.ctx.storage.put("book", this.days.book);
    return { refusal, day: this.days.book.day };
  }

  async settle(visitor, reserved, actual, day) {
    this.days.settle(visitor, reserved, actual, day);
    await this.ctx.storage.put("book", this.days.book);
  }

  async today() {
    this.days.roll(Date.now());
    const { day, spent, calls } = this.days.book;
    return { day, calls, spent: Math.round(spent), limit: this.days.limit };
  }
}
