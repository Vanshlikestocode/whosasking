import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const SIZES = { phone: { width: 375, height: 812 }, desk: { width: 1440, height: 900 } };
const axe = async (p: Page) => expect((await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" , ")}`)).toEqual([]);
for (const [name, viewport] of Object.entries(SIZES)) test.describe(name, () => {
  test.use({ viewport, hasTouch: name === "phone" });
  let bad: string[], out: string[];
  test.beforeEach(({ page }) => {
    bad = []; out = [];
    page.on("console", (m) => m.type() === "error" && bad.push(m.text()));
    page.on("pageerror", (e) => bad.push(String(e)));
    page.on("request", (r) => { if (!/^(http:\/\/127\.0\.0\.1:4291|data:|blob:)/.test(r.url())) out.push(r.url()); });
  });
  test.afterEach(() => { expect(bad).toEqual([]); expect(out).toEqual([]); });

  test("the fake is unmasked, the real one isn't", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Password box on" }).waitFor({ timeout: 20000 });
    await page.getByRole("button", { name: "Password box on" }).click();
    const d = page.getByRole("dialog");
    await expect(d.getByRole("heading")).toHaveText("This looks like Pondlet, but it isn't.");
    await expect(d).toContainText("Don't type here.");
    await page.waitForTimeout(1500);
    await axe(page);
    await d.getByLabel("pondlet.example", { exact: true }).check();
    await expect(d.getByRole("heading")).toHaveText("No warning signs found.");
    await d.getByLabel("pondiet.example").check();
    await expect(d).toContainText("one letter away from Pondlet");
    await page.keyboard.press("Escape");
    await expect(d).toBeHidden();
  });
  test("nothing typed at the demo password box is kept, sent or logged", async ({ page, context }) => {
    const logs: string[] = [], sent: string[] = [];
    page.on("console", (m) => logs.push(m.text()));
    page.on("request", (r) => sent.push(r.url() + (r.postData() ?? "")));
    await page.goto("/");
    const box = page.getByRole("button", { name: "Password box on" });
    await box.waitFor({ timeout: 20000 });
    await box.focus(); await page.keyboard.type("hunter2secret");
    await box.click(); await page.keyboard.type("hunter2secret");
    await page.evaluate(() => document.activeElement!.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, clipboardData: Object.assign(new DataTransfer(), {}) })));
    await page.waitForTimeout(1000);
    expect(await page.locator("input[type=password], .story input, .verdict input:not([type=radio])").count()).toBe(0);
    const kept = await page.evaluate(async () => JSON.stringify({ html: document.documentElement.outerHTML, fields: [...document.querySelectorAll("input")].map((i) => i.value), l: { ...localStorage }, s: { ...sessionStorage }, c: document.cookie, u: location.href, h: history.state, db: (await indexedDB.databases()).length }));
    for (const x of [kept, logs.join(), sent.join(), JSON.stringify(await context.cookies())]) expect(x).not.toContain("hunter2secret");
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  });
  test("a long address wraps, and no link goes nowhere", async ({ page }) => {
    await page.goto("/");
    for (const u of ["instagram.com.account-help-centre-verification-team.example/login", "a".repeat(60) + ".example"]) {
      await page.getByLabel("Link to check").fill(u); await page.keyboard.press("Enter"); await page.waitForTimeout(2500);
      const over = await page.evaluate(() => Math.max(...[...document.querySelectorAll(".big *")].filter((e) => !e.closest(".sr-only")).flatMap((e) => [...e.getClientRects()].map((r) => r.right))) - innerWidth);
      expect(over).toBeLessThanOrEqual(0);
    }
    for (const h of await page.$$eval("a[href]", (a) => a.map((x) => x.getAttribute("href")!))) {
      if (h.startsWith("#")) expect(await page.locator(h).count(), h).toBe(1);
      else if (h.startsWith("/")) expect((await page.request.get(h)).status(), h).toBe(200);
    }
    expect(await page.getByRole("button", { name: /install|add to chrome/i }).count()).toBe(0);
    await expect(page.locator("#install")).toContainText("isn’t in the Chrome Web Store yet");
  });
  test("works by keyboard alone", async ({ page }) => {
    await page.goto("/");
    const b = page.getByRole("button", { name: "Try the password box" });
    await b.focus(); await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(b).toBeFocused();
  });
  test("link checker", async ({ page }) => {
    await page.goto("/");
    const i = page.getByLabel("Link to check");
    const ask = async (u: string) => { await i.fill(u); await i.press("Enter"); };
    await ask("https://instagram.com.account-help.example/login");
    await expect(page.locator("#link")).toContainText("Uses the name Instagram");
    await expect(page.locator("#link")).toContainText("We haven’t seen the page.");
    await ask("https://www.instagram.com/");
    await expect(page.locator("#link")).toContainText("No warning signs found in the address.");
    await expect(page.locator("#link")).not.toContainText(/\bsafe\b/i);
    for (const bad of ["javascript:alert(1)", "<img src=x onerror=alert(1)>", "", " ", "http://[", "a".repeat(1990)]) await ask(bad);
    await expect(page.locator("#link")).toContainText(/isn’t a link|warning signs|address/);
    await page.locator("#link").evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
    await page.waitForTimeout(800); // the headline behind fades as it scrolls away
    await axe(page);
  });
  for (const u of ["/guide", "/privacy", "/results"]) test(`${u} reads well`, async ({ page }) => {
    await page.goto(u); await page.waitForTimeout(600);
    await axe(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
  test("nothing sticks out sideways", async ({ page }) => {
    await page.goto("/");
    for (let y = 0; y < 14; y++) { await page.evaluate((k) => scrollTo(0, k * innerHeight), y); await page.waitForTimeout(120); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(400);
    await axe(page);
  });
});
test("the site says what it misses, and that silence proves nothing", async ({ page }) => {
  await page.goto("/");
  const t = (await page.locator("main").textContent())!;
  expect(t).toContain("silence never means a page is real");
  expect(t).toMatch(/It missed \d+/);
  expect(t.replace("that doesn’t mean a page is safe", "")).not.toMatch(/\bsafe\b|fully protected|100%/i);
});
test("reduced motion holds still", async ({ browser }) => {
  const p = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
  await p.goto("http://127.0.0.1:4291/");
  await p.getByRole("button", { name: "Password box on" }).waitFor({ timeout: 20000 });
  await p.waitForTimeout(1500);
  const a = await p.screenshot(); await p.waitForTimeout(900);
  expect((await p.screenshot()).equals(a)).toBe(true);
});
test("no WebGL: the warning still works", async ({ page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...r: unknown[]) { return /webgl/.test(k) ? null : (g as any).call(this, k, ...r); } as any; });
  await page.goto("/");
  await page.getByRole("button", { name: "Try the password box" }).click();
  await expect(page.getByRole("dialog")).toContainText("This looks like Pondlet");
});
