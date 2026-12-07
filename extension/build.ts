import { build } from "esbuild";
import { mkdirSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { PAGES, STEPS, TYPED } from "../src/guide.ts";
const test = process.argv[2] === "test"; // knows the invented test brand; never shipped
const out = test ? "dist/extension-test" : "dist/extension";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
await build({ entryPoints: { page: "extension/src/page.ts" }, outdir: out, bundle: true, minify: true, format: "iife", target: "chrome120" });
await build({ entryPoints: { worker: "extension/src/worker.ts", popup: "extension/src/popup.ts", trust: "extension/src/trust.ts" }, outdir: out, bundle: true, minify: true, format: "esm", target: "chrome120", define: { TEST: String(test) } });
for (const f of ["manifest.json", "popup.html", "trust.html", "ui.css", "icon16.png", "icon48.png", "icon128.png"]) copyFileSync("extension/" + f, out + "/" + f);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
writeFileSync(out + "/guide.html", `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>What to do now</title><link rel="stylesheet" href="ui.css"><body><main class="doc"><h1>You caught it. Start with step one.</h1>${TYPED.map((t) => `<h2>${t.label}</h2><ol>${STEPS[t.id].map((s) => `<li><strong>${esc(s.do)}</strong> ${esc(s.why)}</li>`).join("")}</ol>`).join("")}<h2>Official recovery pages</h2><ul>${PAGES.map((p) => `<li><a rel="noreferrer" href="${p.url}">${p.who}</a></li>`).join("")}</ul></main></body></html>`);
