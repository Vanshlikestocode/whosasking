export const BINS = 1 << 17;
const fnv = (s: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h ^= h >>> 15;
  return (h >>> 0) & (BINS - 1);
};
const CJK = /[぀-ヿ㐀-鿿가-힯฀-๿]/;
/** Words and word pairs (character pairs where a script has no spaces), hashed, each counted once. */
export function tokens(text: string): number[] {
  const t = text.normalize("NFKC").replace(/[​-‏⁠﻿­]/g, "").toLowerCase().replace(/\d+/g, "0");
  const w = t.match(/[\p{L}\p{M}0&+']+|[¦©?!]/gu) ?? [];
  const out = new Set<number>();
  let prev = "";
  for (const x of w) {
    if (CJK.test(x)) {
      for (let i = 0; i + 1 < x.length; i++) out.add(fnv(x.slice(i, i + 2)));
      prev = "";
      continue;
    }
    const s = x.slice(0, 24);
    out.add(fnv(s));
    if (prev) out.add(fnv(prev + " " + s));
    prev = s;
  }
  return [...out];
}
