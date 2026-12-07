import { Hero } from "../site/Hero.tsx";
import { Flats } from "../site/Flats.tsx";
import { Jumpy } from "../site/Jumpy.tsx";
import { Links } from "../site/Links.tsx";
import { Foot } from "../site/Foot.tsx";
import R from "../results.json";
if (R.n.fakes < 1000 && process.env.NODE_ENV === "production") throw new Error("src/results.json still holds placeholder numbers");
const REPO = process.env.NEXT_PUBLIC_REPO_URL;
const pc = (x: number, d = 0) => `${(x * 100).toFixed(d)}%`;
export default function Home() {
  return (
    <>
      <a className="skip" href="#link">Skip to the link checker</a>
      <main>
        <Hero />
        <div className="rest">
          <Links />
          <section className="sec can" id="results">
            <h2>It caught {Math.round(R.caught * 100)} in 100 fakes. It missed {Math.round((1 - R.caught) * 100)}.</h2>
            <p className="lead">Tested on {R.n.fakes.toLocaleString("en")} fake pages that asked for a password, card, code or sign-in, all saved after the ones it learned from. Address rules alone, kept just as quiet, caught {pc(R.address)}.</p>
            <Jumpy />
            <div className="scroll" tabIndex={0} role="region" aria-label="Test results"><table>
              <thead><tr><th scope="col">What we measured</th><th scope="col">Result</th><th scope="col">Pages</th></tr></thead>
              <tbody>
                <tr><th scope="row">Real sign-in pages wrongly stopped</th><td>{pc(R.wrong, 2)}</td><td>{R.n.real.toLocaleString("en")}</td></tr>
                <tr><th scope="row">Same, on sign-in pages we opened ourselves this week</th><td>{Math.round(R.crawlWrong * R.n.crawl)}</td><td>{R.n.crawl.toLocaleString("en")}</td></tr>
                <tr><th scope="row">Fakes caught</th><td>{pc(R.caught, 1)}</td><td>{R.n.fakes.toLocaleString("en")}</td></tr>
                <tr><th scope="row">Fakes of brands it never trained on</th><td>{pc(R.caughtNew, 1)}</td><td>{R.n.fakesNew.toLocaleString("en")}</td></tr>
                <tr><th scope="row">Slowest time to decide, first check after a rest</th><td>{R.ms95} ms</td><td>{R.n.timed.toLocaleString("en")}</td></tr>
              </tbody>
            </table></div>
            <p style={{ marginTop: 26 }}><a href="/results">How we tested, and what it misses</a></p>
          </section>
          <section className="sec ply" id="limits">
            <h2>What it won’t catch.</h2>
            <p className="lead">Out of every 100 fakes that ask for something, about {Math.round((1 - R.caught) * 100)} go on looking real. If it stays quiet, that doesn’t mean a page is safe.</p>
            <Flats missed={Math.round((1 - R.caught) * 100)} />
            <div className="grid2"><p>It only checks pages that ask for a password, card, code or sign-in. A fake shop that just takes your order details can get past it.</p><div><p>It sees pages in Chrome on a computer. It can’t see inside your phone’s apps, and a website can’t either.</p><p style={{ marginTop: 14 }}>Planned: Android and iPhone, fake downloads, and fake “open source AI” tools.</p></div></div>
          </section>
          <section className="sec uv" id="price">
            <h2>Every warning is free.</h2>
            <p className="lead">For everyone, always. Families and teams pay for looking after other people.</p>
            <div className="plans">
              <div className="plan a"><h3>You</h3><p className="price">$0</p><p>All warnings, the link checker and the recovery guide.</p><p>No account. Nothing you type is read, and no history is kept.</p><p><strong>Coming to the Chrome Web Store.</strong> <a href="#install">Use it before then</a></p></div>
              <div className="plan b"><h3>Family</h3><p className="price">$29<span style={{ fontSize: 20 }}> a year</span></p><p>Planned. Up to six people. Get told when Mum’s computer stops a fake, and help from yours.</p></div>
              <div className="plan b"><h3>Small team</h3><p className="price">$2<span style={{ fontSize: 20 }}> a person a month</span></p><p>Planned. Your own sign-in pages recognised, and no one gets past a warning alone.</p></div>
            </div>
            <div id="install" className="install" tabIndex={-1}><h3>It isn’t in the Chrome Web Store yet.</h3>
              <p>You can check links on this page now, on any phone or computer. {REPO ? <>If you’re comfortable with code, you can build the extension yourself:</> : <>The extension will follow.</>}</p>
              {REPO && <ol><li>Get <a href={REPO}>the code</a>, and run <code>npm install</code>, then <code>npm run ext</code>.</li><li>In Chrome, open <code>chrome://extensions</code> and turn on Developer mode.</li><li>Choose Load unpacked, and pick the folder <code>dist/extension</code>.</li></ol>}
              {REPO && <p>Installed this way, it won’t update itself.</p>}</div>
            <p style={{ marginTop: 40 }}><a className="btn line" style={{ color: "#fff" }} href="/guide">I already typed my password</a></p>
          </section>
        </div>
      </main>
      <Foot />
    </>
  );
}
