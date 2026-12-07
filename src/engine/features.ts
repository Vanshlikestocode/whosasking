import { parse } from "tldts";
import { BRANDS, type Brand } from "./brands.ts";
import { FORM_HOST, formAsks, isForm, type Ask, type Facts } from "./extract.ts";

/** Hosts inside a trusted company where strangers publish pages. Their address proves nothing. */
export const OPEN_HOST = /^(?:sites|docs|drive|script|storage)\.google\.com$|\.googleusercontent\.com$|^new\.express\.adobe\.com$|^express\.adobe\.com$|^(?:www\.)?dropbox\.com$|\.canva\.site$|(?:^|\.)notion\.(?:site|so)$|\.sharepoint\.com$|\.my\.site\.com$|^indd\.adobe\.com$|^forms\.|^customervoice\.microsoft\.com$|^sway\.(?:office|cloud\.microsoft)|\.force\.com$|^telegra\.ph$|^t\.me$|\.cloudapp\.azure\.com$|\.salesforce-sites\.com$|^dl\.dropboxusercontent\.com$/;

export type Claim = { brand: Brand; score: number; title: boolean; host: boolean; hot: number; links: number };
export type Look = { brand: Brand; how: "name" | "swap" | "typo" } | null;

const SOCIAL = /(?:log ?in|sign ?(?:in|up)|continue|connect|register|entrar|anmelden|connexion|accedi|войти|ログイン|登录|계속|share|follow|like|find|join|chat|contact|message)\s*(?:us\s*)?(?:with|via|using|on|through|com|mit|avec|con|через|で)?\s*$/i;
const FOOT = /google|facebook|x|linkedin|instagram|youtube|tiktok|pinterest|whatsapp|apple|telegram|twitter|discord|github|reddit|line|paypal|visa|mastercard|american express|threads|meta|microsoft/i;

/** Official for this brand, unless strangers can publish on that host. */
export const isOfficial = (b: Brand, f: Pick<Facts, "site" | "host">) => (b.sites.has(f.site) || b.sites.has(f.host.replace(/^www\./, "")) || (b.sites.has("gov.uk") && f.host.endsWith(".gov.uk"))) && !OPEN_HOST.test(f.host);
const OFFICIAL = new Map<string, Brand>();
for (const b of BRANDS) for (const s of b.sites) if (!OFFICIAL.has(s)) OFFICIAL.set(s, b);
export const officialBrand = (f: Pick<Facts, "site" | "host">) => (OPEN_HOST.test(f.host) ? undefined : (OFFICIAL.get(f.site) ?? OFFICIAL.get(f.host.replace(/^www\./, ""))));

/** For the website's invented demo brand. */
export function learnBrand(name: string, word: string, site: string, go: string) {
  if (OFFICIAL.has(site)) return;
  const b: Brand = { name, plain: [word], words: new RegExp(`\\b${word}\\b`, "i"), sites: new Set([site]), go };
  BRANDS.push(b);
  OFFICIAL.set(site, b);
}

/** Which known brand does the page present itself as? */
export function claims(f: Facts): Claim[] {
  const early = f.text.slice(0, 500);
  const alt = f.alts.slice(0, 200);
  const out: Claim[] = [];
  for (const b of BRANDS) {
    const title = b.words.test(f.title) || b.words.test(f.name);
    const at = early.search(b.words);
    const social = at >= 0 && FOOT.test(b.name) && SOCIAL.test(early.slice(Math.max(0, at - 24), at));
    const head = b.words.test(f.heads);
    const lab = b.words.test(f.labels);
    const a = b.words.test(alt);
    let links = 0, hot = 0;
    for (const s in f.links) if (b.sites.has(s) && s !== f.site) links += f.links[s];
    for (const s in f.res) if (b.sites.has(s) && s !== f.site) hot += f.res[s];
    const foot = FOOT.test(b.name) && !title;
    const score = (title ? 3 : 0) + (head ? 1.5 : 0) + (lab ? 2 : 0) + (at >= 0 && !social ? (at < 120 ? 1.5 : 0.7) : 0) + (a ? (foot ? 0.3 : 1) : 0) + (links ? (foot ? 0.2 : Math.min(1.5, links * 0.4)) : 0) + (hot && !foot ? 1 : 0);
    if (score >= 1) out.push({ brand: b, score, title, host: hostHas(b, f.host), hot, links });
  }
  return out.sort((x, y) => y.score - x.score).slice(0, 4);
}
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const keyOf = (b: Brand) => flat(b.name.replace(/\.com$/, ""));
const hostHas = (b: Brand, host: string) => {
  const k = keyOf(b);
  return k.length >= 4 && flat(host).includes(k) && !b.sites.has(host);
};

