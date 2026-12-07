// The warning. Closed shadow root in the browser's top layer, so the page can't read, restyle or click it.
import { asked, showHost } from "../../src/engine/address.ts";
import type { Verdict } from "../../src/engine/verdict.ts";
type Stop = Extract<Verdict, { level: "stop" }>;
type Acts = { proceed: (pin: string) => Promise<boolean>; leave: () => void; guide: () => void };
export type Shield = { drop: () => void; owns: (e: Event) => boolean; tab: (e: KeyboardEvent) => void };

const CSS = `
:host{all:initial!important}
*{box-sizing:border-box;margin:0;font-family:ui-rounded,"Avenir Next",Avenir,"Segoe UI",system-ui,sans-serif}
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
button:focus-visible,input:focus-visible{outline:3px solid #1d1530;outline-offset:3px}
input{font:inherit;font-size:18px;padding:12px;border:2px solid #1d1530;border-radius:12px;background:#fff;color:#1d1530;width:100%;margin:6px 0 8px}
.more{border-top:2px solid #1d1530;margin-top:12px;padding-top:12px;font-size:15px;line-height:1.45}
.by{font-size:13px;margin-top:10px;text-align:center}
[hidden]{display:none!important}
@media(max-width:480px){.card{padding:26px 20px 18px;border-radius:22px}}
`;

const el = <K extends keyof HTMLElementTagNameMap>(t: K, text = "", cls = "") => {
  const e = document.createElement(t);
  e.textContent = text;
  if (cls) e.className = cls;
  return e;
};

export function shield(v: Stop, locked: boolean, acts: Acts, link = false): Shield {
  const host = document.createElement("div");
  host.setAttribute("popover", "manual");
  host.style.cssText = "all:initial!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;border:0!important;padding:0!important;margin:0!important;background:none!important;display:block!important;visibility:visible!important;opacity:1!important;z-index:2147483647!important;pointer-events:auto!important";
  const root = host.attachShadow({ mode: "closed" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  root.adoptedStyleSheets = [sheet];
  const bg = el("div", "", "bg");
  const card = el("div", "", "card");
  card.setAttribute("role", "alertdialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-labelledby", "t");
  card.setAttribute("aria-describedby", "d");
  const h = el("h1", link ? (v.brand ? `This link isn't ${v.brand}.` : "This link isn't what it says.") : v.kind === "brand" ? `This looks like ${v.brand}, but it isn't.` : v.kind === "form" ? `Don't put ${asked(v.asks.filter((a) => a !== "login" && a !== "id"))} in a form.` : "We don't trust who's asking.");
  h.id = "t";
  const sub = el("p", link ? "It wasn't opened." : "Don't type here.", "sub");
  sub.id = "d";
  const ul = el("ul");
  for (const r of link ? [{ text: `It goes to ${showHost(v.host)}.` }, ...v.reasons] : v.reasons) ul.append(el("li", r.text));
  const trusted = (b: HTMLElement, fn: () => void) => b.addEventListener("click", (e) => e.isTrusted && fn());
  const first = el("button", v.home ? `Go to the real ${v.brand}` : link ? "Stay here" : "Leave this page", "go");
  trusted(first, () => (v.home ? location.assign(v.home) : acts.leave()));
  card.append(h, sub, ul, first);
  const row = el("div", "", "row");
  if (v.home) {
    const b = el("button", link ? "Stay here" : "Leave this page");
    trusted(b, acts.leave);
    row.append(b);
  }
  if (!link) {
    const g = el("button", "I already typed something");
    trusted(g, acts.guide);
    row.append(g);
  }
  if (row.childElementCount) card.append(row);
  const more = el("button", link ? "Open it anyway" : "I know this site", "quiet");
  const box = el("div", "", "more");
  box.hidden = true;
  box.append(el("p", locked ? "A family helper locked this. Ask them for the PIN." : link ? "Only go on if you're sure who sent it." : "Only go on if you typed the address yourself or have used this exact site before. We won't warn you here again."));
  const pin = el("input");
  pin.type = "password";
  pin.inputMode = "numeric";
  pin.autocomplete = "off";
  pin.setAttribute("aria-label", "Helper PIN");
  const err = el("p");
  err.setAttribute("role", "alert");
  const yes = el("button", link ? "Open the link" : "Let me type here", "quiet");
  trusted(yes, async () => {
    if (!(await acts.proceed(pin.value))) err.textContent = "That PIN isn't right.";
  });
  if (locked) box.append(pin);
  box.append(err, yes);
  trusted(more, () => {
    box.hidden = !box.hidden;
    more.setAttribute("aria-expanded", String(!box.hidden));
    if (!box.hidden) (locked ? pin : yes).focus();
  });
  more.setAttribute("aria-expanded", "false");
  card.append(more, box, el("p", "Whosasking checked this on your device.", "by"));
  bg.append(card);
  root.append(bg);

  let live = true;
  const place = () => {
    if (!live) return;
    if (!host.isConnected) document.documentElement.append(host);
    try {
      if (!host.matches(":popover-open")) host.showPopover();
    } catch {}
  };
  place();
  first.focus();
  // If the page deletes, hides or covers the warning, put it back on top.
  const back = new MutationObserver(() => live && !host.isConnected && place());
  back.observe(document.documentElement, { childList: true });
  const tick = setInterval(() => {
    place();
    const t = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    if (t && t !== host && live) {
      try {
        host.hidePopover();
        host.showPopover();
        first.focus();
      } catch {}
    }
  }, 400);
  return {
    drop() {
      live = false;
      clearInterval(tick);
      back.disconnect();
      host.remove();
    },
    tab(e) {
      if (e.key !== "Tab") return;
      const all = [...card.querySelectorAll<HTMLElement>("button,input")].filter((b) => !b.closest("[hidden]"));
      const i = all.indexOf(root.activeElement as HTMLElement);
      e.preventDefault();
      all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    },
    owns: (e) => e.composedPath().includes(host),
  };
}
