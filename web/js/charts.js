// Small SVG time-series chart with touch tooltip (port of the Android TimeChart).
import { html, useState, useEffect, useRef, useWide, HD, ULTRA } from './ui.js';
import { fmt, num } from './engine.js';

function niceTicks(lo, hi, n = 4) {
  if (hi === lo) { hi = lo + 1; }
  const raw = (hi - lo) / n;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || raw;
  const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step;
  const out = []; for (let v = a; v <= b + step / 2; v += step) out.push(+v.toFixed(6));
  return out;
}

export function TimeChart({ dates, series, hLines = [], markers = [], markerColor = '#7b1fa2', height: base = 200, forceZero = true }) {
  const hd = useWide(HD), ultra = useWide(ULTRA), height = Math.round(base * (ultra ? 1.45 : hd ? 1.2 : 1));
  const ref = useRef();
  const [w, setW] = useState(600);
  const [hover, setHover] = useState(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 600)); ro.observe(el); setW(el.clientWidth || 600);
    return () => ro.disconnect();
  }, []);
  const n = dates.length;
  if (!n) return null;
  const L = 38, R = 8, T = 10, B = 22;
  const vals = series.flatMap(s => s.values.filter(v => v != null && !isNaN(v)));
  hLines.forEach(h => vals.push(h.y));
  let lo = vals.length ? Math.min(...vals) : 0, hi = vals.length ? Math.max(...vals) : 1;
  if (forceZero) lo = Math.min(0, lo);
  if (series.some(s => s.bar)) lo = Math.min(0, lo);
  const ticks = niceTicks(lo, hi);
  lo = ticks[0]; hi = ticks[ticks.length - 1];
  const pw = Math.max(10, w - L - R), ph = height - T - B;
  const bars = series.filter(s => s.bar).length;
  const slot = pw / n;
  const x = i => bars ? L + slot * (i + 0.5) : L + (n === 1 ? pw / 2 : (i / (n - 1)) * pw);
  const y = v => T + ph - ((v - lo) / (hi - lo || 1)) * ph;
  const y0 = y(Math.max(lo, Math.min(0, hi)));

  const paths = [];
  let bi = 0;
  for (const s of series) {
    if (s.bar) {
      const bw = Math.max(1, (slot * 0.8) / bars), off = -slot * 0.4 + bw * bi; bi++;
      s.values.forEach((v, i) => { if (v != null && v !== 0) paths.push(html`<rect x=${x(i) + off} y=${Math.min(y(v), y0)} width=${bw} height=${Math.abs(y0 - y(v))} fill=${s.color} rx="1" />`); });
      continue;
    }
    let d = '', area = '', seg = [];
    const flush = () => {
      if (seg.length) {
        d += seg.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
        if (s.fill && seg.length > 1) area += `M${seg[0][0].toFixed(1)},${y0}` + seg.map(p => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('') + `L${seg[seg.length - 1][0].toFixed(1)},${y0}Z`;
      }
      seg = [];
    };
    s.values.forEach((v, i) => { if (v == null || isNaN(v)) flush(); else seg.push([x(i), y(v)]); });
    flush();
    if (area) paths.push(html`<path d=${area} fill=${s.color} opacity="0.14" />`);
    paths.push(html`<path d=${d} fill="none" stroke=${s.color} stroke-width="2" stroke-dasharray=${s.dashed ? '5 4' : null} stroke-linejoin="round" />`);
  }
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(pw / 70))));
  const xLabels = [];
  for (let i = 0; i < n; i += labelEvery) xLabels.push(html`<text x=${x(i)} y=${height - 5} font-size="10" text-anchor="middle" fill="var(--muted)">${fmt.dmy(dates[i])}</text>`);

  const move = e => {
    const r = ref.current.getBoundingClientRect();
    const px = ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) * (w / (r.width || w)); // big screens are zoomed
    let i = bars ? Math.floor((px - L) / slot) : Math.round(((px - L) / pw) * (n - 1));
    i = Math.max(0, Math.min(n - 1, i));
    setHover(i);
  };
  const tipLeft = hover == null ? 0 : Math.min(Math.max(0, x(hover) - 70), w - 150);
  return html`<div class="chart" ref=${ref} onPointerMove=${move} onPointerDown=${move} onPointerLeave=${() => setHover(null)}>
    <svg height=${height} viewBox=${`0 0 ${w} ${height}`}>
      ${ticks.map(t => html`<g><line x1=${L} x2=${w - R} y1=${y(t)} y2=${y(t)} stroke="var(--line)" stroke-width="1" />
        <text x=${L - 5} y=${y(t) + 3} font-size="10" text-anchor="end" fill="var(--muted)">${num(t, 1)}</text></g>`)}
      ${markers.map(m => (typeof m === 'number' ? { i: m, color: markerColor } : m)).map(({ i, color }) => html`<line x1=${x(i)} x2=${x(i)} y1=${T} y2=${T + ph} stroke=${color} stroke-width="1.5" stroke-dasharray="3 3" opacity="0.8" />`)}
      ${paths}
      ${hLines.map(h => html`<g><line x1=${L} x2=${w - R} y1=${y(h.y)} y2=${y(h.y)} stroke=${h.color} stroke-width="1.5" stroke-dasharray="6 4" />
        <text x=${w - R - 2} y=${y(h.y) - 4} font-size="10" text-anchor="end" fill=${h.color}>${h.label}</text></g>`)}
      ${xLabels}
      ${hover != null && html`<line x1=${x(hover)} x2=${x(hover)} y1=${T} y2=${T + ph} stroke="var(--text)" stroke-width="1" opacity="0.4" />`}
    </svg>
    ${hover != null && html`<div class="tip" style=${{ left: tipLeft + 'px' }}><b>${fmt.pretty(dates[hover])}</b>
      ${series.filter(s => s.values[hover] != null).map(s => html`<div><span class="dot" style=${{ background: s.color, width: '8px', height: '8px' }}></span> ${s.name}: ${num(s.values[hover], 1)}${s.unit || ''}</div>`)}</div>`}
    <div class="legend">${series.filter(s => s.legend !== false && s.values.some(v => v != null)).map(s => html`<span><i style=${{ background: s.color }}></i>${s.name}</span>`)}</div>
  </div>`;
}
