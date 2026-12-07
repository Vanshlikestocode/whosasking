// facts jsonl.gz -> features jsonl, pages that ask only (plus counts of the rest)
import { createReadStream, createWriteStream, readdirSync, existsSync, writeFileSync, renameSync } from "node:fs";
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";
import { homedir } from "node:os";
import { tokens } from "../src/engine/tokens.ts";
import { features, reading } from "../src/engine/features.ts";
const B = homedir() + "/.local/share/fake-site-guard/";
for (const file of readdirSync(B + "data").filter((f) => f.endsWith(".gz"))) {
  const o = B + "feat/" + file.replace(".gz", "");
  if (existsSync(o) && process.argv[2] !== "all") continue;
  const w = createWriteStream(o + ".part");
  const n = { b: 0, p: 0 };
  for await (const l of createInterface({ input: createReadStream(B + "data/" + file).pipe(createGunzip()) })) {
    const r = JSON.parse(l);
    if (r.y) n.p++; else n.b++;
    const x = features(r.f);
    if (!(x.a_pw || x.a_card || x.a_code || x.a_seed || x.a_id || x.a_login)) continue;
    w.write(JSON.stringify({ id: r.id, y: r.y, target: r.target, date: r.date, site: r.f.site, host: r.f.host, asks: r.f.asks, title: r.f.title, x, t: reading(r.f), k: tokens(reading(r.f)) }) + "\n");
  }
  await new Promise((k) => w.end(k));
  writeFileSync(o + ".n", JSON.stringify(n));
  renameSync(o + ".part", o);
  console.log(file, n);
}
