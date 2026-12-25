// Our own checks, written from the published Open Agentic Web criteria. They are not the organizer's checker.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { parseHocon } from "../runtime/hocon.js";
import { ActionRegistry } from "../runtime/actions.js";
import { keepKeysForThisVisit, keyProblem, setRemember } from "../own-key.js";
import { said, visitor } from "../visitor.js";
import { ACTIONS, registerActions } from "../site-actions.js";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const manifest = JSON.parse(read("agent-manifest.json"));
const entry = manifest.networks[0];
const raw = read(entry.hocon);
const network = parseHocon(raw);
const byName = new Map(network.tools.map((tool) => [tool.name, tool]));

test("M3 networks have a name, a front man and a file, with unique names", () => {
  assert.ok(manifest.networks.length);
  for (const one of manifest.networks) for (const key of ["name", "front_man", "hocon"]) assert.ok(one[key]?.trim());
  assert.equal(new Set(manifest.networks.map((one) => one.name)).size, manifest.networks.length);
});
test("M4 the router is https, funded by the site, and visitor keys go elsewhere", () => {
  const router = manifest.llm_router;
  assert.match(router.base_url, /^https:\/\//);
  assert.match(router.byok_router, /^https:\/\//);
  assert.equal(router.publisher_funded, true);
  assert.equal(router.mock, false);
  assert.notEqual(router.base_url, router.byok_router);
});
test("M5 the peer policy is declared", () => {
  assert.deepEqual(manifest.allowed_peers, []);
  assert.equal(manifest.peer_policy.mode, "closed");
});
test("N3 N4 the network parses and is data only", () => {
  assert.deepEqual(network, JSON.parse(raw));
  assert.doesNotMatch(raw, /\$\{/);
});
test("N5 N6 N7 agents are unique, include the front man and carry instructions", () => {
  assert.equal(byName.size, network.tools.length);
  assert.ok(byName.get(entry.front_man)?.instructions);
  assert.equal(network.tools.filter((tool) => tool.instructions).length, 3);
});
test("N8 every tool reference is a string that resolves, and every agent is reachable", () => {
  const seen = new Set();
  const walk = (name) => {
    if (seen.has(name)) return;
    assert.ok(byName.has(name), name);
    seen.add(name);
    for (const next of byName.get(name).tools || []) {
      assert.equal(typeof next, "string");
      walk(next);
    }
  };
  walk(entry.front_man);
  assert.equal(seen.size, network.tools.length);
});
test("N10 the site actions, the manifest and the network name the same capabilities", () => {
  const names = ACTIONS.map((action) => action.name);
  assert.deepEqual(manifest.actions.agentTools, names);
  for (const name of names) assert.deepEqual(byName.get(`website_${name}`), { name: `website_${name}`, toolbox: `website_${name}` });
});
test("actions.json lists the same actions, and the manifest and the page link it", () => {
  assert.equal(manifest.actions.catalog, "./actions.json");
  assert.match(read("index.html"), /href="actions\.json"/);
  assert.deepEqual(JSON.parse(read("actions.json")).actions, JSON.parse(JSON.stringify(ACTIONS.map(({ name, description, effect, inputSchema }) => ({ name, description, effect, inputSchema })))));
});
test("a key waits until its provider is known, and never goes to this site's router", () => {
  const siteRouter = manifest.llm_router.base_url;
  assert.match(keyProblem({ key: "abc", router: "", provider: null, siteRouter }), /Choose the provider/);
  assert.match(keyProblem({ key: "abc", router: `${siteRouter}/`, provider: {}, siteRouter }), /never takes a key/);
  assert.equal(keyProblem({ key: "abc", router: "https://llm.example/v1", provider: null, siteRouter }), "");
  assert.equal(keyProblem({ key: "gsk_x", router: "", provider: {}, siteRouter }), "");
});
test("a key is kept for the tab only, until the visitor asks to remember it", () => {
  class Box { #m = new Map(); getItem(k) { return this.#m.get(k) ?? null; } setItem(k, v) { this.#m.set(k, v); } removeItem(k) { this.#m.delete(k); } }
  const names = ["localStorage", "sessionStorage"], before = names.map((name) => Object.getOwnPropertyDescriptor(globalThis, name));
  const raw = Box.prototype.getItem, STORE = "nsweb-byok-profiles-v1";
  for (const name of names) Object.defineProperty(globalThis, name, { value: new Box(), configurable: true });
  try {
    // The runtime writes a 180-day cookie on localhost. The page never lets it.
    let jar = "a=1"; const writes = [];
    const page = Object.defineProperty({}, "cookie", { configurable: true, get: () => `${jar}; nsweb_byok_profiles_v1=old`, set: (text) => { writes.push(text); } });
    keepKeysForThisVisit(Box.prototype, page);
    page.cookie = "nsweb_byok_profiles_v1=secret; Max-Age=15552000"; page.cookie = "b=2";
    assert.deepEqual(writes, ["b=2"]); assert.equal(page.cookie, "a=1");
    const store = (...keys) => JSON.stringify({ version: 1, selectedId: keys[0], updatedAt: "2026-12-25", profiles: keys.map((key) => ({ id: key, key })) });
    const save = (...keys) => localStorage.setItem(STORE, store(...keys)), disk = () => (raw.call(localStorage, STORE) ? JSON.parse(raw.call(localStorage, STORE)).profiles.map((one) => one.key) : []);
    const tab = () => { Object.defineProperty(globalThis, "sessionStorage", { value: new Box(), configurable: true }); setRemember(false, ""); };
    save("A"); assert.deepEqual(disk(), []); assert.equal(localStorage.getItem(STORE), store("A"));
    // Another tab remembers its own key B. The first tab saves again and its key still stays off the disk.
    const first = globalThis.sessionStorage;
    tab(); setRemember(true, "B"); save("B"); assert.deepEqual(disk(), ["B"]);
    Object.defineProperty(globalThis, "sessionStorage", { value: first, configurable: true }); setRemember(false, "");
    save("A"); assert.deepEqual(disk(), ["B"]);
    // The tick for one key does not carry over to the next one.
    tab(); setRemember(true, "C"); save("C", "B"); save("D", "C", "B"); assert.deepEqual(disk().sort(), ["B", "C"]);
    setRemember(false, "C"); assert.deepEqual(disk(), ["B"]);
    // Ticking after the key is in use works too, and a setup deleted in the page goes from the disk.
    tab(); save("E", "B"); assert.deepEqual(disk(), ["B"]); setRemember(true, "E"); assert.deepEqual(disk().sort(), ["B", "E"]);
    save("B"); assert.deepEqual(disk(), ["B"]);
  } finally { names.forEach((name, i) => (before[i] ? Object.defineProperty(globalThis, name, before[i]) : delete globalThis[name])); }
});
test("placeholders in instructions all resolve", () => {
  const known = network.commondefs.replacement_strings;
  for (const tool of network.tools) for (const [, key] of (tool.instructions || "").matchAll(/\{(\w+)\}/g)) assert.ok(known[key], key);
});
test("the runtime's registry accepts every action, and only clearing is irreversible", () => {
  const registry = new ActionRegistry();
  const scope = { base: "https://example.test/", network: "anyang_helper" };
  registerActions({ register: (definition) => registry.register(scope, definition) });
  assert.equal(registry.catalog(scope).length, ACTIONS.length);
  assert.deepEqual(ACTIONS.filter((action) => action.effect === "irreversible").map((action) => action.name), ["clear_checklist"]);
});
test("the front desk is told never to ask for an address", () => {
  assert.match(byName.get("front_man").instructions, /Never ask for an address, an ID number/);
});
test("F1 no published file holds a key", () => {
  const files = readdirSync(new URL("..", import.meta.url)).filter((name) => /\.(js|mjs|json|html|css|md)$/.test(name));
  for (const name of [...files, "router/wrangler.toml", "router/src/worker.js", "router/src/rules.js"]) {
    assert.doesNotMatch(read(name), /sk-[A-Za-z0-9_-]{16}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20}|AIza[\w-]{30}|BEGIN [A-Z ]*PRIVATE KEY/, name);
  }
});
test("the example in the entry text plans at once, and nothing asks back", async () => {
  let text; try { text = readFileSync(new URL("../../DEVPOST-v2.md", import.meta.url), "utf8"); } catch { return; } // the entry text lies beside the work copy only
  const example = /"(I'm [^"]*Make my checklist[^"]*)"/.exec(text)[1];
  visitor.messages = [example];
  const words = said(Date.parse("2026-12-25T00:00:00Z"));
  visitor.messages = null;
  assert.deepEqual([words.dates, words.status, words.home, words.wantsPlan], [["2027-01-08"], "citizen", "owns", true]);
});
test("the page says which languages its lookup knows", () => {
  assert.match(read("index.html"), /This box knows English, Korean and Spanish words\. In another language, ask the helper\./);
});
test("every name a page file imports is there: page.js runs in a browser only, so no other test loads it", async () => {
  for (const name of readdirSync(new URL("..", import.meta.url)).filter((one) => one.endsWith(".js"))) for (const [, list, from] of read(name).matchAll(/import \{ ([^}]+) \} from "\.\/([\w-]+\.js)"/g)) {
    const there = from === "page.js" ? {} : await import(`../${from}`); for (const one of list.split(", ")) assert.ok(one.split(" as ")[0] in there, `${name}: ${one} from ${from}`);
  }
});
