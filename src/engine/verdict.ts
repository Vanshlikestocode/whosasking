import { FORM_HOST, formAsks, type Ask, type Facts } from "./extract.ts";
import { asked, showHost, type Reason } from "./address.ts";
import { claims, features, isOfficial, lookalike, officialBrand, OPEN_HOST } from "./features.ts";
import { score, STOP_AT } from "./model.ts";

export type Verdict =
  | { level: "quiet"; why: "asks-nothing" | "home" | "official" | "below"; p?: number }
  | { level: "stop"; kind: "brand" | "unknown" | "form"; brand?: string; home?: string; host: string; reasons: Reason[]; asks: Ask[]; p: number };

const HOME_NET = /^(?:localhost|.*\.localhost|.*\.local|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\])$/;
const FORM_NAME: [RegExp, string][] = [[/google\.com$|forms\.gle$/, "Google Forms"], [/office|microsoft/, "Microsoft Forms"], [/jotform/, "Jotform"], [/typeform/, "Typeform"]];
export function assess(f: Facts, opts: { frame?: boolean } = {}): Verdict {
  if (HOME_NET.test(f.host)) return { level: "quiet", why: "home" };
  const form = FORM_HOST.test(f.host);
  const asks = form ? formAsks(f.heads + " | " + f.labels) : f.asks;
  if (!asks.length) return { level: "quiet", why: "asks-nothing" };
  if (form && asks.some((a) => a !== "id" && a !== "login")) {
    const name = FORM_NAME.find(([r]) => r.test(f.host))?.[1] ?? "a form builder";
    return {
      level: "stop", kind: "form", host: f.host, asks, p: 1,
      reasons: [
        { key: "asks", text: `It asks for ${asked(asks)}.` },
        { key: "formhost", text: `It was made with ${name}. Anyone can make one, and its maker can read every answer.` },
        { key: "genuine", text: `The ${f.site} address is genuine. That says nothing about who wrote the form.` },
      ],
    };
  }
  if (officialBrand(f)) return { level: "quiet", why: "official" };
  const p = score(f);
  if (p < STOP_AT) return { level: "quiet", why: "below", p };
  const top = claims(f).find((c) => !isOfficial(c.brand, f) && c.brand.go);
  const look = lookalike(f.host, f.site);
  const brand = top && top.score >= 2.5 ? top.brand : look && look.how !== "name" ? look.brand : undefined;
  // A payment box in a frame has almost no page around it, so only a clear imitation counts there.
  if (opts.frame && !brand) return { level: "quiet", why: "below", p };
  return { level: "stop", kind: brand ? "brand" : "unknown", brand: brand?.name, home: brand?.go, host: f.host, asks, p, reasons: reasons(f, asks, brand?.name, brand && [...brand.sites][0]) };
}

function reasons(f: Facts, asks: Ask[], brand?: string, real?: string): Reason[] {
  const x = features(f);
  const r: Reason[] = [{ key: "asks", text: `It asks for ${asked(asks)}.` }];
  if (brand && real) r.push({ key: "address", text: `The address is ${showHost(f.host)}. ${brand}'s is ${real}.` });
  else r.push({ key: "address", text: `The address is ${showHost(f.host)}.` });
  const look = lookalike(f.host, f.site);
  if (look?.how === "swap") r.push({ key: "swap", text: `Letters in the address are swapped to pass for ${look.brand.name}.` });
  else if (look?.how === "typo") r.push({ key: "typo", text: `The address is one letter away from ${look.brand.name}.` });
  else if (look) r.push({ key: "name", text: `The address uses the name ${look.brand.name}, but ${look.brand.name} doesn't own it.` });
  if (x.f_ext) r.push({ key: "sends", text: `What you type goes to a different site, ${f.forms.find((s) => s && s !== f.site)}.` });
  if (x.c_hot) r.push({ key: "hot", text: `Its pictures are borrowed from ${brand ?? "a brand"}'s real site.` });
  if (x.u_private || OPEN_HOST.test(f.host)) r.push({ key: "free", text: "It sits on a service where anyone can put up a page for free." });
  if (f.linkCount >= 3 && x.l_dead > 0.5) r.push({ key: "dead", text: "Most of its links go nowhere." });
  if (!x.k_any && !brand) r.push({ key: "stranger", text: "Nothing on the page mentions the name in its own address." });
  return r.slice(0, 5);
}