const SWAP: Record<string, string> = { "0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "@": "a", "$": "s", а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x", і: "i", ӏ: "l", ѕ: "s", ԁ: "d", ɡ: "g", ḷ: "l", ı: "i", ö: "o", ó: "o", ò: "o", á: "a", à: "a", ä: "a", é: "e", è: "e", í: "i", ì: "i", ń: "n", ñ: "n", ú: "u", ü: "u" };
export const skeleton = (s: string) => [...s].map((c) => SWAP[c] ?? c).join("").replace(/rn/g, "m").replace(/vv/g, "w");
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let prev = [...Array(b.length + 1).keys()], pp: number[] = [];
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], pp[j - 2] + 1);
    }
    pp = prev;
    prev = cur;
  }
  return prev[b.length] === 1;
}
// Real words or companies one letter from a brand name.
const NOT_TYPO = new Set("chase chose phase cease cash base slack black snack stack steam stream team steal zoom room boom wise wide wish vise apple ample apply uber tuber cuber line fine lime visa vista ebay telegraph pinterest amazons booking cooking looking okta octa etsy discord spectrum yahoo twitch switch stitch metal beta meta zeta threads thread venmo gemini kraken phantom ledger ledge orange rogers roger costco mercari allegro expedia tesla canva canvas intuit claude claudel stripe strive stripes spotify shopify".split(" "));

/** Does the address itself imitate a brand? */
export function lookalike(host: string, site: string): Look {
  if (OFFICIAL.has(site)) return null;
  let uni = host;
  try {
    uni = decodePuny(host);
  } catch {}
  const words = uni.toLowerCase().split(/[.\-_]/).filter((w) => w.length > 2);
  for (const b of BRANDS) {
    const k = keyOf(b);
    if (k.length < 4 || !b.go) continue;
    for (const w of words) {
      if (w === k) {
        if (k.length >= 5 && !NOT_TYPO.has(k)) return { brand: b, how: "name" };
        continue;
      }
      if (k.length >= 5 && skeleton(w) === k && w !== k) return { brand: b, how: "swap" };
      if (k.length >= 6 && !NOT_TYPO.has(w) && near(w, k)) return { brand: b, how: "typo" };
    }
    const fl = flat(uni);
    if (k.length >= 7 && fl.includes(k)) return { brand: b, how: "name" };
  }
  return null;
}
/** Punycode to Unicode (RFC 3492). */
export function decodePuny(host: string): string {
  return host.split(".").map((l) => {
    if (!l.startsWith("xn--")) return l;
    const s = l.slice(4), d = s.lastIndexOf("-");
    const out = d > 0 ? [...s.slice(0, d)] : [];
    let n = 128, i = 0, bias = 72, p = d > 0 ? d + 1 : 0;
    while (p < s.length) {
      const old = i;
      let w = 1;
      for (let k = 36; ; k += 36) {
        if (p >= s.length) return l;
        const c = s.charCodeAt(p++), v = c - 48 < 10 ? c - 22 : c - 65 < 26 ? c - 65 : c - 97;
        if (v < 0 || v > 35) return l;
        i += v * w;
        const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
        if (v < t) break;
        w *= 36 - t;
      }
      const len = out.length + 1;
      let dl = old === 0 ? Math.floor((i - old) / 700) : (i - old) >> 1;
      dl += Math.floor(dl / len);
      let k = 0;
      for (; dl > 455; k += 36) dl = Math.floor(dl / 35);
      bias = k + Math.floor((36 * dl) / (dl + 38));
      n += Math.floor(i / len);
      i %= len;
      if (n > 0x10ffff) return l;
      out.splice(i++, 0, String.fromCodePoint(n));
    }
    return out.join("");
  }).join(".");
}

const frac = (a: number, b: number) => (b ? a / b : 0);
const lg = (n: number) => Math.log1p(n);

