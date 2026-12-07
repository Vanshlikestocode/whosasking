import { FORM_HOST, isForm, siteOf, type Ask } from "./extract.ts";
import { decodePuny, lookalike, officialBrand, OPEN_HOST } from "./features.ts";

export type Reason = { key: string; text: string };
const ASKED: Record<Ask, string> = { password: "your password", card: "your card details", code: "a one-time code", seed: "your wallet's recovery phrase", id: "an ID number", login: "your sign-in details" };
export const asked = (a: Ask[]) => {
  const real = a.filter((x) => x !== "login");
  const l = (real.length ? real : a).map((x) => ASKED[x]);
  return l.length > 1 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : (l[0] ?? "");
};
/** The address as a person should read it: Unicode lookalikes shown both ways. */
export const showHost = (h: string) => (h.includes("xn--") ? `${decodePuny(h)} (${h})` : h);

/** A link nobody has opened yet: the address is all there is. */
export type LinkVerdict = { ok: boolean; host: string; site: string; notes: Reason[]; brand?: string; home?: string };
export function checkLink(raw: string): LinkVerdict | null {
  let u: URL;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw.trim()) && !/^[\w.-]+:\d+(\/|$)/.test(raw.trim()) ? raw.trim() : "https://" + raw.trim());
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol)) return { ok: false, host: u.protocol, site: "", notes: [{ key: "scheme", text: `This isn't a web address. It starts with “${u.protocol}”, which can run code or open an app.` }] };
  const f = { host: u.hostname.replace(/\.$/, ""), site: siteOf(u.hostname) };
  if (!u.hostname.includes(".") && !u.hostname.startsWith("[")) return null;
  const notes: Reason[] = [];
  const own = officialBrand(f);
  const look = own ? null : lookalike(f.host, f.site);
  if (u.username && u.username !== "git") notes.push({ key: "at", text: `Everything before the @ is a decoy. The real address is ${showHost(u.hostname)}.` });
  if (look?.how === "swap") notes.push({ key: "swap", text: `Letters are swapped to pass for ${look.brand.name}.` });
  else if (look?.how === "typo") notes.push({ key: "typo", text: `One letter away from ${look.brand.name}.` });
  else if (look) notes.push({ key: "name", text: `Uses the name ${look.brand.name}, but the address belongs to whoever owns ${f.site}.` });
  if (u.hostname.includes("xn--") && look?.how !== "swap") notes.push({ key: "puny", text: `Uses letters from another alphabet: ${showHost(u.hostname)}.` });
  if (/^[\d.]+$/.test(u.hostname) || u.hostname.startsWith("[")) notes.push({ key: "ip", text: "A bare number instead of a name. Real sign-in pages don't do this." });
  if (u.protocol === "http:" && !notes.length) notes.push({ key: "http", text: "Not encrypted: others on the network can read what you type." });
  if (/^forms\.gle$/.test(f.host) || isForm(u.href)) notes.push({ key: "open", text: `${f.host} is genuine, but anyone can make a form there, and its maker reads every answer. Never type a password or code into one.` });
  else if (OPEN_HOST.test(f.host) || FORM_HOST.test(f.host)) notes.push({ key: "open", text: `${f.host} is genuine, but anyone can publish a page there.` });
  if (SHORT.test(u.hostname)) notes.push({ key: "short", text: "A shortened link. Where it really goes is hidden until it opens." });
  return { ok: !notes.length, host: u.hostname, site: f.site, notes, brand: look?.brand.name, home: look?.brand.go };
}
const SHORT = /^(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|cutt\.ly|rb\.gy|ow\.ly|rebrand\.ly|t\.ly|shorturl\.at|qrco\.de|l\.ead\.me|urlz\.fr|s\.id|tiny\.cc|buff\.ly|v\.gd)$/;
