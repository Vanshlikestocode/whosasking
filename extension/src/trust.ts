import { showHost } from "../../src/engine/address.ts";
import { siteOf } from "../../src/engine/extract.ts";
import { hashPin, read } from "./store.ts";
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const q = new URLSearchParams(location.search), tab = Number(q.get("tab")), host = q.get("host") ?? "", site = siteOf(host), once = !!q.get("once");
$("host").textContent = showHost(host);
$("how").textContent = once ? "This allows one form, until you close or reload it." : "We won't warn you on this site again. You can undo it in the menu.";
const s = await read();
$("lock").hidden = !s.pin;
const back = async () => { await chrome.tabs.update(tab, { active: true }).catch(() => {}); window.close(); };
$("no").onclick = back;
$("ask").addEventListener("submit", async (e) => {
  e.preventDefault();
  const now = await read(), pin = $<HTMLInputElement>("pin");
  if (now.pin && (await hashPin(pin.value, now.salt)) !== now.pin) {
    await new Promise((r) => setTimeout(r, 1200));
    $("msg").textContent = "That PIN isn't right.";
    return pin.focus();
  }
  if (!once) await chrome.storage.local.set({ trusted: [...new Set([...now.trusted, site])] });
  await chrome.tabs.sendMessage(tab, { type: "allow", site }).catch(() => {});
  await back();
});