/** Address-only features: also the whole of the address-only baseline. */
export function urlFeatures(url: string) {
  const u = new URL(url);
  const p = parse(u.hostname, { allowPrivateDomains: true });
  const h = u.hostname, path = u.pathname; // never the query: the research data strips it from real pages only, so it would give the answer away
  const site = (p.domain ?? h).toLowerCase();
  const sld = (p.domainWithoutSuffix ?? "").toLowerCase();
  const sub = p.subdomain ?? "";
  const look = lookalike(h, site);
  return {
    u_https: +(u.protocol === "https:"), u_ip: +!!p.isIp, u_private: +!!p.isPrivate, u_puny: +h.includes("xn--"),
    u_len: h.length, u_sld: sld.length, u_dig: (h.match(/\d/g) ?? []).length, u_hyp: (h.match(/-/g) ?? []).length, u_dots: h.split(".").length,
    u_sub: sub.replace(/^www\.?/, "").length, u_path: lg(path.length), u_depth: u.pathname.split("/").length,
    u_vowel: frac((sld.match(/[aeiou]/g) ?? []).length, sld.length), u_hex: +/[0-9a-f]{8,}/.test(h),
    u_word: +/login|signin|secure|verif|account|support|update|confirm|wallet|bank|service|auth|webmail|help|billing|unlock|recover|claim/.test(h),
    u_pword: +/login|signin|secure|verif|account|webscr|update|confirm|wallet/.test(path.toLowerCase()),
    u_php: +/\.php|\.html?$/.test(u.pathname), u_tld2: (p.publicSuffix ?? "").length, u_cc: +/^[a-z]{2}$|\.[a-z]{2}$/.test(p.publicSuffix ?? ""), u_com: +(p.publicSuffix === "com"), u_org: +/^(org|edu|gov|net)\b|gov|\.ac\.|\.edu/.test(p.publicSuffix ?? ""),
    u_cheap: +/^(?:top|xyz|shop|icu|click|cfd|sbs|buzz|club|online|site|live|vip|cyou|rest|monster|lol|bond|cc|info|tk|ml|ga|cf|gq|website|store|fun|space|pw|pro|life|help|support|quest|lat|world|today)$/.test(p.publicSuffix ?? ""),
    u_look: look ? (look.how === "name" ? 1 : 2) : 0,
  };
}

export function features(f: Facts) {
  const asks = new Set<Ask>(isForm(f.url) ? formAsks(f.heads + " | " + f.labels) : f.asks);
  const cs = claims(f);
  const own = officialBrand(f);
  const foreign = cs.filter((c) => !isOfficial(c.brand, f) && c.brand !== own);
  const c = own ? undefined : foreign[0];
  const key = flat((parse(f.host, { allowPrivateDomains: true }).domainWithoutSuffix ?? ""));
  const has = (s: string) => key.length >= 3 && flat(s).includes(key);
  const nl = Object.values(f.links).reduce((a, b) => a + b, 0), nr = Object.values(f.res).reduce((a, b) => a + b, 0);
  const same = f.links[f.site] ?? 0;
  const cLinks = c?.links ?? 0;
  const all = f.title + f.heads + f.text;
  const words = key.length >= 4 ? f.title.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3 && key.includes(w.toLowerCase())).length : 0;
  const extForm = f.forms.filter((s) => s && s !== f.site).length;
  return {
    ...urlFeatures(f.url),
    a_pw: +asks.has("password"), a_card: +asks.has("card"), a_code: +asks.has("code"), a_seed: +asks.has("seed"), a_id: +asks.has("id"), a_login: +asks.has("login"),
    n_in: f.inputs, n_form: f.forms.length, f_ext: extForm, f_none: f.forms.filter((s) => !s).length,
    own: +!!own, open: +OPEN_HOST.test(f.host), formhost: +FORM_HOST.test(f.host),
    c_score: c?.score ?? 0, c_title: +(c?.title ?? false), c_host: +(c?.host ?? false), c_hot: lg(c?.hot ?? 0), c_links: lg(cLinks), c_second: foreign[1]?.score ?? 0,
    c_linkfrac: frac(cLinks, nl), k_title: +has(f.title), k_name: +has(f.name), k_text: +has(f.text), k_head: +has(f.heads), k_alt: +has(f.alts), k_words: words, k_any: +has(all + f.name + f.alts),
    l_n: lg(f.linkCount), l_same: lg(same), l_samefrac: frac(same, nl), l_dead: frac(f.deadLinks, f.linkCount), l_hosts: lg(Object.keys(f.links).length),
    r_n: lg(nr), r_same: frac(f.res[f.site] ?? 0, nr), r_hosts: lg(Object.keys(f.res).length),
    m_name: +!!f.name, m_noindex: +f.noindex, m_canon: f.canonical ? (f.canonical === f.site ? 1 : -1) : 0, m_block: +f.blocked,
    s_size: lg(f.size), s_text: lg(f.text.length), s_heads: lg(f.heads.length), s_title: lg(f.title.length), s_script: lg(f.scripts), s_iframe: f.iframes, s_alts: lg(f.alts.length),
  };
}
/** The words the text model reads. The address is left out so it can't memorise sites. */
export const reading = (f: Facts) => `${f.title} ¦ ${f.name} ¦ ${f.heads} ¦ ${f.labels} ¦ ${f.buttons} ¦ ${f.text.slice(0, 1200)}`;
