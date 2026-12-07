// TypeScript engine vs the Python model on the same pages
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { tree, words } from "../src/engine/model.ts";
import { META } from "../src/engine/weights.ts";
const L = readFileSync(homedir() + "/.local/share/fake-site-guard/parity.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l));
let worst = 0, flips = 0;
for (const r of L) { const p = tree([...META.cols.map((c) => r.x[c]), words(r.t)]); worst = Math.max(worst, Math.abs(p - r.p)); if ((p >= META.stop) !== (r.p >= META.stop)) flips++; }
console.log(L.length, "pages, largest gap", worst.toFixed(3), "verdicts that differ", flips);
