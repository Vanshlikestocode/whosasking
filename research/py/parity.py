import torch, pickle, lightgbm as lgb, json
from data import *
M = pickle.load(open(B + "model.pkl", "rb")); gb = lgb.Booster(model_str=M["gbs"]); R, _ = load("test", ("test-001",)); E, w = M["emb"], M["w"]
o = open(B + "parity.jsonl", "w")
for r in R:
    e = E[r["k"]].mean(0); h = np.maximum(0, w[0] @ e + w[1]); t = float(np.clip((w[2] @ h + w[3])[0], -8, 8))
    o.write(json.dumps(dict(x=r["x"], t=r["t"], p=float(gb.predict(np.array([[r["x"][c] for c in M["C"]] + [t]]), raw_score=True)[0]))) + "\n")
