// "Pondlet" is invented. Its addresses use .example, which can never be a real site.
import { learnBrand } from "../engine/features.ts";
import { extract } from "../engine/extract.ts";
import { assess, type Verdict } from "../engine/verdict.ts";

learnBrand("Pondlet", "pondlet", "pondlet.example", "https://pondlet.example/");
export const ADDRESSES = [
  { url: "https://pondlet.account-check.example/signin", host: "pondlet.account-check.example" },
  { url: "https://pondIet.example/".toLowerCase(), host: "pondiet.example" },
  { url: "https://pondlet.example/signin", host: "pondlet.example" },
] as const;
const HTML = `<!doctype html><html><head><title>Sign in to Pondlet</title></head><body>
<img alt="Pondlet" src="https://pondlet.example/logo.png"><h1>Pondlet</h1><p>Your account will be closed in 24 hours. Sign in to keep your photos.</p>
<form action="https://collect.night-post.example/save"><label for="u">Email or username</label><input id="u" name="u" type="email">
<label for="p">Password</label><input id="p" name="p" type="password"><button>Sign in</button></form>
<a href="#">Forgot password?</a> <a href="#">Help</a> <a href="#">Privacy</a></body></html>`;
const REAL = HTML.replace("https://collect.night-post.example/save", "/session").replaceAll('href="#"', 'href="/help"').replace("Your account will be closed in 24 hours. Sign in to keep your photos.", "See what your friends are up to.");

export function judge(i: number): Verdict {
  const a = ADDRESSES[i];
  const doc = new DOMParser().parseFromString(i === 2 ? REAL : HTML, "text/html");
  return assess(extract(doc, a.url));
}
