// Runs in every page, isolated from its scripts. Reads what the page shows, never what anyone types:
// no .value, no key codes. Keys are only cancelled, and only while a warning is up.
import { extract, fields, shadow, siteOf } from "../../src/engine/extract.ts";
import { checkLink, type LinkVerdict } from "../../src/engine/address.ts";
import type { Verdict } from "../../src/engine/verdict.ts";
import { dom } from "./dom.ts";
import { shield, type Shield } from "./shield.ts";

type Stop = Extract<Verdict, { level: "stop" }>;
const frame = window !== window.top;
const pageUrl = () => (/^https?:/.test(location.href) ? location.href : /^https?:/.test(self.origin) ? self.origin + "/" : "");
let verdict: Verdict | null = null;
let up: Shield | null = null;
let linkUp: Shield | null = null;
let allowed = false;
let seen = "";
let runs = 0;
let last = 0;
let ms = 0;

shadow.of = (el) => { try { return chrome.dom.openOrClosedShadowRoot(el as HTMLElement) as ShadowRoot | null; } catch { return null; } };
const visible = (el: Element) => el.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) ?? true;
// A frame the size of a payment box, as opposed to one that fills the window.
const small = () => frame && (innerWidth < outerWidth * 0.6 || innerHeight < outerHeight * 0.5);

async function check() {
  const url = pageUrl();
  if (!url || allowed || up || !dom.body) return;
  if (runs > 25 && performance.now() - last < 2000) return soon(2000); // a page that never stops changing is still read, just less often
  const start = (last = performance.now());
  if (!fields(dom).length) {
    verdict = { level: "quiet", why: "asks-nothing" };
    ms = performance.now() - start;
    return;
  }
  runs++;
  const facts = extract(dom, url, visible);
  ms = performance.now() - start;
  if (!facts.asks.length) {
    verdict = { level: "quiet", why: "asks-nothing" };
    return;
  }
  const print = facts.url + facts.title + facts.asks.join() + facts.inputs + facts.text.length;
  if (print === seen) return;
  seen = print;
  try {
    const r = await chrome.runtime.sendMessage({ type: "assess", facts, frame: small() });
    if (!r?.verdict) throw 0;
    if (allowed) return;
    verdict = r.verdict as Verdict;
    if (verdict.level === "stop" && !up) raise(verdict);
  } catch {
    seen = ""; // the worker may have been starting up, or the extension was updated under this page
  }
}

function raise(v: Stop) {
  up = shield(v, {
    proceed: () => void chrome.runtime.sendMessage({ type: "trust" }),
    leave: (url) => void chrome.runtime.sendMessage({ type: "leave", url }),
    guide: () => void chrome.runtime.sendMessage({ type: "guide" }),
  });
}

// While a warning is up the page gets no typing, pasting or submitting, even if it hides the warning.
const block = (e: Event) => {
  const s = up ?? linkUp;
  if (!s) return;
  if (s.owns(e)) return e.stopImmediatePropagation();
  if (e.type === "keydown") {
    if ((e as KeyboardEvent).metaKey || (e as KeyboardEvent).ctrlKey) return; // let people close the tab
    s.focus();
  }
  e.preventDefault();
  e.stopImmediatePropagation();
};

// A link is judged by its address alone, and only a clear imitation of a known name is stopped.
let linkOk = "";
const onLink = (e: MouseEvent) => {
  if (e.defaultPrevented || !e.isTrusted || linkUp) return;
  const a = e.composedPath().find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement && !!n.href);
  if (!a || a.href === linkOk || siteOf(a.hostname) === siteOf(location.hostname)) return;
  const v = checkLink(a.href);
  const bad = v && linkIsTrap(v, a.textContent ?? "");
  if (!bad) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const shut = () => { linkUp?.drop(); linkUp = null; };
  linkUp = shield({ level: "stop", kind: bad.brand ? "brand" : "unknown", brand: bad.brand, home: bad.home, host: bad.host, reasons: bad.notes, asks: [], p: 1 }, {
    proceed: () => { linkOk = a.href; shut(); a.click(); },
    leave: (url) => { shut(); if (url) void chrome.runtime.sendMessage({ type: "leave", url }); },
    guide: () => {},
  }, true);
};

export function linkIsTrap(v: LinkVerdict, text: string): LinkVerdict | null {
  if (v.notes.some((n) => n.key === "swap" || n.key === "at")) return v;
  // "www.paypal.com" written on a link that goes somewhere else
  const shown = text.trim().match(/^(?:https?:\/\/)?((?:[\w-]+\.)+[a-z]{2,})(?:\/\S*)?$/i)?.[1];
  if (shown && v.site && siteOf(shown) !== v.site) {
    const s = checkLink(shown);
    if (s && s.ok && v.notes.some((n) => n.key === "typo" || n.key === "name")) return v;
  }
  return null;
}

let timer = 0, due = Infinity;
function soon(wait: number) {
  const at = performance.now() + wait;
  if (at >= due) return; // never put off a check that is already coming, or constant changes would cancel it for ever
  clearTimeout(timer);
  due = at;
  timer = window.setTimeout(() => { due = Infinity; void check(); }, wait);
}
const focused = () => { if (verdict?.level !== "stop") soon(0); };
// document.open() throws every listener away, so keep putting them back. Adding one twice does nothing.
function listen() {
  for (const t of ["keydown", "keyup", "keypress", "input", "beforeinput", "paste", "drop", "submit"]) window.addEventListener(t, block, true);
  window.addEventListener("click", onLink, true);
  window.addEventListener("auxclick", onLink, true);
  window.addEventListener("focusin", focused, true);
}
listen(); // at document_start, before anything the page adds
new MutationObserver((l) => {
  if (l.some((m) => m.target === document)) listen();
  soon(Math.max(600, ms * 20));
}).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["type"] });
setInterval(listen, 1000);

chrome.runtime.onMessage.addListener((m, _s, reply) => {
  if (m?.type === "status" && !frame) reply({ host: location.hostname, verdict, allowed, ms });
  if (m?.type === "allow" && pageUrl() && m.site === siteOf(new URL(pageUrl()).hostname)) {
    allowed = true;
    up?.drop();
    up = null;
  }
});
window.addEventListener("DOMContentLoaded", () => void check(), { once: true });
if (dom.readyState !== "loading") void check();
