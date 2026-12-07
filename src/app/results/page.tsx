import type { Metadata } from "next";
import Link from "next/link";
import { Foot } from "../../site/Foot.tsx";
import R from "../../results.json";
export const metadata: Metadata = { title: "How we tested: Whosasking" };
const pc = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`, n = (x: number) => x.toLocaleString("en");
export default function Page() {
  return <><header className="top" style={{ position: "static" }}><Link className="logo" href="/">Whosasking</Link></header><main className="sec can doc">
    <h1 style={{ fontSize: "clamp(40px,6vw,84px)" }}>How we tested, and what it misses.</h1>
    <h2>The result</h2>
    <p>It caught {pc(R.caught)} of {n(R.n.fakes)} fake pages that asked for something, and wrongly stopped {pc(R.wrong, 2)} of {n(R.n.real)} real ones. Rules that only look at the address, set to make the same number of mistakes, caught {pc(R.address)}.</p>
    <p>We wrote the pass marks before training anything. The mark that mattered most was real pages wrongly stopped.</p>
    <h2>The marks it missed</h2>
    <p>The first check after a rest took up to {R.ms95} ms on {R.n.timed} real pages. We wanted 150. After that it takes about 3.</p>
    <p>We wanted to beat address-only rules by 20 points. It beat them by {((R.caught - R.address) * 100).toFixed(1)}. And we wanted at most 0.5% of the sign-in pages we opened ourselves to be wrongly stopped. One of {R.n.crawl} was, STRATO’s in Germany. That’s too few pages to judge the rate by. We’ve since added STRATO’s real address, and haven’t changed the number.</p>
    <p>This was our second test. The first caught 74.4% and wrongly stopped 0.32%, but missed the 20-point mark, so we trained a bigger model and tested it once on {n(R.n.fakes + R.n.real)} pages we had never downloaded.</p>
    <h2>Where the pages came from</h2>
    <p>The fakes and most of the real pages come from <a href="https://huggingface.co/datasets/phreshphish/phreshphish">PhreshPhish</a>, a public research set (CC BY 4.0). It learned from pages saved up to 8 September 2025. Every page in the test was saved after that. We never opened a fake; we read the saved copies as plain data.</p>
    <p>We held 18 brands out of training, including Instagram, PayPal and Netflix, to see how it does on a brand it has never seen faked. It caught {pc(R.caughtNew)} of those {n(R.n.fakesNew)}. It did know those brands’ real addresses.</p>
    <p>We also opened {n(R.n.crawl)} genuine sign-in pages ourselves, from banks, universities, shops and small companies in many countries. It wrongly stopped {Math.round(R.crawlWrong * R.n.crawl)}.</p>
    <h2>What it misses</h2>
    <ul>
      <li>About {Math.round((1 - R.caught) * 100)} in 100 fake sign-in pages.</li>
      <li>Scam pages that don’t ask for a password, card or code, such as a fake shop or a phone number to call. It only speaks up when a page asks for something, so counting every fake page in the research set, it stopped about 14%.</li>
      <li>A real site that has been broken into, when the form still sends to that site.</li>
      <li>Pages drawn entirely as a picture, with no boxes the browser can see.</li>
      <li>Anything outside Chrome: phone apps, texts and calls.</li>
    </ul>
    <h2>What could make these numbers wrong</h2>
    <p>The saved pages are copies of the first page a visitor saw, and many fakes build their form later. Fakes change every week, and these are from 2025. The labels have mistakes in both directions. Early on we found the research set was giving away the answer: its real pages had the end of the address cut off and its fakes didn’t. We removed that clue and retrained, and the score fell.</p>
    <h2>Why there’s no blocklist comparison</h2>
    <p>The public lists we looked at don’t allow use in a product like this one, so we didn’t use them.</p>
  </main><Foot /></>;
}
