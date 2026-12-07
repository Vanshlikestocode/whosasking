"""The one-time test: pages from later dates, never used for training or for choosing anything. Writes src/results.json.
python final.py            -> dry run on the dev shards (safe to repeat)
python final.py final      -> the real thing, once
The first one (research/final-1.txt) missed a mark, so its pages became dev pages and this one uses shards untouched until then."""
import torch, pickle, json, re, sys, zlib, pathlib, datetime, lightgbm as lgb
from data import *
FINAL = "final" in sys.argv
FRESH = tuple(f"test-{i:03d}" for i in range(9, 15))
HOLD = re.compile("|".join(map(re.escape, ["instagram", "netflix", "paypal", "usps", "coinbase", "ledger", "dhl", "docusign", "roblox", "rakuten", "spotify", "hsbc", "booking", "naver", "trezor", "metamask", "steam", "at&t"])))
M = pickle.load(open(B + "model.pkl", "rb")); gb, ug = lgb.Booster(model_str=M["gbs"]), lgb.Booster(model_str=M["ugb"])
root = pathlib.Path(__file__).parents[2]
stop = json.loads(re.match(r'\{"stop":([-\d.]+)', (root / "src/engine/weights.ts").read_text().split("META = ", 1)[1]).group(1))
E, w = M["emb"], M["w"]
def words(R): return np.clip([float((w[2] @ np.maximum(0, w[0] @ E[r["k"]].mean(0) + w[1]) + w[3])[0]) if r["k"] else 0. for r in R], -8, 8)
def run(R):
    X = dense(R, M["C"]); own = np.array([bool(r["x"]["own"]) for r in R])
    return np.where(own, -99, gb.predict(np.c_[X, words(R)], raw_score=True)), np.where(own, -99, ug.predict(X[:, M["U"]], raw_score=True))
R, tot = load("test", FRESH if FINAL else None, () if FINAL else FRESH)
trs, _ = load("train"); known = {r["site"] for r in trs}; ktitle = {r["title"].strip().lower() for r in trs if r["y"]}
y = np.array([r["y"] for r in R]); p, u = run(R); s = p >= stop
if not FINAL: print("score to stop at for 0.2, 0.3, 0.4% false alarms:", [round(float(np.quantile(p[y == 0], 1 - f)), 3) for f in (.002, .003, .004)])
def ci(k, n):
    z = 1.96; q = k / n; d = 1 + z * z / n; c = q + z * z / 2 / n; h = z * (q * (1 - q) / n + z * z / 4 / n / n) ** .5
    return f"{k}/{n} = {100*q:.2f}% (95% {100*(c-h)/d:.2f}-{100*(c+h)/d:.2f})"
def part(m): return ci(int(s[m].sum()), int(m.sum())) if m.sum() else "none"
hold = np.array([bool(HOLD.search(r["target"]) or HOLD.search(r["title"].lower())) for r in R])
newtitle = np.array([r["title"].strip().lower() not in ktitle for r in R])
fp = (s & (y == 0)).sum(); rate = fp / (y == 0).sum(); ut = np.quantile(u[y == 0], 1 - rate) if fp else u[y == 0].max()
ds = sorted(r["date"][:10] for r in R); print("pages", len(R), "dates", ds[0], ds[-1], "train to", max(r["date"][:10] for r in trs), "stop", stop)
print("real pages wrongly stopped      ", part(y == 0))
print("  on sites not in training      ", part((y == 0) & np.array([r["site"] not in known for r in R])))
print("over every real page            ", ci(int(fp), tot["b"]))
print("fakes caught                    ", part(y == 1))
print("  brands held out of training   ", part((y == 1) & hold))
print("  page title never in training  ", part((y == 1) & newtitle))
print("  one per title (copies folded) ", end=" ")
first = {}; [first.setdefault(r["title"].strip().lower() or r["site"], i) for i, r in enumerate(R) if r["y"]]; m = np.zeros(len(R), bool); m[list(first.values())] = 1; print(part(m))
for a in ("a_pw", "a_card", "a_code", "a_seed", "a_id", "a_login"): print("  asks", a, part((y == 1) & np.array([bool(r["x"][a]) for r in R])), "| real", part((y == 0) & np.array([bool(r["x"][a]) for r in R])))
print("address only, same false alarms ", ci(int((u[y == 1] > ut).sum()), int((y == 1).sum())))
print("all fakes incl. pages that ask for nothing", ci(int((s & (y == 1)).sum()), tot["p"]))
C = [json.loads(l) for l in open(B + "feat/real.jsonl") if l.strip()]
C = [r for r in C if FINAL == bool(zlib.crc32(r["site"].encode()) % 2)]; cp, _ = run(C); cs = cp >= stop
print("own crawl, real sign-in pages   ", ci(int(cs.sum()), len(C)), [r["host"] for r, x in zip(C, cs) if x])
print("\nFALSE ALARMS")
for i in np.where(s & (y == 0))[0]: print(round(p[i], 2), R[i]["host"], "|", R[i]["title"][:70], R[i]["asks"])
rng = np.random.default_rng(29)
print("\nMISSES (30 of", int((~s & (y == 1)).sum()), ")")
for i in rng.permutation(np.where(~s & (y == 1))[0])[:30]: print(round(p[i], 2), R[i]["host"], "|", R[i]["title"][:60], "|", R[i]["target"], R[i]["asks"])
pct = lambda m: round(float(s[m].mean()), 4)
out = dict(stop=round(stop, 3), caught=pct(y == 1), caughtNew=pct((y == 1) & hold), address=round(float((u[y == 1] > ut).mean()), 4), wrong=pct(y == 0), crawlWrong=round(float(cs.mean()), 4),
  n=dict(fakes=int((y == 1).sum()), fakesNew=int(((y == 1) & hold).sum()), real=int((y == 0).sum()), crawl=len(C), allReal=tot["b"], wrong=int(fp)),
  curve=dict(lo=-9, step=0.1, caught=[round(float((p[y == 1] >= -9 + i / 10).mean()), 4) for i in range(151)], wrong=[round(float((p[y == 0] >= -9 + i / 10).mean()), 4) for i in range(151)]),
  dots=dict(fake=np.round(rng.permutation(p[(y == 1) & (p > -90)])[:700], 2).tolist(), real=np.round(rng.permutation(p[(y == 0) & (p > -90)])[:700], 2).tolist()))
if FINAL: old = json.load(open(root / "src/results.json")); out["ms95"] = old["ms95"]; out["n"]["timed"] = old["n"]["timed"]; json.dump(out, open(root / "src/results.json", "w"))
