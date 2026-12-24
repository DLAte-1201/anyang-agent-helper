// The visitor's own AI key: easy to find, sent only to the provider they chose, and forgotten with the tab unless they ask.
// The runtime stores and sends the key. This file only decides where it is kept and when it may be applied.

const STORE = "nsweb-byok-profiles-v1"; // the runtime's name for saved setups
const COOKIE = "nsweb_byok_profiles_v1"; // the runtime's copy of them in a cookie, on localhost only
const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
const profilesOf = (text) => { const { profiles } = parse(text) || {}; return Array.isArray(profiles) ? profiles : []; };

let raw = null; // the storage functions before keepKeysForThisVisit changed them
let wanted = ""; // the one key this tab was asked to remember, until it is saved
const onDisk = () => raw.getItem.call(localStorage, STORE);
const remembered = (key) => !!key && profilesOf(onDisk()).some((one) => one.key === key);

function writeDisk(profiles, from) {
  if (!profiles.length) return raw.removeItem.call(localStorage, STORE);
  const selectedId = profiles.some((one) => one.id === from.selectedId) ? from.selectedId : profiles[0].id;
  raw.setItem.call(localStorage, STORE, JSON.stringify({ ...from, profiles, selectedId }));
}

/**
 * Call before the runtime starts. Saved setups stay in this tab. A key reaches the disk only when its own box was ticked
 * in this tab, or when it is there already. No cookie is ever written.
 */
export function keepKeysForThisVisit(proto = globalThis.Storage?.prototype, cookies = globalThis.Document?.prototype) {
  if (!proto || proto.keepsKeys) return;
  const { getItem, setItem, removeItem } = proto;
  raw = { getItem, setItem, removeItem };
  wanted = "";
  const mine = (storage, name) => name === STORE && storage === localStorage;
  proto.getItem = function (name) { return mine(this, name) ? getItem.call(sessionStorage, name) ?? getItem.call(this, name) : getItem.call(this, name); };
  proto.setItem = function (name, value) {
    if (!mine(this, name)) return setItem.call(this, name, value);
    const before = profilesOf(getItem.call(sessionStorage, STORE) ?? onDisk()), now = parse(value) || {}, profiles = profilesOf(value);
    setItem.call(sessionStorage, name, value);
    const gone = before.filter((one) => !profiles.some((other) => other.id === one.id)).map((one) => one.key);
    const disk = profilesOf(onDisk()), allowed = (one) => one.key && (one.key === wanted || disk.some((other) => other.key === one.key));
    const changed = profiles.filter(allowed);
    const next = [...changed, ...disk.filter((one) => !gone.includes(one.key) && !changed.some((other) => other.id === one.id || other.key === one.key))];
    if (next.length || disk.length) writeDisk(next, now);
  };
  Object.defineProperty(proto, "keepsKeys", { value: true });
  const cookie = cookies && Object.getOwnPropertyDescriptor(cookies, "cookie");
  if (cookie?.set) Object.defineProperty(cookies, "cookie", { ...cookie,
    get() { return cookie.get.call(this).split("; ").filter((one) => !one.startsWith(`${COOKIE}=`)).join("; "); },
    set(text) { if (!String(text).startsWith(`${COOKIE}=`)) cookie.set.call(this, text); },
  });
  try { removeItem.call(localStorage, "anyang-helper-remember-key"); } catch { /* storage may be refused */ }
}

/** The box beside the key. It speaks for this key in this tab, and for no other. */
export function setRemember(on, key) {
  wanted = on ? key : "";
  const disk = profilesOf(onDisk());
  if (!on) return disk.some((one) => one.key === key) ? writeDisk(disk.filter((one) => one.key !== key), parse(onDisk())) : undefined;
  const own = parse(raw.getItem.call(sessionStorage, STORE)), profile = own && profilesOf(JSON.stringify(own)).find((one) => one.key === key);
  if (profile && !remembered(key)) writeDisk([profile, ...disk], own);
}

/** Takes this tab's key away, here and on the disk. Another key that another tab remembered stays. */
function forget(key) {
  setRemember(false, key);
  for (const name of Object.keys(sessionStorage)) if (name.startsWith("nsweb-byok")) sessionStorage.removeItem(name);
  for (const name of Object.keys(localStorage)) if (name.startsWith("nsweb-byok") && name !== STORE) localStorage.removeItem(name);
  // Without a setup of its own the tab would load a remembered one again.
  if (onDisk()) raw.setItem.call(sessionStorage, STORE, JSON.stringify({ version: 1, selectedId: "", updatedAt: new Date().toISOString(), profiles: [] }));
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

  const typed = () => key.value.trim();
  const box = el("input", { type: "checkbox", id: "remember-key", checked: remembered(typed()) });
  const where = () => { hint.textContent = box.checked && typed() ? "Your key is kept in this browser until you remove it." : "Your key is forgotten when you close this tab."; };
  let boxFor = typed();
  box.addEventListener("change", () => { boxFor = typed(); setRemember(box.checked, boxFor); where(); });
  // The tick was for the key that stood here. A new key, typed or filled in by the runtime, asks again.
  const sync = () => { if (typed() === boxFor) return; boxFor = typed(); box.checked = remembered(boxFor); wanted = ""; where(); };
  key.addEventListener("input", sync);
  settings.addEventListener("click", () => setTimeout(sync), true);
  key.closest("label").after(el("label", { className: "ns-row-inline" }, box, "Remember this key in this browser"));
  if (own) $(".ns-start-actions").append(el("button", { type: "button", className: "ghost", id: "forget-key", textContent: "Remove my key", onclick: () => forget(typed()) }));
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
