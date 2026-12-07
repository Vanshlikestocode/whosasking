import Link from "next/link";
export function Foot() {
  return <footer><Link className="logo" href="/">Whosasking</Link><nav aria-label="More" style={{ display: "flex", gap: 24, flexWrap: "wrap" }}><a href="/guide">I got fooled</a><a href="/results">How we tested</a><a href="/privacy">Privacy</a></nav></footer>;
}
