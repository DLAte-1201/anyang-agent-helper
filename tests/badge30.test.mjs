import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { namelessBadge } from "../site.js";

const after = (textContent, title = "before") => { const badge = { textContent, title }; namelessBadge(badge); return badge; };

test("the badge says a real model answered, without the name of the model", () => {
  assert.deepEqual(after("● real LLM (some-model-20b)"), { textContent: "● real LLM", title: "Verified response from a real model." });
  assert.deepEqual(after("● real LLM (@cf/maker/some-model (v2))").textContent, "● real LLM");
  assert.equal(after("LLM active (requested: some-model)").textContent, "LLM active");
});

test("every warning of the badge stays word for word", () => {
  for (const text of ["⚠ MOCK LLM — no real model", "LLM ERROR — not verified", "LLM ROUTING ERROR — peer used mock", "API key required", "LLM active — provider omitted model", "● real LLM"])
    assert.deepEqual(after(text), { textContent: text, title: "before" });
});

test("the runtime still writes the badge in the form the page rewrites", async () => {
  const ui = await readFile(new URL("../runtime/ui.js", import.meta.url), "utf8");
  assert.ok(ui.includes("`● real LLM (${ev.respModel || ev.model})`"));
  assert.ok(ui.includes("`LLM active (requested: ${requestedModel})`"));
});
