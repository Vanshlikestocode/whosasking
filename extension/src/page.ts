// Runs in every page, isolated from its scripts. Reads what the page shows, never what anyone types:
// no .value, no key codes. Keys are only cancelled, and only while a warning is up.
import { extract, siteOf, FORM_HOST } from "../../src/engine/extract.ts";
import { checkLink, type LinkVerdict } from "../../src/engine/address.ts";
import type { Verdict } from "../../src/engine/verdict.ts";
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
let ms = 0;

const visible = (el: Element) => {
  if (el.childElementCount > 40) return true; // big containers: cost more than they tell
  const c = (el as HTMLElement).checkVisibility;
  return c ? c.call(el, { checkOpacity: true, checkVisibilityCSS: true }) : true;
};

async function check() {
  const url = pageUrl();
  if (!url || allowed || up) return;
  const start = performance.now();
  const facts = extract(document, url, visible);
  if (!facts.asks.length) {
    verdict = { level: "quiet", why: "asks-nothing" };
    return;
  }
  const print = facts.url + facts.title + facts.asks.join() + facts.inputs + facts.text.length;
  if (print === seen || runs > 25) return;
  seen = print;
  runs++;
  try {
    const r = await chrome.runtime.sendMessage({ type: "assess", facts, frame });
    if (!r?.verdict || allowed) return;
    ms = performance.now() - start;
    verdict = r.verdict as Verdict;
    if (verdict.level === "stop" && !up) raise(verdict, r.locked);
  } catch {
    // extension was updated or removed under this page: stay quiet
  }
}

function raise(v: Stop, locked: boolean) {
  (document.activeElement as HTMLElement | null)?.blur?.();
  up = shield(v, locked, {
    async proceed(pin) {
      const r = await chrome.runtime.sendMessage({ type: "trust", site: siteOf(new URL(pageUrl()).hostname), pin, form: FORM_HOST.test(location.hostname) });
      if (!r?.ok) return false;
      allowed = true;
      up?.drop();
      up = null;
      return true;
    },
    leave: () => (history.length > 1 ? history.back() : location.replace("about:blank")),
    guide: () => void chrome.runtime.sendMessage({ type: "guide" }),
  });
}

// While a warning is up the page gets no typing, pasting or submitting, even if it hides the warning.
// Registered at document_start, so it runs before anything the page adds.
for (const t of ["keydown", "keyup", "keypress", "input", "beforeinput", "paste", "drop", "submit"])
  window.addEventListener(t, (e) => {
    const s = up ?? linkUp;
    if (!s) return;
    if (s.owns(e)) {
      // The page must not overhear keys meant for the warning, such as the helper PIN.
      if (t === "keydown") s.tab(e as KeyboardEvent);
      e.stopImmediatePropagation();
      return;
    }
    if (t === "keydown" && ((e as KeyboardEvent).metaKey || (e as KeyboardEvent).ctrlKey)) return; // let people close the tab
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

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
  linkUp = shield({ level: "stop", kind: bad.brand ? "brand" : "unknown", brand: bad.brand, home: bad.home, host: bad.host, reasons: bad.notes, asks: [], p: 1 }, false, {
    proceed: async () => { linkOk = a.href; linkUp?.drop(); linkUp = null; return true; },
    leave: () => { linkUp?.drop(); linkUp = null; },
    guide: () => {},
  }, true);
};
addEventListener("click", onLink, true);
addEventListener("auxclick", onLink, true);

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

let timer = 0;
const soon = (d: number) => {
  clearTimeout(timer);
  timer = window.setTimeout(check, d);
};
document.addEventListener("focusin", () => verdict?.level !== "stop" && soon(0), true);
const begin = () => {
  new MutationObserver((l) => {
    if (l.some((m) => m.addedNodes.length || m.type === "attributes")) soon(600);
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["type"] });
  void check();
};

if (!frame)
  chrome.runtime.onMessage.addListener((m, _s, reply) => {
    if (m?.type === "status") reply({ host: location.hostname, verdict, allowed, ms });
  });
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", begin, { once: true });
else begin();
