// Runs the model. Nothing leaves the device: this file makes no network request.
import { isForm, siteOf, type Facts } from "../../src/engine/extract.ts";
import { assess } from "../../src/engine/verdict.ts";
import { learnBrand } from "../../src/engine/features.ts";
import { read } from "./store.ts";
import { BRANDS } from "../../src/engine/brands.ts";

declare const TEST: boolean;
if (TEST) learnBrand("Pondlet", "pondlet", "pondlet.test", "https://pondlet.test/");

const locked = chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" }); // web pages' processes never see the PIN or trust list

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  (async () => {
    await locked;
    if (m?.type === "assess") {
      // Judge by the address the browser reports, not the one in the message.
      const url = sender.url && /^https?:/.test(sender.url) ? sender.url : sender.origin && sender.origin !== "null" ? sender.origin + "/" : sender.tab?.url;
      const f = m.facts as Facts;
      const s = await read();
      const host = url ? new URL(url).hostname.replace(/\.$/, "") : f.host;
      if (s.trusted.includes(siteOf(host))) return { verdict: { level: "quiet", why: "official" } };
      return { verdict: assess({ ...f, url: url ?? f.url, host, site: siteOf(host) }, { frame: !!m.frame }) };
    }
    const tab = sender.tab?.id;
    if (m?.type === "trust" && tab !== undefined && sender.url) {
      // Asked in a tab of our own: the page can't cover it, click it, or listen in on the PIN.
      const at = /^https?:/.test(sender.url) ? sender.url : (sender.origin ?? "");
      await chrome.tabs.create({ url: chrome.runtime.getURL("trust.html") + "?" + new URLSearchParams({ tab: String(tab), host: new URL(at).hostname, once: isForm(at) ? "1" : "" }), openerTabId: tab });
      return {};
    }
    if (m?.type === "leave" && tab !== undefined) {
      // From here a page can't bounce people back with history tricks. Only known front doors are opened.
      await chrome.tabs.update(tab, { url: BRANDS.some((x) => x.go === m.url) ? m.url : "chrome://newtab/" });
      return {};
    }
    if (m?.type === "guide") {
      await chrome.tabs.create({ url: chrome.runtime.getURL("guide.html") });
      return {};
    }
  })().then((r) => reply(r ?? {}), () => reply({}));
  return true;
});
