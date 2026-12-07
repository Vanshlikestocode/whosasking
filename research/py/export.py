"""model.pkl -> src/engine/weights.ts. Threshold chosen on training folds only."""
import torch, pickle, base64, json, pathlib, sys, collections
from data import *
M = pickle.load(open(B + "model.pkl", "rb"))
E = M["emb"].copy()
scale = float(np.abs(E).max() / 127) if np.abs(E).max() < 1 else float(np.quantile(np.abs(E), .99999) / 127)
Q = np.clip(np.round(E / scale), -127, 127).astype(np.int8)
T = []
for t in M["gb"]["tree_info"]:
    f, th, l, r, lv = [], [], [], [], []
    def rec(n):
        if "leaf_value" in n: lv.append(round(n["leaf_value"], 5)); return -len(lv)
        i = len(f); f.append(n["split_feature"]); th.append(float(f"{n['threshold']:.9g}")); l.append(0); r.append(0)
        l[i] = rec(n["left_child"]); r[i] = rec(n["right_child"]); return i
    if rec(t["tree_structure"]) < 0: f.append(0); th.append(0); l.append(-1); r.append(-1)
    T.append([f, th, l, r, lv])
stop = float(sys.argv[1][2:]) if sys.argv[1].startswith("t=") else float(np.quantile(M["oof"][M["y"] == 0], 1 - float(sys.argv[1])))
R = lambda a, n=5: np.round(a, n).tolist()
meta = dict(stop=round(stop, 4), dim=E.shape[1], scale=scale, cols=M["C"], w1=R(M["w"][0]), b1=R(M["w"][1]), w2=R(M["w"][2][0]), b2=float(M["w"][3][0]), trees=T)
p = pathlib.Path(__file__).parents[2] / "src/engine/weights.ts"
p.write_text("// Made by research/py/export.py\nexport const META = " + json.dumps(meta, separators=(",", ":")) + " as const as unknown as { stop: number; dim: number; scale: number; cols: string[]; w1: number[][]; b1: number[]; w2: number[]; b2: number; trees: unknown };\nexport const EMB = \"" + base64.b64encode(Q.tobytes()).decode() + "\";\n")
print("stop", stop, "bytes", p.stat().st_size, "zero bins", (np.abs(Q).sum(1) == 0).mean())
