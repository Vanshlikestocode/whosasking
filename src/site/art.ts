// Everything painted onto the set: the fake page, its ultraviolet layer, plywood and stencils. Drawn here, no image files.
const W = 1024, H = 1400;
const make = (w = W, h = H) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
};
export const BOX = { x: 152, y: 862, w: 720, h: 112 }; // password box, in page pixels
export const PAGE = { W, H };
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const FONT = "'Avenir Next', 'Segoe UI', sans-serif";

function pond(g: CanvasRenderingContext2D, x: number, y: number, s: number, line?: string) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const fill = (c: string) => {
    if (line) { g.strokeStyle = line; g.lineWidth = 5; g.stroke(); } else { g.fillStyle = c; g.fill(); }
  };
  g.beginPath(); g.ellipse(0, 46, 118, 34, 0, 0, 7); fill("#0d6f78");
  g.beginPath(); g.ellipse(-30, 34, 62, 20, 0, 0.3, 6.0); g.lineTo(-30, 34); g.closePath(); fill("#ff8fb1");
  g.beginPath(); g.ellipse(34, 18, 46, 40, 0, 0, 7); fill("#ff5d8f");
  g.beginPath(); g.arc(16, -18, 16, 0, 7); fill("#ff5d8f");
  g.beginPath(); g.arc(54, -18, 16, 0, 7); fill("#ff5d8f");
  if (!line) {
    g.fillStyle = "#fff"; g.beginPath(); g.arc(16, -18, 9, 0, 7); g.arc(54, -18, 9, 0, 7); g.fill();
    g.fillStyle = "#15323a"; g.beginPath(); g.arc(18, -17, 5, 0, 7); g.arc(52, -17, 5, 0, 7); g.fill();
    g.strokeStyle = "#15323a"; g.lineWidth = 4; g.beginPath(); g.arc(35, 20, 16, 0.3, 2.84); g.stroke();
  }
  g.restore();
}

export function drawPage(host: string) {
  const [c, g] = make();
  g.fillStyle = "#e9f6f4"; g.fillRect(0, 0, W, H);
  const sky = g.createLinearGradient(0, 120, 0, H);
  sky.addColorStop(0, "#c9f0ea"); sky.addColorStop(1, "#8fd9d2");
  g.fillStyle = sky; g.fillRect(0, 120, W, H);
  g.fillStyle = "rgba(255,255,255,.35)";
  for (const [x, y, r] of [[90, 330, 150], [930, 520, 210], [120, 1290, 230], [880, 1250, 150]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.36, 0, 0, 7); g.fill(); }
  g.fillStyle = "#263238"; g.fillRect(0, 0, W, 120);
  for (const [i, k] of ["#ff6159", "#ffbd2e", "#28c941"].entries()) { g.fillStyle = k; g.beginPath(); g.arc(48 + i * 36, 60, 11, 0, 7); g.fill(); }
  g.fillStyle = "#3a484f"; rr(g, 180, 26, 800, 68, 34); g.fill();
  g.fillStyle = "#eef7f6"; g.font = `500 33px ${FONT}`; g.textBaseline = "middle"; g.fillText(host, 248, 61);
  g.strokeStyle = "#b9c9c8"; g.lineWidth = 4; rr(g, 208, 54, 22, 18, 4); g.stroke(); g.beginPath(); g.arc(219, 54, 8, Math.PI, 0); g.stroke();
  pond(g, 500, 300, 1.35);
  g.fillStyle = "#15323a"; g.textAlign = "center";
  g.font = `800 108px ${FONT}`; g.fillText("pondlet", 512, 470);
  g.font = `500 35px ${FONT}`; for (const [i, t] of (host === "pondlet.example" ? ["See what your friends", "are up to."] : ["Your account will be closed in 24 hours.", "Sign in to keep your photos."]).entries()) g.fillText(t, 512, 566 + i * 48);
  g.textAlign = "left";
  g.fillStyle = "#fff"; rr(g, BOX.x, 712, BOX.w, BOX.h, 28); g.fill(); rr(g, BOX.x, BOX.y, BOX.w, BOX.h, 28); g.fill();
  g.fillStyle = "#55737a"; g.font = `500 37px ${FONT}`; g.fillText("Email or username", 194, 770); g.fillText("Password", 194, 920);
  g.strokeStyle = "#0d6f78"; g.lineWidth = 5; rr(g, BOX.x, BOX.y, BOX.w, BOX.h, 28); g.stroke();
  g.fillStyle = "#ff5d8f"; rr(g, BOX.x, 1022, BOX.w, 116, 58); g.fill();
  g.fillStyle = "#3a0a1e"; g.font = `700 42px ${FONT}`; g.textAlign = "center"; g.fillText("Sign in", 512, 1082);
  g.fillStyle = "#15323a"; g.font = `500 31px ${FONT}`; g.fillText("Forgot password?     Help     Privacy", 512, 1222);
  return c;
}

