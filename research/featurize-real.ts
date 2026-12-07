import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { features, reading } from "../src/engine/features.ts";
import { tokens } from "../src/engine/tokens.ts";
const B = homedir() + "/.local/share/fake-site-guard/";
const seen = new Set<string>(), out: string[] = [];
for (const l of readFileSync(B + "real.jsonl", "utf8").split("\n")) {
  if (!l) continue;
  const r = JSON.parse(l);
  if (seen.has(r.f.host + r.f.title)) continue;
  seen.add(r.f.host + r.f.title);
  const x = features(r.f);
  if (!(x.a_pw || x.a_card || x.a_code || x.a_seed || x.a_id || x.a_login)) continue;
  out.push(JSON.stringify({ kind: r.kind, from: r.from, host: r.f.host, site: r.f.site, url: r.f.url, title: r.f.title, asks: r.f.asks, x, k: tokens(reading(r.f)) }));
}
writeFileSync(B + "feat/real.jsonl", out.join("\n"));
console.log(out.length);
