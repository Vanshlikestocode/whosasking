"use client";
import { useState } from "react";
import { checkLink, showHost } from "../engine/address.ts";
import Decrypted from "./reactbits/DecryptedText.tsx";
const TRY = ["instagram.com.account-help.example", "https://www.paypa1.example/login", "https://docs.google.com/forms/d/x/viewform", "https://www.instagram.com/accounts/login/"];
export function Links() {
  const [url, setUrl] = useState("");
  const [asked, setAsked] = useState("");
  const r = asked ? checkLink(asked) : null;
  const shown = r ? showHost(r.host) : "";
  const cut = r && shown.endsWith(r.site) ? shown.length - r.site.length : 0;
  return (
    <section className="sec uv" id="link">
      <h2>Got a link you’re not sure about?</h2>
      <p className="lead">Paste it. We read the address without opening it.</p>
      <form className="link" onSubmit={(e) => { e.preventDefault(); setAsked(url); }}>
        <label className="sr-only" htmlFor="url">Link to check</label>
        <input id="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a link" autoComplete="off" spellCheck={false} autoCapitalize="off" maxLength={2000} />
        <button className="btn">Check it</button>
      </form>
      <div className="chips" aria-label="Examples">{TRY.map((t) => <button key={t} onClick={() => { setUrl(t); setAsked(t); }}>{t.replace(/^https:\/\/(www\.)?/, "").slice(0, 36)}</button>)}</div>
      <div aria-live="polite">
        {asked && !r && <p className="big">That isn’t a link.</p>}
        {r && <>
          <p className="big"><span className="dim">{shown.slice(0, cut)}</span><span className="own"><Decrypted key={asked} text={shown.slice(cut)} animateOn="view" sequential speed={28} /></span></p>
          <ul className="notes">
            {r.site && <li>The bright part is who you’d really be talking to.</li>}
            {r.notes.map((n) => <li key={n.key}>{n.text}</li>)}
            {r.ok && <li><strong>No warning signs found in the address.</strong> That isn’t proof it’s genuine.</li>}
            <li>We haven’t seen the page. The extension checks that when you open it.</li>
          </ul>
        </>}
      </div>
    </section>
  );
}
