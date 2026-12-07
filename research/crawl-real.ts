// Visits well-known legitimate sites in a throwaway profile, finds their sign-in page, and saves page facts. Types nothing.
import { chromium } from "playwright";
import { buildSync } from "esbuild";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
const B = homedir() + "/.local/share/fake-site-guard/";
const list: [string, string][] = JSON.parse(readFileSync(B + "real-list.json", "utf8"));
const out = B + "real.jsonl", log = B + "real-done.txt";
const done = new Set(existsSync(log) ? readFileSync(log, "utf8").split("\n") : []);
const todo = list.filter((x) => !done.has(x[1])).slice(0, Number(process.argv[2] ?? 60));
const engine = buildSync({ stdin: { contents: `import {extract} from "./src/engine/extract.ts"; import {assess} from "./src/engine/verdict.ts"; globalThis.__x=()=>extract(document,location.href); globalThis.__ms=()=>{const a=performance.now(); assess(extract(document,location.href)); return performance.now()-a}`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "iife" }).outputFiles[0].text;
const LOGIN = /^(log ?in|sign ?in|login|signin|my account|account|customer login|online banking|iniciar sesi[oó]n|entrar|acceder|connexion|se connecter|mon compte|anmelden|einloggen|mein konto|login\/register|log in\/register|accedi|inloggen|logga in|logg inn|ログイン|로그인|登录|登入|войти|giriş( yap)?|zaloguj( się)?|přihlásit( se)?|student portal|portal|webmail|student login|staff login|internet banking|manage booking|members?)$/i;
const br = await chromium.launch();
let turn = 0;
const left = todo.slice();
async function worker() {
  for (let job; (job = left.shift()); ) {
    const [kind, url] = job;
    const ctx = await br.newContext({ userAgent: (br as any)._ua ?? undefined, locale: "en-US", acceptDownloads: false, serviceWorkers: "block" });
    const page = await ctx.newPage();
    page.on("dialog", (d) => d.dismiss().catch(() => {}));
    await Promise.race([
      (async () => {
        try {
          await page.goto(url, { timeout: 15000, waitUntil: "domcontentloaded" });
          await page.waitForTimeout(1500);
          const cands = await page.evaluate((src) => {
            const re = new RegExp(src, "i");
            return [...document.querySelectorAll("a[href]")].map((a) => ({ t: (a.textContent || a.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim(), h: (a as HTMLAnchorElement).href }))
              .filter((x) => /^https?:/.test(x.h) && (re.test(x.t) || /\/(log-?in|sign-?in|account\/login|auth|sso)\b/i.test(x.h)) && !/apps\.apple|play\.google/.test(x.h)).map((x) => x.h);
          }, LOGIN.source);
          const targets = [...new Set(cands)].slice(0, 2);
          for (const t of targets.length ? targets : [url]) {
            try {
              if (t !== url) await page.goto(t, { timeout: 15000, waitUntil: "domcontentloaded" });
              await page.waitForTimeout(3000);
              await page.evaluate(engine);
              const f: any = await page.evaluate(() => (globalThis as any).__x());
              const ms: number[] = [];
              if (f.asks.length) {
                const cdp = await ctx.newCDPSession(page); // first is cold (the model unpacks), as it usually is; every other page pretends to be on a machine four times slower
                const slow = turn++ % 2 ? 4 : 1; ms.push(slow);
                for (let i = 0; i < 2; i++) { await cdp.send("Emulation.setCPUThrottlingRate", { rate: slow }); ms.push(await page.evaluate(() => (globalThis as any).__ms())); }
              }
              appendFileSync(out, JSON.stringify({ kind, from: url, ms, f }) + "\n");
              if (f.asks.length) break;
            } catch {}
          }
        } catch {}
      })(),
      new Promise((r) => setTimeout(r, 50000)),
    ]);
    await ctx.close().catch(() => {});
    appendFileSync(log, url + "\n");
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
await br.close();
