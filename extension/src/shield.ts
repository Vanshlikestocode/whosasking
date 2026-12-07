// The warning. A modal in a closed shadow root: the page behind goes dead, and can't read, restyle or click this.
// If the page manages to cover it, every button here is harmless: saying yes happens in a tab of our own.
import { asked, showHost } from "../../src/engine/address.ts";
import { dom } from "./dom.ts";
import type { Verdict } from "../../src/engine/verdict.ts";
type Stop = Extract<Verdict, { level: "stop" }>;
type Acts = { proceed: () => void; leave: (url?: string) => void; guide: () => void };
export type Shield = { drop: () => void; owns: (e: Event) => boolean; focus: () => void };

const CSS = `
:host{all:initial!important}
*{box-sizing:border-box;margin:0;font-family:ui-rounded,"Avenir Next",Avenir,"Segoe UI",system-ui,sans-serif}
dialog{position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;border:0;padding:0;background:none}dialog::backdrop{background:none}
.bg{position:fixed;inset:0;background:rgba(26,9,64,.9);display:grid;place-items:center;padding:20px;overflow:auto}
.card{width:min(560px,100%);background:#f7ec3d;color:#1d1530;border-radius:28px;padding:34px 34px 26px;animation:in .28s cubic-bezier(.2,.9,.3,1.15)}
@keyframes in{from{transform:translateY(24px) scale(.96);opacity:0}}
@media (prefers-reduced-motion:reduce){.card{animation:none}}
h1{font-size:clamp(28px,6vw,40px);line-height:1.04;letter-spacing:-.025em;font-weight:800;text-wrap:balance}
.sub{font-size:22px;font-weight:700;margin-top:10px}
ul{list-style:none;padding:0;margin:20px 0 22px;border-top:2px solid #1d1530}
li{padding:10px 0;border-bottom:1px solid rgba(29,21,48,.28);font-size:16px;line-height:1.4;overflow-wrap:anywhere}
button{font:inherit;font-size:17px;font-weight:700;cursor:pointer;border-radius:14px;border:0;min-height:52px;padding:12px 18px;width:100%}
.go{background:#4a1fd1;color:#fff}.go:hover{background:#3a14b0}
.row{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
.row button{flex:1;min-width:150px;background:transparent;border:2px solid #1d1530;color:#1d1530;min-height:46px;font-size:15px}
.row button:hover{background:rgba(29,21,48,.08)}
.quiet{background:transparent;color:#1d1530;text-decoration:underline;text-underline-offset:3px;min-height:44px;font-size:14px;font-weight:500;margin-top:8px}
button:focus-visible{outline:3px solid #1d1530;outline-offset:3px}
.by{font-size:13px;margin-top:10px;text-align:center}
[hidden]{display:none!important}
@media(max-width:480px){.card{padding:26px 20px 18px;border-radius:22px}}
`;

const el = <K extends keyof HTMLElementTagNameMap>(t: K, text = "", cls = "") => {
  const e = dom.createElement(t);
  e.textContent = text;
  if (cls) e.className = cls;
  return e;
};

export function shield(v: Stop, acts: Acts, link = false): Shield {
  const host = dom.createElement("div");
  host.setAttribute("data-whosasking", "");
  const want = "all:initial!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;border:0!important;padding:0!important;margin:0!important;background:none!important;display:block!important;visibility:visible!important;opacity:1!important;z-index:2147483647!important;pointer-events:auto!important";
  const root = host.attachShadow({ mode: "closed" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  root.adoptedStyleSheets = [sheet];
  const modal = el("dialog");
  const bg = el("div", "", "bg");
  const card = el("div", "", "card");
  modal.setAttribute("role", "alertdialog");
  modal.setAttribute("aria-labelledby", "t");
  modal.setAttribute("aria-describedby", "d");
  const h = el("h1", link ? (v.brand ? `This link isn't ${v.brand}.` : "This link isn't what it says.") : v.kind === "brand" ? `This looks like ${v.brand}, but it isn't.` : v.kind === "form" ? `Don't put ${asked(v.asks.filter((a) => a !== "login" && a !== "id"))} in a form.` : "We don't trust who's asking.");
  h.id = "t";
  const sub = el("p", link ? "It wasn't opened." : "Don't type here.", "sub");
  sub.id = "d";
  const ul = el("ul");
  for (const r of link ? [{ text: `It goes to ${showHost(v.host)}.` }, ...v.reasons] : v.reasons) ul.append(el("li", r.text));
  const trusted = (b: HTMLElement, fn: () => void) => b.addEventListener("click", (e) => e.isTrusted && fn());
  const first = el("button", v.home ? `Go to the real ${v.brand}` : link ? "Stay here" : "Leave this page", "go");
  trusted(first, () => acts.leave(v.home));
  card.append(h, sub, ul, first);
  const row = el("div", "", "row");
  if (v.home) {
    const b = el("button", link ? "Stay here" : "Leave this page");
    trusted(b, () => acts.leave());
    row.append(b);
  }
  if (!link) {
    const g = el("button", "I already typed something");
    trusted(g, acts.guide);
    row.append(g);
  }
  if (row.childElementCount) card.append(row);
  const more = el("button", link ? "Open it anyway" : "I know this site", "quiet");
  trusted(more, acts.proceed);
  card.append(more, el("p", "Whosasking checked this on your device.", "by"));
  bg.append(card);
  modal.append(bg);
  root.append(modal);

  let live = true;
  const place = (again = false) => {
    if (!live) return;
    const top = dom.documentElement;
    if (host.parentNode !== top) top.append(host);
    if (host.getAttribute("style") !== want) host.setAttribute("style", want);
    if (!again && modal.matches(":modal")) return;
    modal.close();
    modal.showModal();
    first.focus();
  };
  modal.addEventListener("cancel", (e) => e.preventDefault());
  modal.addEventListener("close", () => place());
  place();
  // If the page deletes, hides, moves or covers the warning, put it back on top.
  const seen = new WeakSet<Element>();
  const over = () => [...dom.querySelectorAll(":popover-open,dialog:modal,:fullscreen")].filter((e) => !seen.has(e) && seen.add(e)).length;
  over();
  const back = new MutationObserver(() => place());
  back.observe(document, { childList: true });
  back.observe(dom.documentElement, { childList: true });
  const tick = setInterval(() => {
    place();
    const t = dom.elementFromPoint(innerWidth / 2, innerHeight / 2);
    if (over() || (t && t !== host)) place(true);
  }, 400);
  return {
    drop() {
      live = false;
      clearInterval(tick);
      back.disconnect();
      host.remove();
    },
    focus: () => { if (!root.activeElement) first.focus(); },
    owns: (e) => e.composedPath().includes(host),
  };
}
