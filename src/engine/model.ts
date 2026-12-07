import type { Facts } from "./extract.ts";
import { features, reading } from "./features.ts";
import { tokens } from "./tokens.ts";
import { EMB, META } from "./weights.ts";

export const STOP_AT = META.stop;
const DIM = META.dim;
let emb: Int8Array | null = null;
function table() {
  if (emb) return emb;
  const s = atob(EMB), a = new Int8Array(s.length); // a plain loop: Int8Array.from took a quarter of a second
  for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i);
  return (emb = a);
}

/** A small neural net reads the words; boosted trees weigh that against address, brand and structure. */
export function words(text: string): number {
  const k = tokens(text), E = table(), v = new Float64Array(DIM);
  if (!k.length) return 0;
  for (const t of k) for (let i = 0; i < DIM; i++) v[i] += E[t * DIM + i];
  let out = META.b2;
  for (let h = 0; h < META.w1.length; h++) {
    let s = META.b1[h];
    for (let i = 0; i < DIM; i++) s += META.w1[h][i] * (v[i] / k.length) * META.scale;
    if (s > 0) out += s * META.w2[h];
  }
  return Math.max(-8, Math.min(8, out));
}

export function score(f: Facts): number {
  const x = features(f) as Record<string, number>;
  return tree([...META.cols.map((c) => x[c]), words(reading(f))]);
}
// Trees are flat: feature, threshold, left, right; a negative child -i-1 is leaf i.
export function tree(x: number[]): number {
  let sum = 0;
  for (const [feat, thr, left, right, leaf] of META.trees as [number[], number[], number[], number[], number[]][]) {
    let n = 0;
    while (n >= 0) n = x[feat[n]] <= thr[n] ? left[n] : right[n];
    sum += leaf[-n - 1];
  }
  return sum;
}
