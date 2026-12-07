import numpy as np, collections, lightgbm as lgb
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold
from data import *
tr, _ = load("train"); te, tot = load("test")
ytr = np.array([r["y"] for r in tr]); yte = np.array([r["y"] for r in te]); print(len(tr), ytr.mean(), len(te), yte.mean(), tot)
C = cols(tr); g = np.array([r["site"] for r in tr])
def at(y, p, fpr):
    t = np.quantile(p[y == 0], 1 - fpr); return (p[y == 1] > t).mean()
def rep(n, p):
    print(n, " ".join(f"fpr{f*100:g}%:{at(yte,p,f):.3f}" for f in (.002, .005, .01, .05)))
def gb(X, y, Xt): 
    m = lgb.train(dict(objective="binary", learning_rate=.05, num_leaves=31, min_data_in_leaf=30, feature_fraction=.7, bagging_fraction=.8, bagging_freq=1, verbose=-1), lgb.Dataset(X, y), 400); return m, m.predict(Xt)
U = [i for i, c in enumerate(C) if c.startswith("u_")]
X, Xt = dense(tr, C), dense(te, C)
rep("address", gb(X[:, U], ytr, Xt[:, U])[1])
m, p = gb(X, ytr, Xt); rep("dense", p)
S, St = sparse(tr), sparse(te); oof = np.zeros(len(tr))
mk = lambda: LogisticRegression(C=10, max_iter=300)
for a, b in GroupKFold(5).split(S, ytr, g): oof[b] = mk().fit(S[a], ytr[a]).decision_function(S[b])
tt = mk().fit(S, ytr).decision_function(St); rep("text", tt)
m2, p2 = gb(np.c_[X, oof], ytr, np.c_[Xt, tt]); rep("dense+text", p2)
for i in np.argsort(-m2.feature_importance("gain"))[:22]: print((C + ["TEXT"])[i], round(m2.feature_importance("gain")[i]), end="; ")
print("\nFP"); 
for i in [i for i in np.argsort(-p2) if yte[i] == 0][:15]: print(round(p2[i], 3), te[i]["host"], "|", te[i]["title"][:60], te[i]["asks"])
print("MISS")
for i in [i for i in np.argsort(p2) if yte[i] == 1][:60:4]: print(round(p2[i], 3), te[i]["target"], "|", te[i]["title"][:60], te[i]["asks"], te[i]["x"]["own"])
