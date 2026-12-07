// Runs the model. Nothing leaves the device: this file makes no network request.
import { siteOf, type Facts } from "../../src/engine/extract.ts";
import { assess } from "../../src/engine/verdict.ts";
import { learnBrand } from "../../src/engine/features.ts";
import { hashPin, read } from "./store.ts";

declare const TEST: boolean;
if (TEST) learnBrand("Pondlet", "pondlet", "pondlet.test", "https://pondlet.test/");

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  (async () => {
    if (m?.type === "assess") {
      // Judge by the address the browser reports, not the one in the message.
      const url = sender.url && /^https?:/.test(sender.url) ? sender.url : sender.origin && sender.origin !== "null" ? sender.origin + "/" : sender.tab?.url;
      const f = m.facts as Facts;
      const s = await read();
      const host = url ? new URL(url).hostname : f.host;
      if (s.trusted.includes(siteOf(host))) return { verdict: { level: "quiet", why: "official" } };
      return { verdict: assess({ ...f, url: url ?? f.url, host, site: siteOf(host) }, { frame: !!m.frame }), locked: !!s.pin };
    }
    if (m?.type === "trust") {
      const s = await read();
      if (s.pin && (await hashPin(String(m.pin ?? ""), s.salt)) !== s.pin) {
        await new Promise((r) => setTimeout(r, 1200));
        return { ok: false };
      }
      const site = sender.url && /^https?:/.test(sender.url) ? siteOf(new URL(sender.url).hostname) : "";
      // Trusting one Google form must not trust every Google form.
      if (site && !m.form) await chrome.storage.local.set({ trusted: [...new Set([...s.trusted, site])] });
      return { ok: true };
    }
    if (m?.type === "guide") {
      await chrome.tabs.create({ url: chrome.runtime.getURL("guide.html") });
      return {};
    }
  })().then((r) => reply(r ?? {}), () => reply({}));
  return true;
});
