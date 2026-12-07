"use client";
// A hundred fakes. The ones it catches turn round and show their plywood; the ones it misses go on looking real.
import { useEffect, useRef } from "react";
export function Flats({ missed }: { missed: number }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => e.isIntersecting && el.current?.classList.add("on"), { threshold: 0.2 });
    o.observe(el.current!);
    return () => o.disconnect();
  }, []);
  return (
    <div className="flats" ref={el} role="img" aria-label={`A hundred little fake login pages. ${100 - missed} turn round to show they are plywood. ${missed} still look real.`}>
      {Array.from({ length: 100 }, (_, i) => <span key={i} className={(i * 37) % 100 < missed ? "miss" : ""} style={{ "--d": `${((i % 10) + Math.floor(i / 10)) * 55}ms` } as React.CSSProperties}><i><b /><em /></i></span>)}
    </div>
  );
}
