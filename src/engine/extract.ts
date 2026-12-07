// Turns a page into facts. Never reads what anyone typed: no .value, no key events.
import { parse } from "tldts";

export type Ask = "password" | "card" | "code" | "seed" | "id" | "login";
export type Facts = {
  url: string;
  host: string;
  site: string; // registrable domain; hosting suffixes such as github.io count as suffixes
  ip: boolean;
  title: string;
  name: string; // og:site_name / application-name
  text: string;
  heads: string;
  buttons: string;
  labels: string;
  alts: string;
  asks: Ask[];
  inputs: number;
  forms: string[]; // sites each form posts to; "" = same page or script
  links: Record<string, number>;
  res: Record<string, number>;
  linkCount: number;
  deadLinks: number;
  iframes: number;
  scripts: number;
  noindex: boolean;
  canonical: string;
  blocked: boolean; // page blocks right-click or the keyboard
  size: number;
};

export const siteOf = (host: string) => {
  const p = parse(host.replace(/\.$/, ""), { allowPrivateDomains: true });
  return (p.domain ?? p.hostname ?? host ?? "").toLowerCase();
};
const siteFrom = (href: string, base: string) => {
  try {
    const u = new URL(href, base);
    return /^https?:$/.test(u.protocol) ? siteOf(u.hostname) : "";
  } catch {
    return "";
  }
};

const PASSWORD = /pass(?:w(?:or)?d|code|phrase)?\b|passwor[dt]|contrase|\bclave\b|senha|mot de passe|motdepasse|wachtwoord|парол|密码|密碼|パスワード|暗証|비밀번호|parola|şifre|\bsifre|hasło|\bhaslo|heslo|lösenord|adgangskode|kodeord|salasana|jelszó|κωδικ|كلمة (?:ال)?(?:مرور|سر)|סיסמ|पासवर्ड|รหัสผ่าน|mật khẩu|kata sandi/i;
const CARD = /\bcc-?(?:number|num|csc|exp)|card.?(?:number|num\b|no\b)|\bcvv2?\b|\bcvc2?\b|security code on|tarjeta|numéro de carte|kartennummer|カード番号|número do cart|karta numar|kart numara|номер карт|卡号|카드번호|expir(?:y|ation) date/i;
const CODE = /one-time-code|\botp\b|\b2fa\b|\bmfa\b|\btotp\b|verification.?code|security.?code|sms.?code|auth(?:entication|enticator)?.?code|confirmation.?code|código de (?:verif|segur)|code de (?:vérif|sécur)|bestätigungscode|认证码|驗證碼|验证码|認証コード|인증번호|код подтвержд|\bpin\b|pin.?code/i;
const SEED = /seed.?phrase|recovery.?phrase|secret.?(?:recovery|phrase)|mnemonic|private.?key|\b(?:12|24)[ -]?word/i;
const IDDOC = /social security|\bssn\b|passport (?:number|no)|aadhaar|\bcpf\b|national id|tax id|driver'?s? licen[cs]e n/i;
const LOGIN = /log.?in|sign.?in|iniciar sesi|inicia sesi|entrar|connexion|se connecter|anmelden|einloggen|inloggen|accedi|accesso|войти|登录|登入|ログイン|サインイン|로그인|giriş|zaloguj|přihlás|logga in|log ind|kirjaudu|belépés|đăng nhập|masuk|تسجيل الدخول|verify your|confirm your|unlock|user.?name|your account|connect wallet|import wallet/i;

/** Pages can name a form field "getAttribute" or a form "body" and shadow the browser's own methods. This reads past that. */
export const unclobber = <T extends object>(o: T, proto: object): T => new Proxy(o, { get: (t, k) => { const v = Reflect.get(proto, k, t); return typeof v === "function" ? v.bind(t) : v; } });
const plain = <T extends Node>(n: T): T => (typeof HTMLFormElement !== "undefined" && n instanceof HTMLFormElement ? (unclobber(n, HTMLFormElement.prototype) as unknown as T) : n);
/** The extension swaps this for one that also sees closed shadow roots. */
export const shadow = { of: (el: Element): ShadowRoot | null => el.shadowRoot };
const typedIn = (el: Element) => /^(?:|true|plaintext-only)$/.test(el.getAttribute("contenteditable") ?? "no");

const clean = (s: string | null | undefined, n: number) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG", "IFRAME", "OBJECT"]);

function hidden(el: Element) {
  if (el.hasAttribute("hidden")) return true;
  const s = el.getAttribute("style");
  return !!s && /display\s*:\s*none|visibility\s*:\s*hidden/i.test(s);
}

