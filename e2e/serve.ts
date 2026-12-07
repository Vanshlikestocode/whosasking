// Serves the production build with the same headers it will get when hosted.
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
const { headers } = JSON.parse(readFileSync("vercel.json", "utf8")).headers[0] as { headers: { key: string; value: string }[] };
const TYPE: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".txt": "text/plain", ".ico": "image/x-icon" };
createServer((q, s) => {
  const p = join("out", normalize(new URL(q.url!, "http://x").pathname));
  const f = [p, p + ".html", join(p, "index.html")].find((x) => extname(x) && existsSync(x));
  for (const h of headers) s.setHeader(h.key, h.value);
  if (!f) { s.writeHead(404); return s.end(); }
  s.setHeader("Content-Type", TYPE[extname(f)] ?? "application/octet-stream");
  s.end(readFileSync(f));
}).listen(4291, "127.0.0.1");
