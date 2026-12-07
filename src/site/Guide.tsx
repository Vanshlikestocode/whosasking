"use client";
import { useState } from "react";
import { PAGES, STEPS, TYPED, type Typed } from "../guide.ts";
export function Guide() {
  const [t, setT] = useState<Typed>("password");
  return (
    <>
      <div className="tabs" role="group" aria-label="What did you type?">{TYPED.map((x) => <button key={x.id} aria-pressed={t === x.id} onClick={() => setT(x.id)}>{x.label}</button>)}</div>
      <ol className="steps" key={t}>{STEPS[t].map((s, i) => <li key={s.do} style={{ animationDelay: `${i * 0.06}s` }}><label><input type="checkbox" /><span style={{ margin: 0 }}><strong>{s.do}</strong><span>{s.why}</span></span></label></li>)}</ol>
      <h2 style={{ marginTop: 80, fontSize: 40 }}>Official recovery pages</h2>
      <div className="cta">{PAGES.map((p) => <a key={p.who} className="btn line" rel="noreferrer" href={p.url}>{p.who}</a>)}</div>
      <p style={{ marginTop: 30, maxWidth: "60ch" }}>Recovery through these pages is free. Anyone who offers to get your account back for money is very likely another scam.</p>
    </>
  );
}