/** What only the lamp shows. */
export function drawInk(host: string, notes: { at: [number, number]; t: string }[]) {
  const [c, g] = make();
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  g.textBaseline = "middle"; g.lineCap = "round";
  const wob = (x0: number, y0: number, x1: number, y1: number) => { g.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24; g.lineTo(x0 + (x1 - x0) * t + Math.sin(i * 1.7) * 3, y0 + (y1 - y0) * t + Math.cos(i * 2.1) * 3); } g.stroke(); };
  g.strokeStyle = "#fff"; g.lineWidth = 7;
  if (!notes.length) return c; // the real page has nothing to point at
  g.beginPath(); g.ellipse(560, 60, 430, 56, -0.01, 0.2, 6.6); g.stroke();
  g.beginPath(); g.ellipse(512, 918, 420, 92, 0.01, 0.1, 6.5); g.stroke();
  pond(g, 500, 300, 1.35, "#fff");
  g.lineWidth = 5; wob(220, 1250, 810, 1254);
  g.fillStyle = "#fff"; g.font = "700 46px 'Bradley Hand','Segoe Print','Comic Sans MS',cursive";
  for (const n of notes) { g.save(); g.translate(...n.at); g.rotate(-0.03); g.fillText(n.t, 0, 0); g.restore(); }
  // forgery threads, like the fibres in a banknote
  g.lineWidth = 2;
  for (let i = 0; i < 90; i++) { const a = Math.sin(i * 91.7) * 0.5 + 0.5, b = Math.sin(i * 47.3) * 0.5 + 0.5; g.globalAlpha = 0.5; g.beginPath(); g.arc(a * W, b * H, 14 + (i % 5) * 5, i, i + 1.2); g.stroke(); }
  return c;
}

export function drawBack(lines: string[], font: string) {
  const [c, g] = make();
  g.clearRect(0, 0, W, H);
  g.fillStyle = "rgba(34,16,60,.93)"; g.textBaseline = "top";
  let y = 120;
  for (const [i, l] of lines.entries()) {
    const size = i === 0 ? 150 : 62;
    g.font = `800 ${size}px ${font}, Impact, sans-serif`;
    for (const row of wrap(g, l, 820)) { g.fillText(row, 100, y); y += size * 1.06; }
    y += 44;
  }
  // worn paint
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 1800; i++) { const a = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, b = Math.abs(Math.sin(i * 78.233) * 12543.1) % 1; g.globalAlpha = 0.5; g.fillRect(a * W, b * H, 2 + (i % 4), 1 + (i % 3)); }
  return c;
}
function wrap(g: CanvasRenderingContext2D, t: string, max: number) {
  const out: string[] = [];
  let line = "";
  for (const w of t.split(" ")) {
    if (line && g.measureText(line + " " + w).width > max) { out.push(line); line = w; } else line = line ? line + " " + w : w;
  }
  return [...out, line];
}

export function drawWood() {
  const [c, g] = make(1024, 1024);
  const im = g.createImageData(1024, 1024);
  const n = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const sm = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (n(i, j) * (1 - a) + n(i + 1, j) * a) * (1 - b) + (n(i, j + 1) * (1 - a) + n(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < 1024; y++)
    for (let x = 0; x < 1024; x++) {
      const w = sm(x / 160, y / 520) * 7 + sm(x / 34, y / 260) * 0.7;
      let k = Math.abs(((w * 2.4) % 1) - 0.5) * 2;
      k = 0.6 + 0.4 * k + (sm(x / 2.2, y / 46) - 0.5) * 0.24;
      for (const [kx, ky] of [[260, 300], [760, 720], [880, 140]]) { const d = Math.hypot((x - kx) * 1.5, (y - ky) * 0.8); if (d < 60) k *= 0.55 + 0.45 * Math.min(1, d / 34) + 0.08 * Math.sin(d * 0.7); }
      const o = (y * 1024 + x) * 4;
      im.data[o] = 228 * k + 14; im.data[o + 1] = 178 * k + 6; im.data[o + 2] = 116 * k; im.data[o + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  return c;
}
