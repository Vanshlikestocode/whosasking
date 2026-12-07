import { chromium, expect, test, type BrowserContext, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:https";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { PAGES } from "./pages.ts";

const hits: string[] = [];
const keys = mkdtempSync(tmpdir() + "/wa-cert-");
execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout ${keys}/k.pem -out ${keys}/c.pem -days 2 -subj /CN=test 2>/dev/null`);
const server = createServer({ key: readFileSync(keys + "/k.pem"), cert: readFileSync(keys + "/c.pem") }, (q, r) => {
  const k = q.headers.host + (q.url ?? "/").split("?")[0];
  hits.push(k);
  r.writeHead(PAGES[k] ? 200 : 404, { "content-type": "text/html" }).end(PAGES[k] ?? "");
});
let ctx: BrowserContext, profile: string;
test.beforeAll(async () => {
  execSync("node extension/build.ts test");
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
});
test.beforeEach(async () => {
  profile = mkdtempSync(tmpdir() + "/wa-profile-"); // a throwaway profile, never the user's
  const ext = process.cwd() + "/dist/extension-test", at = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  ctx = await chromium.launchPersistentContext(profile, { channel: "chromium", headless: true, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, `--host-resolver-rules=MAP * ${at}`, "--ignore-certificate-errors"] });
  if (!ctx.serviceWorkers().length) await ctx.waitForEvent("serviceworker");
});
test.afterEach(async () => { await ctx.close(); rmSync(profile, { recursive: true, force: true }); });
test.afterAll(() => { server.close(); rmSync(keys, { recursive: true, force: true }); });

const open = async (host: string) => { const p = await ctx.newPage(); await p.goto("https://" + host); return p; };
/** The warning lives in a closed shadow root, so read it the way a screen reader does. */
const says = async (p: Page) => {
  const c = await ctx.newCDPSession(p);
  const t = (await c.send("Accessibility.getFullAXTree")) as { nodes: { role?: { value: string }; name?: { value: string } }[] };
  await c.detach();
  return t.nodes.map((n) => `${n.role?.value}:${n.name?.value ?? ""}`).join("\n");
};
const warned = (p: Page) => expect.poll(() => p.locator("[data-whosasking]").count(), { timeout: 8000 }).toBeGreaterThan(0);
const quiet = async (p: Page) => { await p.waitForTimeout(1800); expect(await p.locator("[data-whosasking]").count()).toBe(0); };

test("names the brand being copied and offers the real site", async () => {
  const p = await open("pondlet.account-check.test/");
  await warned(p);
  const s = await says(p);
  expect(s).toContain("alertdialog:This looks like Pondlet, but it isn't.");
  expect(s).toContain("button:Go to the real Pondlet");
  expect(s).toContain("night-post.test");
  await p.screenshot({ path: "review/ext-warning.png" });
  await p.keyboard.press("Enter");
  await p.waitForURL("https://pondlet.test/");
  await quiet(p);
});
test("nothing typed reaches the page while the warning is up", async () => {
  const p = await open("pondlet.account-check.test/");
  await warned(p);
  await p.evaluate(() => (document.getElementById("p") as HTMLInputElement).focus());
  await p.keyboard.type("hunter2");
  expect(await p.inputValue("#p")).toBe("");
});
test("stays quiet on the real address and on pages that ask for nothing", async () => {
  await quiet(await open("pondlet.test/"));
  await quiet(await open("plain.test/"));
});
test("catches a form that appears later", async () => { await warned(await open("late.pondlet-help.test/")); });
test("a page that deletes the warning still gets no typing", async () => {
  const p = await open("fight.pondlet-help.test/");
  await p.waitForTimeout(2500);
  await p.evaluate(() => (document.getElementById("p") as HTMLInputElement).focus());
  await p.keyboard.type("hunter2");
  expect(await p.inputValue("#p")).toBe("");
});
test("the page can't hear keys or press buttons in the warning", async () => {
  const p = await open("ears.pondlet-help.test/");
  await warned(p);
  await p.evaluate(() => { (window as unknown as { heard: string[]; poke: () => void }).heard.length = 0; (window as unknown as { poke: () => void }).poke(); });
  await p.evaluate(() => { (window as unknown as { heard: string[] }).heard.length = 0; });
  await p.keyboard.press("Tab");
  await p.keyboard.press("a");
  expect(await p.evaluate(() => (window as unknown as { heard: string[] }).heard)).toEqual([]);
  await warned(p);
});
const askTrust = async (p: Page) => {
  for (let i = 0; i < 3; i++) await p.keyboard.press("Tab");
  expect(await says(p)).toContain("button:I know this site");
  const [t] = await Promise.all([ctx.waitForEvent("page"), p.keyboard.press("Enter")]);
  await expect(t.locator("#host")).toHaveText(new URL(p.url()).hostname);
  return t;
};
test("trusting a site is asked in a tab of our own, and sticks", async () => {
  const p = await open("pondlet.account-check.test/");
  await warned(p);
  const t = await askTrust(p);
  await warned(p);
  await t.screenshot({ path: "review/ext-trust.png" });
  await t.click("#yes");
  await expect.poll(() => p.locator("[data-whosasking]").count()).toBe(0);
  await p.locator("#p").pressSequentially("ok");
  expect(await p.inputValue("#p")).toBe("ok");
  await p.reload();
  await quiet(p);
});
test("a family PIN stops someone going past a warning", async () => {
  const id = ctx.serviceWorkers()[0].url().split("/")[2];
  const pop = await ctx.newPage();
  await pop.goto(`chrome-extension://${id}/popup.html`);
  await pop.getByText("Family lock").click();
  await pop.fill("#pin", "482915");
  await pop.click("#lock");
  await expect(pop.locator("#msg")).toContainText("Locked");
  const p = await open("pondlet.account-check.test/");
  await warned(p);
  const t = await askTrust(p);
  await t.click("#yes");
  await expect(t.locator("#msg")).toContainText("isn't right", { timeout: 8000 });
  await t.fill("#pin", "111111");
  await t.click("#yes");
  await t.waitForTimeout(2500);
  await warned(p);
  await t.fill("#pin", "482915");
  await t.click("#yes");
  await expect.poll(() => p.locator("[data-whosasking]").count(), { timeout: 8000 }).toBe(0);
});
test("leaving can't be trapped by history tricks", async () => {
  const p = await open("trap.pondlet-help.test/");
  await warned(p);
  await p.keyboard.press("Enter");
  await p.waitForURL("https://pondlet.test/");
});
test("keyboard focus always comes back to the warning", async () => {
  const p = await open("pondlet.account-check.test/");
  await warned(p);
  await p.mouse.click(5, 5);
  await p.keyboard.press("Tab");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Escape");
  await warned(p);
  await p.keyboard.press("Tab");
  expect(await p.evaluate(() => document.activeElement?.hasAttribute("data-whosasking"))).toBe(true);
});
for (const k of ["hidden80", "clobber", "clobberdoc", "closed", "churn", "write", "search", "inert", "frame", "move", "cover", "modal"]) test(`a page can't switch it off: ${k}`, async () => {
  const p = await open(`${k}.pondlet-help.test/`);
  await expect.poll(async () => (await Promise.all(p.frames().map((f) => f.locator("[data-whosasking]").count().catch(() => 0)))).reduce((a, b) => a + b, 0), { timeout: 12000 }).toBeGreaterThan(0);
  if (k === "inert") { expect(await says(p)).toContain("button:Go to the real Pondlet"); await p.keyboard.press("Enter"); await p.waitForURL("https://pondlet.test/"); }
});
test("a form on a genuine google.com address that asks for a password", async () => {
  const p = await open("docs.google.com/forms/d/e/x/viewform");
  await warned(p);
  expect(await says(p)).toContain("Anyone can make one");
  await quiet(await open("docs.google.com/forms/d/e/ok/viewform"));
});
test("a covered warning can't be clicked into trust", async () => {
  const p = await open("cover.pondlet-help.test/");
  await warned(p);
  const w = p.viewportSize()!;
  for (let y = 40; y < w.height; y += 22) { if (p.url().includes("cover")) await p.mouse.click(w.width / 2, y).catch(() => {}); }
  await p.waitForTimeout(800);
  expect(await ctx.serviceWorkers()[0].evaluate(async () => (await chrome.storage.local.get({ trusted: [] })).trusted)).toEqual([]);
});
test("a page can be left even when the site has its own pop-up open", async () => {
  const p = await open("modal.pondlet-help.test/");
  await warned(p);
  await expect.poll(() => says(p)).toContain("button:I know this site");
  await p.keyboard.press("Enter");
  await p.waitForURL("https://pondlet.test/");
});
test("the menu doesn't reassure: no 'safe', no 'nothing secret'", async () => {
  const id = ctx.serviceWorkers()[0].url().split("/")[2];
  const pop = await ctx.newPage();
  for (const f of ["popup.html", "popup.js", "trust.html", "trust.js", "page.js"]) { const t = await (await pop.goto(`chrome-extension://${id}/${f}`))!.text(); expect(t, f).not.toMatch(/this (?:page|site) is safe|nothing secret|you're safe|is secure/i); }
});
test("opening a stopped link anyway really opens it", async () => {
  const p = await open("links.test/");
  await p.click("#bad");
  await warned(p);
  for (let i = 0; i < 2; i++) await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  await p.waitForURL("https://www.paypa1.test/x");
});
test("what people type and where they go isn't kept", async () => {
  const p = await open("pondlet.test/");
  await p.fill("#p", "hunter2");
  await p.waitForTimeout(1500);
  expect(await ctx.serviceWorkers()[0].evaluate(async () => Object.keys(await chrome.storage.local.get(null)))).toEqual([]);
});
/** Runs code where our content script runs, as a page that had broken into that process could. */
const inside = async (p: Page) => {
  const c = await ctx.newCDPSession(p);
  const id = new Promise<number>((r) => c.on("Runtime.executionContextCreated", (e) => (e as { context: { id: number; name: string; origin: string } }).context.name === "Whosasking" && r((e as { context: { id: number } }).context.id)));
  await c.send("Runtime.enable");
  const contextId = await id;
  return async (expression: string) => (await c.send("Runtime.evaluate", { expression, contextId, awaitPromise: true, returnByValue: true }) as { result: { value: unknown } }).result.value;
};
test("web pages' processes can't reach the PIN or trust list", async () => {
  const run = await inside(await open("plain.test/"));
  await expect.poll(() => run(`Promise.resolve().then(()=>chrome.storage.local.get(null)).then(()=>"read",()=>"refused")`), { timeout: 8000 }).toBe("refused");
});
test("one failed check is tried again", async () => {
  const p = await open("late.pondlet-help.test/");
  const run = await inside(p);
  expect(await run(`globalThis.real=chrome.runtime.sendMessage;globalThis.n=0;chrome.runtime.sendMessage=function(...a){return n++<1?Promise.reject(new Error("asleep")):real.apply(chrome.runtime,a)};1`)).toBe(1);
  await expect.poll(() => run("n"), { timeout: 8000 }).toBe(1);
  await quiet(p);
  await p.focus("#p");
  await warned(p);
});
test("a page with no boxes is never read, however often it changes", async () => {
  const p = await open("busy.test/");
  const run = await inside(p);
  await run(`globalThis.n=0;Object.defineProperty(HTMLElement.prototype,"innerText",{get(){n++}});const q=Document.prototype.createTreeWalker;const w=Element.prototype.checkVisibility;Element.prototype.checkVisibility=function(...a){n++;return w.apply(this,a)};1`);
  await p.waitForTimeout(3000);
  expect(await run("n")).toBe(0);
});
test("a link with swapped letters isn't opened", async () => {
  hits.length = 0;
  const p = await open("links.test/");
  await p.click("#bad");
  await warned(p);
  expect(await says(p)).toContain("This link isn't PayPal.");
  expect(hits).not.toContain("www.paypa1.test/x");
  await p.goto("https://links.test/");
  await p.click("#ok");
  await p.waitForURL("https://plain.test/");
});
test("the extension makes no network requests of its own", async () => {
  const seen: string[] = [];
  ctx.on("request", (r) => { if (r.serviceWorker()) seen.push(r.url()); });
  await warned(await open("pondlet.account-check.test/"));
  expect(seen.filter((u) => !u.startsWith("chrome-extension://"))).toEqual([]);
});
