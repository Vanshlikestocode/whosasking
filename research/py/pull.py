"""Stream PhreshPhish shards (CC BY 4.0) into page facts. Raw HTML lives in memory only; the shard is deleted afterwards."""
import gzip, json, os, pathlib, subprocess, sys, tempfile
import pyarrow.parquet as pq
from huggingface_hub import hf_hub_download
OUT = pathlib.Path.home() / ".local/share/fake-site-guard/data"
ROOT = pathlib.Path(__file__).resolve().parents[2]
for shard in sys.argv[1:]:
    out = OUT / f"{shard}.jsonl.gz"
    if out.exists(): continue
    with tempfile.TemporaryDirectory(dir=OUT.parent) as d:
        p = hf_hub_download("phreshphish/phreshphish", f"data/{shard}.parquet", repo_type="dataset", local_dir=d)
        tmp = open(d + "/o.jsonl", "wb")
        node = subprocess.Popen(["node", "--max-old-space-size=2500", str(ROOT / "research/extract-stdin.ts")], stdin=subprocess.PIPE, stdout=tmp, cwd=ROOT)
        n = 0
        for b in pq.ParquetFile(p).iter_batches(batch_size=64):
            for r in b.to_pylist():
                h = r["html"] or ""
                if len(h) > 1_500_000 or len(h) < 200: continue
                node.stdin.write((json.dumps({"sha": r["sha256"][:16], "url": r["url"], "label": r["label"], "target": r["target"], "date": str(r["date"]), "lang": r["lang"], "html": h}) + "\n").encode("utf8", "replace")); n += 1
        node.stdin.close(); node.wait(); tmp.close()
        with gzip.open(str(out) + ".part", "wb") as z: z.write(open(tmp.name, "rb").read())
        os.rename(str(out) + ".part", out)
    print(shard, n, out.stat().st_size // 1000, "KB", flush=True)
