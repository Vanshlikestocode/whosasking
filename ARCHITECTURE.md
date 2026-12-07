# Architecture

One TypeScript engine, used unchanged by the extension, the website and the test bench.

```
page  ->  extract.ts  ->  Facts  ->  features.ts  ->  model.ts  ->  verdict.ts
          what it shows   (inert)    brand, address,   score        stop, or quiet
                                     structure
```
- `src/engine/extract.ts` turns a document into facts. If nothing secret is asked for, it ends there.
- `brands.ts` is the brand book: names, real sites, way home. A missing regional site is a false alarm, so it errs long.
- `model.ts`: a small neural net trained from scratch reads the words; boosted trees weigh that with about 75 address, brand and structure signals. Weights are in `weights.ts`.
- `address.ts` judges a link nobody has opened.

**Extension** (`extension/`). `page.ts` runs in every page, decides whether anything is asked for, and sends facts to `worker.ts`, which runs the model. `shield.ts` draws the warning.

**Website**: static Next.js export, three.js scene, no server.

**Research** (`research/`). `pull.sh` (dataset to facts), `featurize.ts`, `py/train.py`, `py/export.py`, `parity.ts`, `crawl-real.ts`, `py/final.py`. Data stays in `~/.local/share/fake-site-guard`, never in git.

**Decisions**
- *No screenshots in v1.* They'd need the model to see people's private pages as pictures, and the licensed data has no screenshots matched to pages. Cost: image-only fakes.
- *No blocklist.* Keeps it offline and private.
- *One threshold, full stop.* Softer "maybe" notes teach people to ignore warnings.
