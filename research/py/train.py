"""Train on pages up to 2025-09-08, choose on two later shards (dev), report once on the rest (test.py)."""
import torch, torch.nn as nn  # before lightgbm: both bundle OpenMP
import zlib, sys, json, base64, re, pickle, numpy as np, lightgbm as lgb
from sklearn.model_selection import GroupKFold
from data import *
torch.manual_seed(29); np.random.seed(29)
DEV = ("test-001", "test-002")
HOLD = ["instagram", "netflix", "paypal", "usps", "coinbase", "ledger", "dhl", "docusign", "roblox", "rakuten", "spotify", "hsbc", "booking", "naver", "trezor", "metamask", "steam", "at&t"]
tr, _ = load("train"); dv, _ = load("test", DEV)
hr = re.compile("|".join(map(re.escape, HOLD)))
n0 = len(tr); tr = [r for r in tr if not (r["y"] and (hr.search(r["target"]) or hr.search(r["title"].lower())))]
print("train", n0, "->", len(tr), "after holding out brands; dev", len(dv))
# a page labelled fake that sits on the brand's own site, or a site seen with both labels, is label noise
tr = [r for r in tr if not (r["y"] and r["x"]["own"])]
DROP = set((sys.argv[1] if len(sys.argv) > 1 else "").split(","))
C = [c for c in cols(tr) if c not in DROP]
y, yd = np.array([r["y"] for r in tr], np.float32), np.array([r["y"] for r in dv])
X, Xd, S, Sd = dense(tr, C), dense(dv, C), sparse(tr), sparse(dv)
key = lambda r: re.sub(r"\W+", " ", r["title"].lower()).strip() or r["site"]
ids = {}; site_g = []
import collections
parent = {}
def find(a):
    while parent.setdefault(a, a) != a: a = parent[a]
    return a
for r in tr: parent[find("s:" + r["site"])] = find(("t:" + key(r)) if r["y"] else "s:" + r["site"])
g = np.array([zlib.crc32(find("s:" + r["site"]).encode()) for r in tr])
w = np.array([1.0] * len(tr)); cnt = collections.Counter(g)  # a kit copied to 500 addresses shouldn't count 500 times
w = np.array([min(1, 12 / cnt[i]) ** .5 for i in g], np.float32)
mu, sd = X.mean(0), X.std(0) + 1e-6
DIM = 16
class Net(nn.Module):
    def __init__(s, use_dense=False):
        super().__init__(); s.e = nn.EmbeddingBag(BINS, DIM, mode="mean"); nn.init.normal_(s.e.weight, 0, .05)
        s.m = nn.Sequential(nn.Linear(DIM, 32), nn.ReLU(), nn.Dropout(.3), nn.Linear(32, 1))
    def forward(s, i, o): return s.m(s.e(i, o))[:, 0]
def bag(S, idx):
    parts = [S.indices[S.indptr[k]:S.indptr[k + 1]] for k in idx]
    return torch.tensor(np.concatenate(parts), dtype=torch.long), torch.tensor(np.cumsum([0] + [len(p) for p in parts[:-1]]), dtype=torch.long)
def fit_net(S, y, w, ep=7):
    n = Net(); opt = torch.optim.Adam(n.parameters(), 3e-3)
    for e in range(ep):
        n.train(); p = np.random.permutation(len(y))
        for a in range(0, len(p), 128):
            k = p[a:a + 128]; i, o = bag(S, k)
            keep = torch.rand(len(i)) > .25; off = torch.zeros(len(k), dtype=torch.long)
            seg = torch.bucketize(torch.arange(len(i)), o, right=True) - 1; seg = seg[keep]
            off = torch.searchsorted(seg.contiguous(), torch.arange(len(k)))
            l = nn.functional.binary_cross_entropy_with_logits(n(i[keep], off), torch.tensor(y[k]), weight=torch.tensor(w[k]))
            opt.zero_grad(); l.backward(); opt.step()
    n.eval(); seen = np.bincount(S.indices, minlength=BINS)
    with torch.no_grad(): n.e.weight[torch.tensor(seen < 3)] = 0  # rare words: noise, and they cost download size
    return n
@torch.no_grad()
def net_p(n, S): return np.concatenate([n(*bag(S, np.arange(a, min(a + 512, S.shape[0])))).numpy() for a in range(0, S.shape[0], 512)])
def fit_gb(X, y, w, seed=0): return lgb.train(dict(objective="binary", learning_rate=.03, num_leaves=31, min_data_in_leaf=30, feature_fraction=.4, bagging_fraction=.7, bagging_freq=1, lambda_l2=10, verbose=-1, seed=seed, num_threads=1), lgb.Dataset(X, y, weight=w), 900)
oof, oofg = np.zeros(len(y)), np.zeros(len(y))
folds = list(GroupKFold(5).split(X, y, g))
for a, b in folds: oof[b] = net_p(fit_net(S[a], y[a], w[a]), S[b])
net = fit_net(S, y, w); td = net_p(net, Sd)
Z, Zd = np.c_[X, np.clip(oof, -8, 8)], np.c_[Xd, np.clip(td, -8, 8)]
for a, b in folds: oofg[b] = fit_gb(Z[a], y[a], w[a]).predict(Z[b], raw_score=True)
gb = fit_gb(Z, y, w); pd_ = gb.predict(Zd, raw_score=True); od = fit_gb(X, y, w).predict(Xd, raw_score=True)
U = [i for i, c in enumerate(C) if c.startswith("u_")]; ud = fit_gb(X[:, U], y, w).predict(Xd[:, U], raw_score=True)
def at(p, f): t = np.quantile(p[yd == 0], 1 - f); return (p[yd == 1] > t).mean()
for n, p in (("address", ud), ("words only", td), ("structure", od), ("both", pd_)): print(f"{n:12s}", " ".join(f"{f*100:g}%:{at(p,f):.3f}" for f in (.002, .005, .01, .03)), "n-", (yd == 0).sum())
for f in (.001, .002, .003, .005):
    t = np.quantile(oofg[y == 0], 1 - f); print("oof fpr", f, "t", round(t, 3), "dev fpr", round((pd_[yd == 0] > t).mean(), 4), "dev recall", round((pd_[yd == 1] > t).mean(), 3))
pickle.dump(dict(C=C, gb=gb.dump_model(), emb=net.e.weight.detach().numpy(), w=[p.detach().numpy() for p in net.m.parameters()], oof=oofg, y=y, U=U, ugb=fit_gb(X[:, U], y, w).model_to_string(), gbs=gb.model_to_string(), net=net.state_dict()), open(B + "model.pkl", "wb"))
for i in np.argsort(-gb.feature_importance("gain"))[:16]: print((C + ["WORDS"])[i], round(gb.feature_importance("gain")[i]), end="; ")
print("\nFP");
for i in [i for i in np.argsort(-pd_) if yd[i] == 0][:14]: print(round(pd_[i], 2), dv[i]["host"], "|", dv[i]["title"][:50], dv[i]["asks"])
