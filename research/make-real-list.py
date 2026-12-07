"""Legitimate sites for the false-alarm test: 2fa.directory, Hipo university list, Wikidata (CC0). Seeded sample."""
import json, os, random
B = os.path.expanduser("~/.local/share/fake-site-guard/")
random.seed(29)
L = []
d = sorted(json.load(open(B + "2fa.json")))
L += [("service", "https://" + x + "/") for x in random.sample(d, 1300)]
u = json.load(open(B + "uni.json"))
by = {}
for x in u: by.setdefault(x["alpha_two_code"], []).append(x["web_pages"][0])
pool = [p for c in by for p in random.sample(by[c], min(4, len(by[c])))]
L += [("university", p) for p in random.sample(pool, 300)]
w = json.load(open(B + "wikidata.json"))
for k, v in w.items(): L += [(k, x[1]) for x in random.sample(v, min(130, len(v)))]
random.shuffle(L)
json.dump(L, open(B + "real-list.json", "w"))
print(len(L))
