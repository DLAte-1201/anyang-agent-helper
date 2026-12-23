// Our own checks, written from the published Open Agentic Web criteria. They are not the organizer's checker.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { parseHocon } from "../runtime/hocon.js";
import { ActionRegistry } from "../runtime/actions.js";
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
