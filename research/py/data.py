import json, glob, os, re
import numpy as np, scipy.sparse as sp
B = os.path.expanduser("~/.local/share/fake-site-guard/")
BINS = 1 << 17
def load(split, only=None, skip=()):
    R, seen, tot = [], set(), {"b": 0, "p": 0}
    for f in sorted(glob.glob(B + f"feat/{split}-*.jsonl")):
        s = os.path.basename(f)[:-6]
        if (only and s not in only) or s in skip: continue
        n = json.load(open(f.replace(".jsonl", ".jsonl.n"))); tot["b"] += n["b"]; tot["p"] += n["p"]
        for l in open(f):
            r = json.loads(l)
            if r["id"] in seen: continue
            seen.add(r["id"]); r["target"] = re.sub("&amp;", "&", (r["target"] or "")).lower(); R.append(r)
    return R, tot
def cols(R): return list(R[0]["x"])
def dense(R, C): return np.array([[r["x"][c] for c in C] for r in R], np.float32)
def sparse(R):
    ind = np.concatenate([np.array(r["k"], np.int32) for r in R]); ptr = np.cumsum([0] + [len(r["k"]) for r in R])
    val = np.concatenate([np.full(len(r["k"]), 1 / max(1, len(r["k"])) ** .5, np.float32) for r in R])
    return sp.csr_matrix((val, ind, ptr), shape=(len(R), BINS))