function walk(root: Element, max: number, visible?: (el: Element) => boolean) {
  let out = "";
  let budget = 20000;
  const stack: { n: Node | null }[] = [{ n: root.firstChild }];
  while (stack.length && out.length < max && budget-- > 0) {
    const top = stack[stack.length - 1];
    if (!top.n) {
      stack.pop();
      continue;
    }
    const n = plain(top.n);
    top.n = n.nextSibling;
    if (n.nodeType === 3) {
      const t = (n.nodeValue ?? "").replace(/\s+/g, " ");
      if (t !== " " && t) out += t + " ";
    } else if (n.nodeType === 1) {
      const el = n as Element;
      if (SKIP.has(el.nodeName.toUpperCase()) || hidden(el) || typedIn(el)) continue;
      if (visible && !visible(el)) continue;
      const open = shadow.of(el);
      if (open) stack.push({ n: open.firstChild });
      stack.push({ n: el.firstChild });
    }
  }
  return out.replace(/\s+/g, " ").trim().slice(0, max);
}

function askOf(hay: string, el: Element): Ask[] {
  const type = (el.getAttribute("type") ?? "text").toLowerCase();
  const r: Ask[] = [];
  if (type === "password") r.push(CODE.test(hay) && !PASSWORD.test(hay) ? "code" : "password");
  else if (PASSWORD.test(hay)) r.push("password");
  if (CARD.test(hay)) r.push("card");
  if (CODE.test(hay) && !r.includes("code") && !r.includes("card")) r.push("code");
  if (SEED.test(hay)) r.push("seed");
  if (IDDOC.test(hay)) r.push("id");
  return r;
}

/** Every input in the page, shadow roots included. */
export function fields(doc: Document | ShadowRoot, depth = 0): Element[] {
  const out = [...doc.querySelectorAll("input,textarea,[contenteditable=true],[contenteditable='']")];
  if (depth < 4)
    for (const el of doc.querySelectorAll("*")) {
      const s = shadow.of(plain(el));
      if (s) out.push(...fields(s, depth + 1));
    }
  return out;
}

function labelFor(el: Element, doc: Document): string {
  const id = el.getAttribute("id");
  let t = "";
  if (id && /^[\w-]+$/.test(id)) t = doc.querySelector(`label[for="${id}"]`)?.textContent ?? "";
  const by = el.getAttribute("aria-labelledby");
  if (!t && by && /^[\w -]+$/.test(by))
    t = by.split(" ").map((i) => (i ? (doc.querySelector(`[id="${i}"]`)?.textContent ?? "") : "")).join(" ");
  if (!t && !typedIn(el)) t = el.closest("label")?.textContent ?? "";
  return clean(t, 120);
}

/** Form builders put the question in a heading, not a label. Page text is ignored: Google prints "Never submit passwords" on every form. */
export const FORM_HOST = /^docs\.google\.com$|^forms\.(?:gle|office\.com|microsoft\.com|cloud\.microsoft|monday\.com|zohopublic\.\w+)$|(?:^|\.)(?:jotform|typeform|wufoo|formstack|cognitoforms|123formbuilder|surveymonkey|tally|paperform|formsite|airtable|smartsheet)\.(?:com|so|co)$/;
const FORM_PATH = /^docs\.google\.com\/forms\/|^forms\.|^form\.jotform\.com\/|\.jotform\.com\/\d|\.typeform\.com\/to\/|\.wufoo\.com\/forms\/|\.formstack\.com\/forms\/|cognitoforms\.com\/[^/]+\/[^/]+|123formbuilder\.com\/(?:form-|sf\.php)|surveymonkey\.com\/r\/|^tally\.so\/r\/|^(?!www\.|app\.)[^/]+\.paperform\.co\/|^fs[^/]*\.formsite\.com\/|^airtable\.com\/(?:embed\/)?(?:shr|app\w+\/(?:shr|pag\w+\/form))|^app\.smartsheet\.com\/b\/form\//;
/** A published form, as opposed to the form company's own sign-in page. */
export const isForm = (url: string) => {
  const u = new URL(url), host = u.hostname.replace(/\.$/, "");
  return FORM_HOST.test(host) && FORM_PATH.test(host + u.pathname);
};
export function formAsks(questions: string): Ask[] {
  const r = new Set<Ask>();
  for (const q of questions.split("|")) {
    if (PASSWORD.test(q.replace(/\bpass(?:es)?\b/gi, ""))) r.add("password"); // "hall pass", "did you pass?"
    if (CARD.test(q.replace(/expir(?:y|ation) date/gi, ""))) r.add("card"); // milk has one too
    if (/\botp\b|\b2fa\b|verification code|one.?time.?(?:code|pass)/i.test(q)) r.add("code");
    if (SEED.test(q)) r.add("seed");
    if (IDDOC.test(q)) r.add("id");
  }
  return [...r];
}

const TYPED = new Set(["hidden", "submit", "button", "checkbox", "radio", "image", "reset", "file", "range", "color"]);

