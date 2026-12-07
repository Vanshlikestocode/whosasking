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
const warned = (p: Page) => expect.poll(() => p.locator("[popover=manual]").count(), { timeout: 8000 }).toBeGreaterThan(0);
const quiet = async (p: Page) => { await p.waitForTimeout(1800); expect(await p.locator("[popover=manual]").count()).toBe(0); };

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
test("trusting a site is two steps by keyboard, and sticks", async () => {
  const p = await open("pondlet.account-check.test/");
  await warned(p);
  for (let i = 0; i < 3; i++) await p.keyboard.press("Tab");
  expect(await says(p)).toContain("button:I know this site");
  await p.keyboard.press("Enter");
  await p.keyboard.press("Enter");
  await expect.poll(() => p.locator("[popover=manual]").count()).toBe(0);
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
  for (let i = 0; i < 3; i++) await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  await p.keyboard.type("111111");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  await expect.poll(() => says(p)).toContain("That PIN isn't right");
  await warned(p);
  await p.keyboard.press("Shift+Tab");
  await p.keyboard.press("ControlOrMeta+a");
  await p.keyboard.type("482915");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  await expect.poll(() => p.locator("[popover=manual]").count(), { timeout: 8000 }).toBe(0);
});
test("a form on a genuine google.com address that asks for a password", async () => {
  const p = await open("docs.google.com/forms/d/e/x/viewform");
  await warned(p);
  expect(await says(p)).toContain("Anyone can make one");
  await quiet(await open("docs.google.com/forms/d/e/ok/viewform"));
});
test("a link with swapped letters isn't opened", async () => {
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
