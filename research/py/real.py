import torch, json, pickle, lightgbm as lgb, zlib, sys
from data import *
M = pickle.load(open(B + "model.pkl", "rb")); gb = lgb.Booster(model_str=M["gbs"])
R = [json.loads(l) for l in open(B + "feat/real.jsonl")]
half = [zlib.crc32(r["site"].encode()) % 2 for r in R]
R = [r for r, h in zip(R, half) if h == 0 or "final" in sys.argv]
E, w = M["emb"], M["w"]
def words(R):
    o = []
    for r in R:
        e = E[r["k"]].mean(0) if r["k"] else np.zeros(E.shape[1]); h = np.maximum(0, w[0] @ e + w[1]); o.append((w[2] @ h + w[3])[0])
    return np.clip(np.array(o), -8, 8)
X = np.c_[dense(R, M["C"]), words(R)]; p = gb.predict(X, raw_score=True)
neg = M["oof"][M["y"] == 0]
print(len(R), "real sign-in pages (tuning half)")
for f in (.002, .003, .005): t = np.quantile(neg, 1 - f); print(f, round(t, 2), "wrongly stopped", [(R[i]["host"]) for i in range(len(R)) if p[i] > t and not R[i]["x"]["own"]])
for i in np.argsort(-p)[:15]: print(round(p[i], 2), R[i]["host"], R[i]["title"][:40], R[i]["asks"], {k: v for k, v in R[i]["x"].items() if k in ("k_any", "c_score", "l_samefrac", "u_path", "own")})