export function extract(doc: Document, url: string, visible?: (el: Element) => boolean): Facts {
  const u = new URL(url);
  const site = siteOf(u.hostname);
  const host = u.hostname.replace(/\.$/, "");
  const q = (s: string) => [...doc.querySelectorAll(s)].map(plain);
  const shown = (s: string, n: number) => q(s).filter((e) => (!visible || visible(e)) && !e.closest("[contenteditable]:not([contenteditable=false])")).slice(0, n);
  const meta = (k: string) => doc.querySelector(`meta[property="${k}"],meta[name="${k}"]`)?.getAttribute("content") ?? "";
  const body = doc.body ?? doc.documentElement;

  const asks = new Set<Ask>();
  const labels: string[] = [];
  let inputs = 0;
  let idField = false;
  const kind = (el: Element) => (el.getAttribute("type") ?? "text").toLowerCase();
  const all = fields(doc).filter((el) => !TYPED.has(kind(el)));
  for (const el of new Set([...all.filter((e) => kind(e) === "password"), ...all.slice(0, 80)])) {
    const type = kind(el);
    if (type !== "password" && hidden(el)) continue;
    inputs++;
    const label = labelFor(el, doc);
    const seen = [label, el.getAttribute("placeholder"), el.getAttribute("aria-label")].filter(Boolean).join(" ");
    labels.push(seen);
    const hay = [seen, el.getAttribute("name"), el.getAttribute("id"), el.getAttribute("autocomplete")].filter(Boolean).join(" ");
    for (const a of askOf(hay, el)) asks.add(a);
    if (/search|newsletter|subscribe|\bq\b/i.test(hay) && type !== "password") continue;
    if (/email|e-mail|user|login|phone|tel\b|account|mobile|correo|メール|id\b/i.test(hay) || type === "email" || type === "tel") idField = true;
  }
  const buttons = clean(shown("button,input[type=submit],input[type=button],[role=button],a.btn,a.button", 25).map((b) => b.textContent?.trim() || b.getAttribute("value") && b.getAttribute("type") !== "text" && b.getAttribute("value") || b.getAttribute("aria-label") || "").join(" | "), 400);
  const title = clean(doc.title, 160);
  const heads = clean(shown("h1,h2,h3,legend,[role=heading]", 14).map((h) => h.textContent).join(" | "), 500);
  const text = body ? walk(body, 2400, visible) : "";
  if (idField && inputs <= 6 && LOGIN.test(`${title} ${heads} ${buttons} ${text.slice(0, 600)}`)) asks.add("login");
  if (inputs && isForm(url)) for (const a of formAsks(heads + " | " + labels.join(" | "))) asks.add(a);

  const links: Record<string, number> = Object.create(null); // a link to http://constructor/ is just a link
  let dead = 0;
  const as = q("a[href]").slice(0, 600);
  for (const a of as) {
    const h = a.getAttribute("href") ?? "";
    if (h === "" || h === "#" || /^javascript:/i.test(h)) dead++;
    else {
      const s = siteFrom(h, url);
      if (s) links[s] = (links[s] ?? 0) + 1;
    }
  }
  const res: Record<string, number> = Object.create(null);
  for (const [s, at] of [["img[src]", "src"], ["script[src]", "src"], ["link[href]", "href"], ["iframe[src]", "src"], ["source[src]", "src"]] as const)
    for (const el of q(s).slice(0, 200)) {
      const d = siteFrom(el.getAttribute(at) ?? "", url);
      if (d) res[d] = (res[d] ?? 0) + 1;
    }
  const forms = q("form").slice(0, 10).map((f) => {
    const a = f.getAttribute("action");
    return a ? siteFrom(a, url) : "";
  });
  const file = (s: string) => (s.startsWith("data:") ? "" : (s.split(/[?#]/)[0].split("/").pop() ?? "").replace(/\.\w+$/, "").slice(0, 40));
  const alts = clean(q("img").slice(0, 30).map((i) => `${i.getAttribute("alt") ?? ""} ${file(i.getAttribute("src") ?? "")}`).concat(q("svg title").slice(0, 8).map((t) => t.textContent ?? "")).join(" | "), 500);

  return {
    url: url.slice(0, 600), host, site, ip: !!parse(u.hostname).isIp,
    title, name: clean(meta("og:site_name") || meta("application-name"), 80),
    text, heads, buttons, labels: clean(labels.join(" | "), 400), alts,
    asks: [...asks], inputs, forms, links: top(links, 40), res: top(res, 25),
    linkCount: as.length, deadLinks: dead, iframes: q("iframe").length, scripts: q("script").length,
    noindex: /noindex/i.test(meta("robots")),
    canonical: siteFrom(doc.querySelector("link[rel=canonical]")?.getAttribute("href") ?? meta("og:url"), url),
    blocked: !!body?.hasAttribute?.("oncontextmenu"),
    size: doc.querySelectorAll("*").length,
  };
}

const top = (o: Record<string, number>, n: number) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n));
