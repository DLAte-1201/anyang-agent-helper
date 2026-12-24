// The visitor's own AI key: easy to find, sent only to the provider they chose, and forgotten with the tab unless they ask.
// The runtime stores and sends the key. This file only decides where it is kept and when it may be applied.

const STORE = "nsweb-byok-profiles-v1"; // the runtime's name for saved setups
const REMEMBER = "anyang-helper-remember-key";

const remembers = () => { try { return localStorage.getItem(REMEMBER) === "yes"; } catch { return false; } };

/** Call before the runtime starts. Saved setups go to this tab's storage, so that a key reaches the disk only on request. */
export function keepKeysForThisVisit(proto = globalThis.Storage?.prototype) {
  if (!proto || proto.keepsKeys) return;
  const { getItem, setItem } = proto;
  const place = (storage, name) => (name === STORE && storage === localStorage && !remembers() ? sessionStorage : storage);
  proto.getItem = function (name) { return getItem.call(place(this, name), name); };
  proto.setItem = function (name, value) { setItem.call(place(this, name), name, value); };
  Object.defineProperty(proto, "keepsKeys", { value: true });
}

function setRemember(on) {
  const saved = localStorage.getItem(STORE);
  if (on) localStorage.setItem(REMEMBER, "yes");
  else {
    localStorage.removeItem(REMEMBER);
    localStorage.removeItem(STORE);
  }
  if (saved) localStorage.setItem(STORE, saved);
}

function forget() {
  for (const storage of [localStorage, sessionStorage]) for (const name of Object.keys(storage)) if (name.startsWith("nsweb-byok")) storage.removeItem(name);
  localStorage.removeItem(REMEMBER);
  document.cookie = "nsweb_byok_profiles_v1=; Path=/; Max-Age=0; SameSite=Lax"; // written by the runtime on localhost only
  location.reload();
}

/** Why a key may not be applied yet, or "". The runtime would send a key it does not recognize to a default provider. */
export function keyProblem({ key, router, provider, siteRouter }) {
  if (!key) return "";
  const host = (url) => { try { return new URL(url).host; } catch { return ""; } };
  if (router && !host(router)) return "The Provider URL is not a web address.";
  if (router && host(router) === host(siteRouter)) return "That is this site's own free address. It never takes a key. Enter your provider's URL.";
  return provider || router ? "" : "I cannot tell which provider this key is for. Choose the provider above or enter its URL, so that the key goes nowhere else.";
}

const el = (tag, props, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };

/** Puts the way to an own key under the message box, and the choice to remember it beside the key. */
export async function showKeyDoor(engine) {
  const { providerForApiKey } = await import("./runtime/ui.js");
  const $ = (selector) => document.querySelector(selector);
  const [settings, key, hint] = [$("#agent-app .ns-settings"), $("#ns-key"), $("#ns-profile-hint")];
  const own = !engine.publisherFundedLLM;

  const open = el("button", { type: "button", id: "own-key", textContent: own ? "Change or remove your AI key" : "Use your own AI key" });
  open.addEventListener("click", () => { settings.open = true; settings.scrollIntoView({ block: "nearest" }); key.focus(); });
  $('[data-ns-slot="chat"]').after(el("p", { className: "own-key" }, open, " ", el("span", {}, own ? $("#ns-in-use").textContent : "Free here, with a daily limit. No key needed.")));

  const where = () => { hint.textContent = remembers() ? "Your key is kept in this browser until you remove it." : "Your key is forgotten when you close this tab."; };
  const box = el("input", { type: "checkbox", id: "remember-key", checked: remembers() });
  box.addEventListener("change", () => { setRemember(box.checked); where(); });
  key.closest("label").after(el("label", { className: "ns-row-inline" }, box, "Remember this key in this browser"));
  if (own) $(".ns-start-actions").append(el("button", { type: "button", className: "ghost", id: "forget-key", textContent: "Remove my key", onclick: forget }));
  if (!key.value.trim()) $(".ns-key-help").hidden = false;
  where();

  $("#ns-apply").addEventListener("click", (event) => {
    const router = $("#ns-router").value.trim();
    const problem = keyProblem({ key: key.value.trim(), router, provider: providerForApiKey(key.value), siteRouter: engine.top.manifest?.llm_router?.base_url });
    if (!problem) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    hint.className = "ns-hint warn";
    hint.textContent = problem;
    $(".ns-settings-advanced").open = true;
    $("#ns-router").focus();
  }, true);
}
