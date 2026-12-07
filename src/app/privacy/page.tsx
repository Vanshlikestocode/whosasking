import Link from "next/link";
import type { Metadata } from "next";
import { Foot } from "../../site/Foot.tsx";
export const metadata: Metadata = { title: "Privacy: Whosasking" };
export default function Page() {
  return <><header className="top" style={{ position: "static" }}><Link className="logo" href="/">Whosasking</Link></header><main className="sec can doc">
    <h1 style={{ fontSize: "clamp(40px,6vw,84px)" }}>It never reads what you type.</h1>
    <h2>What the extension reads</h2><p>On pages with a form, it reads what the page shows: its words, its address, its picture names, its links, and which boxes it has. It notices that a password box exists. It doesn’t read what’s in it.</p>
    <h2>Where that goes</h2><p>Nowhere. The check runs on your computer. The extension makes no network requests.</p>
    <h2>What it keeps</h2><p>Two things, on your computer only: the sites you chose to trust after a warning, and a scrambled copy of the family PIN if you set one. You can remove both in its menu. It keeps no history.</p>
    <h2>Why Chrome says it can “read and change all your data on all websites”</h2><p>A fake can be on any site, so it has to be able to look at any page. Chrome has one sentence for that permission, and it’s a scary one. “Change” is how it draws the warning. Its only other permission is storage.</p>
    <h2>This website</h2><p>The demo and link checker run in your browser. Links you paste aren’t sent to us. We use no cookies and no analytics. The company hosting this site sees your IP address when you load it, as with any site.</p>
  </main><Foot /></>;
}
