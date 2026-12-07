"use client";
// One dot per test page. Drag to change how readily it warns; every dot's place is its real score.
import { useEffect, useRef, useState } from "react";
import R from "../results.json";
const { fake, real } = R.dots as { fake: number[]; real: number[] };
const LO = -9, HI = 6;
const pos = (s: number) => Math.max(0, Math.min(1, (s - LO) / (HI - LO)));
// the dots are a sample; the figures come from every test page
const at = (t: number) => t === R.stop ? { caught: R.caught * 100, wrong: R.wrong * 100 } : { caught: R.curve.caught[Math.round((t - LO) * 10)] * 100, wrong: R.curve.wrong[Math.round((t - LO) * 10)] * 100 };
export function Jumpy() {
  const [t, setT] = useState<number>(R.stop);
  const c = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const draw = () => {
      const el = c.current!, w = el.clientWidth, h = el.clientHeight, d = Math.min(devicePixelRatio, 2), g = el.getContext("2d")!;
      el.width = w * d; el.height = h * d; g.scale(d, d);
      const x = (s: number) => 24 + pos(s) * (w - 48), cut = x(t);
      g.fillStyle = "rgba(74,31,209,.55)"; g.fillRect(cut, 0, w - cut, h);
      const put = (a: number[], y0: number, y1: number, on: string, offc: string) => a.forEach((s, i) => { const j = (Math.sin(i * 127.1) * 43758.5) % 1; g.fillStyle = s >= t ? on : offc; g.beginPath(); g.arc(x(s), y0 + Math.abs(j) * (y1 - y0), 2.3, 0, 7); g.fill(); });
      put(fake, 46, h / 2 - 16, "#d4ff3a", "#7d9a2c");
      put(real, h / 2 + 40, h - 18, "#ff5d8f", "#b9a9ee");
      g.fillStyle = "#fff"; g.font = "600 15px system-ui"; g.fillText("Fakes", 18, 28); g.fillText("Real pages", 18, h / 2 + 24);
      g.fillStyle = "#fff"; g.fillRect(cut - 1.5, 0, 3, h); g.beginPath(); g.arc(cut, h / 2, 13, 0, 7); g.fill();
    };
    draw();
    const o = new ResizeObserver(draw);
    o.observe(c.current!);
    return () => o.disconnect();
  }, [t]);
  const set = (e: React.PointerEvent) => { const b = e.currentTarget.getBoundingClientRect(); setT(LO + Math.max(0, Math.min(1, (e.clientX - b.left - 24) / (b.width - 48))) * (HI - LO)); };
  const v = at(t);
  return (
    <div className="grid2">
      <div>
        <canvas ref={c} className="field" style={{ height: 420 }} aria-hidden onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); set(e); }} onPointerMove={(e) => e.buttons && set(e)} />
        <label htmlFor="jumpy">Drag to make it warn more or less</label>
        <input id="jumpy" type="range" min={LO} max={HI} step={0.1} value={-t + LO + HI} onChange={(e) => setT(LO + HI - +e.target.value)} aria-valuetext={`${v.caught.toFixed(0)}% of fakes caught, ${v.wrong.toFixed(1)}% of real pages wrongly stopped`} />
        <button className="quietlink" onClick={() => setT(R.stop)}>Back to how it ships</button>
      </div>
      <div className="read"><b>{v.caught.toFixed(0)}%</b><span>of fake pages caught</span><b>{v.wrong.toFixed(2)}%</b><span>of real sign-in pages wrongly stopped</span></div>
    </div>
  );
}
