import Link from "next/link";
import type { Metadata } from "next";
import { Foot } from "../../site/Foot.tsx";
import { Guide } from "../../site/Guide.tsx";
export const metadata: Metadata = { title: "I already typed my password: Whosasking" };
export default function Page() {
  return <><header className="top" style={{ position: "static" }}><Link className="logo" href="/">Whosasking</Link></header><main className="sec can"><h1 style={{ fontSize: "clamp(40px,6vw,92px)", maxWidth: "12ch" }}>You noticed. That’s the hard part.</h1><p className="lead" style={{ fontSize: 22, marginTop: 22 }}>What did you type? Start with step one.</p><Guide /></main><Foot /></>;
}
