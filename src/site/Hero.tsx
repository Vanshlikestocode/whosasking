"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Verdict } from "../engine/verdict.ts";
import R from "../results.json";
import Magnet from "./reactbits/Magnet.tsx";
import type { Stage } from "./scene.ts";

const NOTES = [
  [{ at: [150, 168] as [number, number], t: "not pondlet's address" }, { at: [560, 400] as [number, number], t: "copied" }, { at: [190, 1010] as [number, number], t: "goes to night-post.example" }, { at: [250, 1300] as [number, number], t: "links lead nowhere" }],
  [{ at: [150, 168] as [number, number], t: "that's an i, not an l" }, { at: [560, 400] as [number, number], t: "copied" }, { at: [190, 1010] as [number, number], t: "goes to night-post.example" }, { at: [250, 1300] as [number, number], t: "links lead nowhere" }],
  [],
];
const HOSTS = ["pondlet.account-check.example", "pondiet.example", "pondlet.example"];

const FAKE = ["Fake.", "Says it's Pondlet.", `Lives at ${HOSTS[0]}`, "Password goes to night-post.example"];
const REAL = ["Back.", "No warning signs found."];

const missed = Math.round((1 - R.caught) * 100);
export function Hero() {
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null), panel = useRef<HTMLDivElement>(null), story = useRef<HTMLDivElement>(null), start = useRef<HTMLButtonElement>(null);
  const [v, setV] = useState<Verdict | null>(null);
  const [pick, setPick] = useState(0);
  const [hot, setHot] = useState(false);
  const [dark, setDark] = useState(false);
  const [gone, setGone] = useState(false);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const real = useRef(false), closed = useRef(false);
  const run = useCallback(async (i: number) => {
    const { judge } = await import("./fake.ts");
    setPick(i);
    const r = judge(i);
    setV(r);
    stage.current?.setPage(HOSTS[i], NOTES[i], r.level === "stop" ? ["Fake.", `Says it's ${r.brand ?? "someone you know"}.`, `Lives at ${HOSTS[i]}`, "Password goes to night-post.example"] : REAL);
    stage.current?.setCaught(r.level === "stop");
  }, []);
  useEffect(() => {
    let dead = false;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onScroll = () => {
      const el = story.current;
      if (!el) return;
      const acts = [...el.children] as HTMLElement[], y = scrollY;
      let x = 0;
      // each act holds still through its middle and hands over at its edges
      for (const [i, a] of acts.entries()) {
        const f = (y - a.offsetTop) / (a.offsetHeight - (i === acts.length - 1 ? innerHeight : 0));
        if (f >= 0) x = i + Math.max(0, Math.min(1, (f - 0.55) / 0.45));
        const g = (y - a.offsetTop) / innerHeight, end = a.offsetHeight / innerHeight;
        const show = (i === 0 ? 1 : Math.min(1, Math.max(0, (g + 0.1) / 0.25))) * (i === acts.length - 1 ? 1 : Math.min(1, Math.max(0, (end - 0.62 - g) / 0.2)));
        (a.firstElementChild as HTMLElement).style.cssText = `opacity:${show};transform:translateY(${(1 - show) * 24}px);pointer-events:none`;
        (a.firstElementChild as HTMLElement).inert = show < 0.05;
      }
      stage.current?.scroll(x);
      const home = x > 3.3; // the last act shows the real page; swapped while its back is turned
      if (stage.current && home !== real.current) { real.current = home; stage.current.setPage(HOSTS[home ? 2 : 0], NOTES[home ? 2 : 0], home ? REAL : FAKE); }
      const past = y > el.offsetHeight - 60;
      if (past) stage.current?.pause(); else stage.current?.play();
      setGone(past); setDark(x > 0.6 && x < 3.6);
      if (y > innerHeight * 0.5) { setV(null); stage.current?.setCaught(false); }
    };
    let t = 0;
    const go = async () => {
      try {
        const { Stage } = await import("./scene.ts");
        if (dead || !canvas.current) return;
        await document.fonts.ready;
        const st = getComputedStyle(document.documentElement).getPropertyValue("--stencil").trim();
        stage.current = new Stage(canvas.current, { onBox: () => run(0), onHover: setHot }, still, HOSTS[0], NOTES[0], FAKE, st);
        onScroll();
        t = window.setInterval(() => { const b = scrollY < 40 ? stage.current?.boxOnScreen() : null; setBox(b && b.w > 20 ? b : null); }, 500);
      } catch {
        // no WebGL: the poster, words and buttons still work
      }
    };
    void go();
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { dead = true; clearInterval(t); removeEventListener("scroll", onScroll); stage.current?.dispose(); stage.current = null; };
  }, [run]);
  useEffect(() => { if (v) panel.current?.focus({ preventScroll: true }); else if (closed.current) { closed.current = false; start.current?.focus({ preventScroll: true }); } }, [v === null]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => { setV(null); setPick(0); stage.current?.setPage(HOSTS[0], NOTES[0], FAKE); stage.current?.setCaught(false); closed.current = true; };
  const stop = v?.level === "stop";
  return (
    <>
      <header className={`top ${dark || stop ? "dark" : ""} ${gone ? "gone" : ""}`}><a className="logo" href="#top">Whosasking</a><nav aria-label="Main"><a href="#results">Results</a><a href="#price">Price</a><a href="/guide">I got fooled</a></nav></header>
      <div className="poster" aria-hidden />
      <canvas ref={canvas} className={`stage ${hot ? "hot" : ""}`} aria-hidden />
      {box && !v && <><div className="ring" aria-hidden style={{ left: box.x, top: box.y, width: box.w, height: box.h }} /><button className="hit" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} onClick={() => run(0)}><span className="sr-only">Password box on the made-up login page</span></button></>}
      {v && (
        <div className="verdict" role="dialog" aria-labelledby="vt" ref={panel} tabIndex={-1} onKeyDown={(e) => e.key === "Escape" && close()}>
          <div aria-live="polite">
            <h2 id="vt">{v.level !== "stop" ? "No warning signs found." : v.brand ? `This looks like ${v.brand}, but it isn't.` : "We don't trust who's asking."}</h2>
            <p className="sub">{stop ? "Don't type here." : "Same page, its own address. But finding nothing isn't proof."}</p>
            {v.level === "stop" && <ul key={pick}>{v.reasons.map((r, i) => <li key={r.key} style={{ animationDelay: `${0.25 + i * 0.09}s` }}>{r.text}</li>)}</ul>}
          </div>
          <fieldset className="addr"><legend>Same page, different address</legend>{HOSTS.map((h, i) => <label key={h}><input type="radio" name="host" checked={pick === i} onChange={() => run(i)} />{h}</label>)}</fieldset>
          <p style={{ marginTop: 14, fontSize: 15 }}>Pondlet is made up. The checker is the real one, running in this tab.</p>
          <button className="quietlink" onClick={close}>Close</button>
        </div>
      )}
      <div className="story" ref={story} id="top">
        <section className="act" style={{ visibility: v ? "hidden" : undefined }}><div>
          <h1>Who’s asking for your password?</h1>
          <p>This page is a fake. Go to type in it and see what happens.</p>
          <div className="cta"><Magnet padding={60} magnetStrength={5}><button ref={start} className="btn" onClick={() => run(0)}>Try the password box</button></Magnet><a className="btn line" href="#link">Check a link</a></div>
        </div></section>
        <section className="act night"><div><h2>First, who does it say it is?</h2><p>It reads the name, the words and the boxes, the way you do. All on your own device.</p></div></section>
        <section className="act night"><div><h2>Then, who is it really?</h2><p>The logo is easy to copy. The address is much harder, and one swapped letter is easy to miss.</p></div></section>
        <section className="act night"><div><h2>And where would your password go?</h2><p>When it sees that the story doesn’t add up, it stops you before the first letter.</p></div></section>
        <section className="act"><div><h2>Then it takes you to the real one.</h2><p>One tap. It won’t catch every fake, though: about {missed} in 100 still get past it, so silence never means a page is real.</p></div></section>
      </div>
    </>
  );
}
