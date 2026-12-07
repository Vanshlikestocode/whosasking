// stdin: JSON lines {url,label,target,date,lang,html}. The HTML is parsed as inert data: linkedom loads nothing and runs no script.
import { parseHTML } from "linkedom";
import { createInterface } from "node:readline";
import { extract } from "../src/engine/extract.ts";
const bad: Record<string, number> = {};
for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  if (!line) continue;
  const r = JSON.parse(line);
  try {
    const { document } = parseHTML(r.html);
    const f = extract(document as unknown as Document, r.url);
    if (!process.stdout.write(JSON.stringify({ id: r.sha, y: r.label === "phish" ? 1 : 0, target: r.target, date: r.date, lang: r.lang, f }) + "\n"))
      await new Promise((ok) => process.stdout.once("drain", ok));
  } catch (e) {
    const k = String(e).slice(0, 60);
    bad[k] = (bad[k] ?? 0) + 1;
  }
}
console.error(JSON.stringify(bad));
