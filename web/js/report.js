// Lawn report: gathers logs and weather for a date range, lays them out on A4 pages and writes a PDF (no libraries).
// The same layout draws an SVG preview. The Android app has the same report in report/Report.kt; keep them in step.
import { jobDates, cycleOnCard, duesOnCard } from './today.js';
import {
  Engine, localNow, ALL_ZONES, isRemovedZone, currentZone, addDays, daysBetween, fmt, num, zoneList, multiZone, forZone, forView, zoneName, areaFor, entryArea, mowGaps, totalArea,
  categoryOf, nPer100, inputCost, latest, planZoneIds, workJob, workText, InputForm, DEFAULT_N_TARGET, grassName,
} from './engine.js';

// ---------------- options ----------------
export const SECTIONS = [
  { id: 'summary', label: 'Summary', sub: 'Headline numbers and highlights' },
  { id: 'pgr', label: 'PGR program', sub: 'Applications, GDD between sprays, GDD chart' },
  { id: 'inputs', label: 'Inputs', sub: 'Fertiliser, iron, seaweed, wetting agent, herbicide…' },
  { id: 'nitrogen', label: 'Nitrogen budget', sub: 'kg N applied vs your yearly target' },
  { id: 'mowing', label: 'Mowing', sub: 'Cuts, heights, clippings, days between' },
  { id: 'work', label: 'Lawn work', sub: 'Renovations, coring, scalping, top dressing…' },
  { id: 'weather', label: 'Weather', sub: 'Temps, rain, GDD vs 10-year normal' },
  { id: 'water', label: 'Irrigation & water balance', sub: 'Rain + irrigation vs evaporation' },
  { id: 'spray', label: 'Spray record', sub: 'Wind, temp and rain on each spray day' },
  { id: 'costs', label: 'Costs', sub: 'Spend by product and per m²' },
  { id: 'photos', label: 'Photos', sub: 'Before / after timeline' },
  { id: 'upcoming', label: 'Coming up', sub: 'Next PGR and inputs due' },
  { id: 'notes', label: 'Notes from logs', sub: 'Your notes on each entry' },
];
const DEFAULT_OFF = ['spray', 'notes'];
export const PRESETS = [['30d', 'Last 30 days'], ['month', 'This month'], ['season', 'This season'], ['90d', 'Last 90 days'], ['ytd', 'Year to date'], ['custom', 'Custom']];
export const LAYOUTS = [['detailed', 'Detailed'], ['onepage', 'One page'], ['tables', 'Table only']];
const pad2 = n => String(n).padStart(2, '0');
/** Growing season start: 1 Sep in the southern hemisphere, 1 Mar in the northern. */
export const seasonStartMonth = lat => (lat < 0 ? 9 : 3);
export function presetRange(id, today, lat) {
  const y = +today.slice(0, 4);
  switch (id) {
    case '30d': return { from: addDays(today, -29), to: today };
    case '90d': return { from: addDays(today, -89), to: today };
    case 'month': return { from: `${today.slice(0, 7)}-01`, to: today };
    case 'ytd': return { from: `${y}-01-01`, to: today };
    case 'season': { const m = pad2(seasonStartMonth(lat)); let s = `${y}-${m}-01`; if (s > today) s = `${y - 1}-${m}-01`; return { from: s, to: today }; }
    default: return null;
  }
}
export function defaultOptions(today, lat) {
  return { preset: 'season', ...presetRange('season', today, lat), compare: false, zone: ALL_ZONES, breakdown: true,
    sections: Object.fromEntries(SECTIONS.map(s => [s.id, !DEFAULT_OFF.includes(s.id)])), layout: 'detailed',
    title: 'Lawn report', preparedBy: '', preparedFor: '' };
}
/** Saved options with dates refreshed from the preset (custom dates are kept). */
export function restoreOptions(saved, today, lat) {
  const o = { ...defaultOptions(today, lat), ...(saved || {}) };
  o.sections = { ...defaultOptions(today, lat).sections, ...((saved && saved.sections) || {}) };
  const r = presetRange(o.preset, today, lat); if (r) Object.assign(o, r);
  if (!o.from || !o.to) Object.assign(o, presetRange('season', today, lat));
  return o;
}

// ---------------- colours and fonts ----------------
const C = { ink: '#1d241c', muted: '#5b6358', faint: '#8a9286', line: '#e3e7de', rule: '#9aa395', green: '#2e6b30', tile: '#f1f5eb',
  hiFill: '#f7fbf1', hiLine: '#d6e8cf', red: '#c62828', up: '#2e7d32', hot: '#e53935', cold: '#1e88e5', rain: '#1e88e5',
  irr: '#00897b', et: '#f9a825', band: '#fde0d6', track: '#e7ebe2', thresh: '#e53935', alt: '#f4f7f1' };
export const ZONE_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
// Helvetica / Helvetica-Bold widths (1/1000 em) for ASCII 32–126 and a few WinAnsi extras.
const HW = '278,278,355,556,556,889,667,222,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,222,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584'.split(',').map(Number);
const HB = '278,333,474,556,556,889,722,278,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,278,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584'.split(',').map(Number);
const WIN = { '−': 0x2d, '–': 0x96, '—': 0x97, '·': 0xb7, '°': 0xb0, '²': 0xb2, '’': 0x92, '‘': 0x91, '“': 0x93, '”': 0x94, '•': 0x95, '×': 0xd7, '±': 0xb1, '…': 0x85, '™': 0x99, '€': 0x80 };
const XW = { 0x96: [556, 556], 0x97: [1000, 1000], 0xb7: [278, 278], 0xb0: [400, 400], 0xb2: [333, 333], 0x92: [222, 278], 0x91: [222, 278],
  0x93: [333, 500], 0x94: [333, 500], 0x95: [350, 350], 0xd7: [584, 584], 0xb1: [584, 584], 0x85: [1000, 1000], 0xdf: [611, 611], 0xf8: [611, 611], 0x80: [556, 556] };
const PLAIN = { Ł: 'L', ł: 'l', Đ: 'D', đ: 'd', ı: 'i', '\u00a0': ' ', '\u202f': ' ', '\u2011': '-', '\u2192': '>' };
/** The letter's number in the PDF's fonts (WinAnsi). One they don't have loses its accent, or becomes a question mark. */
function code(ch) {
  const c = ch.charCodeAt(0);
  if (c >= 32 && c <= 126) return c;
  if (WIN[ch]) return WIN[ch];
  if (ch.length === 1 && c > 0xa0 && c <= 0xff) return c;
  const p = (PLAIN[ch] || ch.normalize('NFD')[0]).charCodeAt(0);
  return p >= 32 && p <= 126 ? p : 63;
}
/** Widths of Latin-1 letters: the plain letter's for accented ones, and close enough for the rest. */
const latinWidth = (c, bold) => { const p = String.fromCharCode(c).normalize('NFD').charCodeAt(0); return p <= 126 ? (bold ? HB : HW)[p - 32] : XW[c] ? XW[c][bold ? 1 : 0] : c === 0x99 || c === 0xc6 || c === 0xbc || c === 0xbd || c === 0xbe ? 1000 : 737; };
export function textWidth(s, size, bold) {
  let w = 0;
  for (const ch of String(s)) { const c = code(ch); w += c <= 126 ? (bold ? HB : HW)[c - 32] : latinWidth(c, bold); }
  return w * size / 1000;
}
function wrap(s, width, size, bold) {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (let word of para.split(/\s+/).filter(Boolean)) {
      if (textWidth(word, size, bold) > width) { // longer than a line, such as a web address: cut it
        if (line) { out.push(line); line = ''; }
        while (word.length > 1 && textWidth(word, size, bold) > width) {
          let lo = 1, hi = word.length - 1; // the most letters that fit
          while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (textWidth(word.slice(0, mid), size, bold) <= width) lo = mid; else hi = mid - 1; }
          out.push(word.slice(0, lo)); word = word.slice(lo);
        }
      }
      const t = line ? `${line} ${word}` : word;
      if (textWidth(t, size, bold) <= width || !line) line = t; else { out.push(line); line = word; }
    }
    out.push(line);
  }
  return out;
}

/** The text cut to a width, with dots. */
function fit(s, width, size, bold) {
  if (textWidth(s, size, bold) <= width) return s;
  let t = s; while (t && textWidth(`${t}…`, size, bold) > width) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

// ---------------- page layout ----------------
const PW = 595.28, PH = 841.89, M = 40, CW = PW - 2 * M, BOTTOM = PH - 46;
class Doc {
  constructor(meta) { this.meta = meta; this.pages = []; this.newPage(); }
  newPage() {
    this.ops = []; this.pages.push(this.ops);
    const m = this.meta;
    if (this.pages.length === 1) {
      if (m.logo) this.image(M, M, 34, 34, m.logo, 8); else this.rect(M, M, 34, 34, { fill: C.green, r: 8 });
      this.text(M + 44, M + 10, 'TURF PILOT LAWN REPORT', { size: 7, bold: true, color: C.green });
      // The details on the right get up to 60% of the width; the title gets smaller, then cut, to fit beside them.
      const lines = m.metaLines.map((l, i) => fit(l, CW * 0.6, 8, i === 0)), room = CW - 44 - 12 - Math.max(...lines.map((l, i) => textWidth(l, 8, i === 0)));
      const size = Math.max(10, Math.min(18, 18 * room / textWidth(m.title, 18, true)));
      this.text(M + 44, M + 30, fit(m.title, room, size, true), { size, bold: true });
      lines.forEach((l, i) => this.text(PW - M, M + 9 + i * 11, l, { size: 8, anchor: 'end', color: i ? C.muted : C.ink, bold: i === 0 }));
      this.rect(M, M + 46, CW, 2.2, { fill: C.green });
      this.y = M + 64;
    } else {
      this.text(M, M + 6, fit(m.title, CW - 12 - textWidth(m.rangeText, 8), 10, true), { size: 10, bold: true });
      this.text(PW - M, M + 6, m.rangeText, { size: 8, anchor: 'end', color: C.muted });
      this.rect(M, M + 13, CW, 1.4, { fill: C.green });
      this.y = M + 30;
    }
  }
  text(x, y, s, o = {}) { this.ops.push({ t: 'text', x, y, s: String(s), size: o.size || 9, bold: !!o.bold, color: o.color || C.ink, anchor: o.anchor || 'start' }); }
  rect(x, y, w, h, o = {}) { this.ops.push({ t: 'rect', x, y, w, h, r: o.r || 0, fill: o.fill || null, stroke: o.stroke || null, lw: o.lw || 1 }); }
  line(x1, y1, x2, y2, o = {}) { this.ops.push({ t: 'line', x1, y1, x2, y2, color: o.color || C.line, lw: o.lw || 0.6, dash: o.dash || null }); }
  poly(pts, o = {}) { if (pts.length > 1) this.ops.push({ t: 'poly', pts, color: o.color || null, lw: o.lw || 1, fill: o.fill || null }); }
  circle(x, y, r, o = {}) { this.ops.push({ t: 'circle', x, y, r, fill: o.fill || null, stroke: o.stroke || null, lw: o.lw || 1 }); }
  image(x, y, w, h, img, r = 0) { this.ops.push({ t: 'image', x, y, w, h, r, img }); }
  /** Starts a new page when [h] points don't fit. */
  ensure(h) { if (this.y + h > BOTTOM) { this.newPage(); return true; } return false; }
  para(s, o = {}) {
    const size = o.size || 8, lh = size * 1.35;
    const lines = wrap(s, o.width || CW, size, o.bold);
    if (lines.length * lh < 200) this.ensure(lines.length * lh); // longer text may run over to the next page
    lines.forEach(l => { this.ensure(lh); this.text(o.x || M, this.y + size, l, { size, color: o.color || C.muted, bold: o.bold }); this.y += lh; });
    this.y += o.after ?? 4;
  }
  heading(s, need = 70) {
    this.ensure(need + 26); this.y += 10;
    this.rect(M, this.y, 3, 12, { fill: C.green, r: 1.5 });
    this.text(M + 9, this.y + 10, s, { size: 11.5, bold: true });
    this.y += 20;
  }
  finish() {
    const n = this.pages.length;
    this.pages.forEach((ops, i) => {
      this.ops = ops;
      this.line(M, PH - 34, PW - M, PH - 34, { color: C.line });
      this.text(M, PH - 24, 'Generated by Turf Pilot · Weather: Open-Meteo (ERA5 archive and forecast)', { size: 7, color: C.faint });
      this.text(PW - M, PH - 24, `Page ${i + 1} of ${n}`, { size: 7, color: C.faint, anchor: 'end' });
    });
    return this;
  }
}

/** Table with wrapped cells. cols: [{ h, w (pt, or 0 = share the rest), right }]. A cell is text or { s, bold, color, dot, ring }. */
function table(doc, cols, rows, o = {}) {
  const size = o.size || 8, lh = size * 1.3, padY = 4.2, gap = 6;
  const fixed = cols.reduce((a, c) => a + (c.w || 0), 0), flex = cols.filter(c => !c.w).length;
  const ws = cols.map(c => c.w || (CW - fixed) / Math.max(1, flex));
  const xs = ws.map((_, i) => M + ws.slice(0, i).reduce((a, b) => a + b, 0));
  const cell = v => (v != null && typeof v === 'object' ? v : { s: v == null ? '–' : String(v) });
  const head = () => {
    const hl = cols.map((c, i) => wrap(c.h.toUpperCase(), ws[i] - gap, 6.5, true));
    const n = Math.max(...hl.map(l => l.length)), h = n * 8 + 7;
    hl.forEach((ls, i) => ls.forEach((l, k) => doc.text(cols[i].right ? xs[i] + ws[i] - 3 : xs[i] + 3, doc.y + 8 + (n - ls.length + k) * 8, l, { size: 6.5, bold: true, color: C.muted, anchor: cols[i].right ? 'end' : 'start' })));
    doc.y += h; doc.line(M, doc.y, PW - M, doc.y, { color: C.rule, lw: 1 });
  };
  doc.ensure(40); head();
  const all = rows.map(r => ({ cells: r }));
  if (o.total) all.push({ total: true, cells: o.total });
  for (const row of all) {
    const cs = row.cells.map(cell);
    // a total row's label runs over the empty cells after it
    const span = i => { let w = ws[i]; if (row.total && !cols[i].right) for (let j = i + 1; j < cs.length && cs[j].s === '' && !cols[j].right; j++) w += ws[j]; return w; };
    const ls = cs.map((c, i) => wrap(c.s, span(i) - gap - (c.dot || c.ring ? 9 : 0), size, c.bold || row.total));
    const tall = n => n * lh + padY * 2, lines = Math.max(...ls.map(l => l.length));
    if (tall(lines) < 200 && doc.ensure(tall(lines))) head();
    // A longer row, such as a page of notes, carries on over the page.
    for (let from = 0; from < lines;) {
    if (doc.ensure(tall(1))) head();
    const n = Math.min(lines - from, Math.floor((BOTTOM - doc.y - padY * 2) / lh)), h = tall(n);
    if (row.total) doc.line(M, doc.y, PW - M, doc.y, { color: C.rule, lw: 1 });
    cs.forEach((c, i) => {
      let x = cols[i].right ? xs[i] + ws[i] - 3 : xs[i] + 3;
      if (c.dot || c.ring) { if (!from) doc.circle(x + 3, doc.y + padY + size * 0.62, 2.6, c.dot ? { fill: c.dot } : { stroke: C.muted, lw: 0.8 }); x += 9; }
      ls[i].slice(from, from + n).forEach((l, k) => doc.text(x, doc.y + padY + size * 0.95 + k * lh, l, { size, bold: c.bold || row.total, color: c.color || C.ink, anchor: cols[i].right ? 'end' : 'start' }));
    });
    doc.y += h; from += n;
    if (!row.total && from >= lines) doc.line(M, doc.y, PW - M, doc.y, { color: C.line });
    }
  }
  doc.y += o.after ?? 6;
}

function kpis(doc, tiles) {
  const per = 4, g = 8, w = (CW - g * (per - 1)) / per, h = 58;
  for (let i = 0; i < tiles.length; i += per) {
    doc.ensure(h + g);
    tiles.slice(i, i + per).forEach((t, k) => {
      const x = M + k * (w + g), y = doc.y;
      doc.rect(x, y, w, h, { fill: C.tile, r: 8 });
      doc.text(x + 10, y + 21, t.v, { size: 16, bold: true });
      if (t.unit) doc.text(x + 12 + textWidth(t.v, 16, true), y + 21, t.unit, { size: 8.5, bold: true, color: C.muted });
      doc.text(x + 10, y + 34, t.l, { size: 7.5, color: C.muted });
      if (t.d) wrap(t.d, w - 18, 7.3, true).slice(0, 2).forEach((l, j) => doc.text(x + 10, y + 45 + j * 9, l, { size: 7.3, bold: true, color: t.dc || C.ink }));
    });
    doc.y += h + g;
  }
}

function highlights(doc, items) {
  if (!items.length) return;
  const lines = items.map(s => wrap(s, CW - 40, 8.5));
  const h = 30 + lines.reduce((a, l) => a + l.length * 11.5 + 2, 0);
  doc.ensure(h);
  doc.rect(M, doc.y, CW, h, { fill: C.hiFill, stroke: C.hiLine, lw: 0.8, r: 8 });
  doc.text(M + 14, doc.y + 18, 'Highlights', { size: 9, bold: true });
  let y = doc.y + 32;
  lines.forEach(ls => { doc.circle(M + 18, y - 3, 1.6, { fill: C.ink }); ls.forEach((l, k) => doc.text(M + 26, y + k * 11.5, l, { size: 8.5 })); y += ls.length * 11.5 + 2; });
  doc.y += h + 6;
}

function legend(doc, items) {
  let x = M;
  items.forEach(([c, text, isLine]) => {
    const t = fit(text, CW - 14, 7.5), w = 14 + textWidth(t, 7.5);
    if (x > M && x + w > PW - M) { x = M; doc.y += 12; }
    if (isLine) doc.rect(x, doc.y + 4, 11, 2, { fill: c }); else doc.rect(x, doc.y + 1.5, 7, 7, { fill: c, r: 1.5 });
    doc.text(x + 14, doc.y + 8, t, { size: 7.5, color: C.muted }); x += w + 8;
  });
  doc.y += 16;
}

/** Plot frame for a daily series: returns x(dayIndex) and y(value) mappers and draws the grid. */
function frame(doc, h, n, from, yMax, ticks, fmtY, o = {}) {
  doc.ensure(h + 20);
  const x0 = M + 26, x1 = PW - M - (o.right ? 26 : 4), y0 = doc.y + 6, y1 = doc.y + h - 14;
  const X = i => x0 + (n <= 1 ? 0 : i / (n - 1)) * (x1 - x0), Y = v => y1 - (v / yMax) * (y1 - y0);
  ticks.forEach(v => { doc.line(x0, Y(v), x1, Y(v), { color: C.line }); doc.text(x0 - 4, Y(v) + 2.5, fmtY(v), { size: 6.8, color: C.muted, anchor: 'end' }); });
  // x labels: month starts for long ranges, otherwise about 5 evenly spaced dates
  const marks = [];
  if (n > 45) { for (let i = 0; i < n; i++) { const d = addDays(from, i); if (d.endsWith('-01')) marks.push(i); } }
  if (marks.length < 2) { const step = Math.max(1, Math.round(n / 5)); for (let i = 0; i < n; i += step) marks.push(i); }
  marks.forEach(i => doc.text(X(i), y1 + 11, fmt.dmy(addDays(from, i)), { size: 6.8, color: C.muted, anchor: i === 0 ? 'start' : 'middle' }));
  return { X, Y, x0, x1, y0, y1, done: () => { doc.y += h; } };
}
const niceMax = v => { const s = [10, 20, 25, 40, 50, 60, 80, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000]; return s.find(x => x >= v) || Math.ceil(v / 500) * 500; };

// ---------------- numbers ----------------
const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);
const avg = (a, f) => { const v = a.map(f).filter(x => x != null && !isNaN(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const money = v => (v >= 100 ? `$${Math.round(v)}` : `$${v.toFixed(2)}`);
const kg = v => Number(v).toFixed(2);
const pct = v => `${v >= 0 ? '+' : '−'}${num(Math.abs(v), 0)}%`;
const lastYear = s => { const t = `${+s.slice(0, 4) - 1}${s.slice(4)}`; return t.endsWith('02-29') ? t.replace('02-29', '02-28') : t; };
const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const compass = deg => (deg == null ? '' : COMPASS[Math.round(deg / 22.5) % 16]);
const COST_GROUP = { FERT_GRANULAR: 'Fertiliser', FERT_LIQUID: 'Fertiliser', IRON: 'Seaweed and iron', BIOSTIM: 'Seaweed and iron', WETTING: 'Wetting agent',
  PRE_EM: 'Herbicide', POST_EM: 'Herbicide', FUNG_INSECT: 'Fungicide / insecticide', AMENDMENT: 'Soil and topdressing', TOPDRESS: 'Soil and topdressing', OTHER: 'Other' };
const SHORT_CAT = { FERT_GRANULAR: 'Fertiliser (granular)', FERT_LIQUID: 'Fertiliser (liquid)', IRON: 'Iron', BIOSTIM: 'Seaweed / biostimulant', WETTING: 'Wetting agent',
  PRE_EM: 'Pre-emergent', POST_EM: 'Post-emergent', FUNG_INSECT: 'Fungicide / insecticide', AMENDMENT: 'Soil amendment', TOPDRESS: 'Topdressing', OTHER: 'Other' };

/** Everything the report shows, worked out once. */
export function reportModel(all, wx, opts, today, library = []) {
  const multiAll = multiZone(all);
  const zid = multiAll && zoneList(all).some(z => z.id === opts.zone) ? opts.zone : ALL_ZONES;
  const d = multiAll ? forView(all, zid) : forZone(all, currentZone(all));
  const from = opts.from, to = opts.to < opts.from ? opts.from : opts.to;
  const wxTo = to >= today ? addDays(today, -1) : to; // whole days of weather only
  const eng = new Engine(wx, d.settings, today);
  const dates = jobDates(all, wx, localNow(''));
  const cycleOf = (dd, id) => cycleOnCard(eng.cycle(dd), dates, id);
  const dues = duesOnCard(eng.activeDues(d), dates);
  const inR = e => e.date >= from && e.date <= to;
  const zones = zoneList(all);
  const split = multiAll && zid === ALL_ZONES;
  const zoneSets = split ? zones.map((z, i) => ({ z, color: ZONE_COLORS[i % ZONE_COLORS.length], d: forZone(all, z) })) : null;
  const zoneColor = id => { const i = zones.findIndex(z => z.id === id); return i < 0 ? null : ZONE_COLORS[i % ZONE_COLORS.length]; };
  const areaCell = id => (!multiAll ? null : id === ALL_ZONES ? { s: 'All areas', ring: true } : { s: zoneName(all, id), dot: zoneColor(id) });
  const area = zid === ALL_ZONES ? totalArea(all) : areaFor(all, zid);
  // A log's share of the area in the report (All areas: a zone's entry covers part of the lawn).
  const share = e => (split && isRemovedZone(all, e.zoneId ?? 0) ? 0 : split ? areaFor(all, e.zoneId ?? 0) / totalArea(all) : 1);

  const primo = d.primo.filter(inR).sort((a, b) => a.date.localeCompare(b.date));
  const mows = d.mows.filter(inR).sort((a, b) => a.date.localeCompare(b.date));
  const inputs = d.inputs.filter(inR).sort((a, b) => a.date.localeCompare(b.date));
  const water = d.water.filter(inR).sort((a, b) => a.date.localeCompare(b.date));

  const works = (d.works || []).filter(w => w.done && inR(w)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));
  // weather
  const days = wxTo >= from ? eng.range(from, wxTo) : [];
  const actual = days.filter(v => v.src !== 'NORMAL' && v.tMax != null);
  const W = {
    days, n: days.length, actual: actual.length,
    gdd: sum(actual, v => v.gdd), rain: sum(actual, v => v.rain), et0: sum(actual, v => v.et0), et0Days: actual.filter(v => v.et0 != null).length,
    avgMax: avg(actual, v => v.tMax), avgMin: avg(actual, v => v.tMin),
    hottest: actual.reduce((b, v) => (!b || v.tMax > b.tMax ? v : b), null),
    hot: actual.filter(v => v.tMax >= 35).length,
  };
  const normals = actual.map(v => eng.normalDay(v.date)).filter(Boolean);
  W.nGdd = normals.length === actual.length && normals.length ? sum(normals, v => v.gdd) : null;
  W.nRain = normals.length === actual.length && normals.length ? sum(normals, v => v.rain) : null;
  let LY = null;
  if (opts.compare && actual.length) {
    const ld = eng.range(lastYear(from), lastYear(wxTo)).filter(v => v.src !== 'NORMAL' && v.tMax != null);
    const lf = lastYear(from), lt = lastYear(to), inL = e => e.date >= lf && e.date <= lt;
    if (ld.length >= actual.length * 0.9) LY = { gdd: sum(ld, v => v.gdd), rain: sum(ld, v => v.rain), avgMax: avg(ld, v => v.tMax),
      primo: d.primo.filter(inL).length, mows: new Set(d.mows.filter(inL).map(m => m.date)).size };
  }

  // PGR intervals: the previous application on the same zone (or a whole-lawn one)
  const pgrRows = primo.map(p => {
    const z = p.zoneId ?? ALL_ZONES;
    const prev = latest(d.primo.filter(x => x.date < p.date && (z === ALL_ZONES || (x.zoneId ?? ALL_ZONES) === ALL_ZONES || x.zoneId === z)));
    const zs = z !== ALL_ZONES && split ? forZone(all, zones.find(x => x.id === z) || zones[0]).settings : d.settings;
    const e = eng.forSettings(zs);
    return { p, prevDays: prev ? daysBetween(prev.date, p.date) : null, prevGdd: prev ? e.gddBetween(prev.date, addDays(p.date, -1)) : null };
  });
  const gaps = pgrRows.map(r => r.prevGdd).filter(x => x != null);

  // nitrogen (kg N / 100 m² of the area in the report)
  const nOf = (list, sh) => sum(list, e => (nPer100(e, entryArea(all, e)) || 0) * sh(e));
  const nApplied = nOf(inputs, share);
  const nTarget = d.settings.nTargetKgPer100m2 > 0 ? d.settings.nTargetKgPer100m2 : DEFAULT_N_TARGET;
  const nMissing = inputs.filter(e => ['FERT_GRANULAR', 'FERT_LIQUID'].includes(categoryOf(e.category).name) && nPer100(e, 100) == null).length;

  // mowing
  // Several zones mowed on one day are one mow; the days between are counted for each zone.
  const mowStats = (list, sets = [list]) => {
    const gapsM = mowGaps(sets);
    return { n: new Set(list.map(m => m.date)).size, height: avg(list, m => m.heightMm), gap: gapsM.length ? gapsM.reduce((a, b) => a + b, 0) / gapsM.length : null,
      clip: list.length ? list.filter(m => m.clippingsCollected).length / list.length : null };
  };
  const M_ = mowStats(mows, zoneSets ? zoneSets.map(s => s.d.mows.filter(inR)) : undefined);

  // irrigation
  const irrMm = sum(water, e => e.mm * share(e));
  const irrKl = sum(water, e => e.mm * entryArea(all, e)) / 1000;

  // costs
  const costRows = []; let unpriced = 0;
  inputs.forEach(e => {
    const p = e.productId ? (all.products.find(x => x.id === e.productId) || library.find(x => String(x.id) === String(e.productId))) : null;
    const c = inputCost(e, p, entryArea(all, e));
    if (c == null) unpriced++; else costRows.push({ group: COST_GROUP[categoryOf(e.category).name] || 'Other', cost: c });
  });
  if (d.settings.primoPricePerL > 0) primo.forEach(p => costRows.push({ group: 'PGR', cost: p.rateMlPer100m2 * p.areaM2 / 100 / 1000 * d.settings.primoPricePerL }));
  else if (primo.length) unpriced += primo.length;
  const costTotal = sum(costRows, r => r.cost);
  const inputCostOf = e => { const p = e.productId ? (all.products.find(x => x.id === e.productId) || library.find(x => String(x.id) === String(e.productId))) : null; return inputCost(e, p, entryArea(all, e)); };

  // per-zone breakdown
  const perZone = split && opts.breakdown ? zoneSets.map(s => {
    const zd = s.d, own = e => inR(e);
    const zi = zd.inputs.filter(own), zm = zd.mows.filter(own).sort((a, b) => a.date.localeCompare(b.date)), zw = zd.water.filter(own);
    // An all-areas run is shared by size, in the lawn as it was watered.
    const kl = e => e.mm * ((e.zoneId ?? ALL_ZONES) === ALL_ZONES ? entryArea(all, e) * s.z.areaM2 / totalArea(all) : entryArea(all, e)) / 1000;
    return { ...s, n: nOf(zi, () => 1), mow: mowStats(zm), irrMm: sum(zw, e => e.mm), irrRuns: zw.length, irrKl: sum(zw, kl) };
  }) : null;

  return { all, d, eng, opts, from, to, wxTo, today, zid, zoneId: zid === ALL_ZONES ? currentZone(all).id : zid, cycleOf, dues, split, zoneSets, areaCell, zoneColor, area, primo, mows, inputs, water, works, W, LY,
    pgrRows, gaps, nApplied, nTarget, nMissing, M: M_, irrMm, irrKl, costRows, costTotal, unpriced, inputCostOf, perZone, share };
}

// ---------------- sections ----------------
function summary(doc, R, on) {
  const { W, LY } = R, t = [];
  const vs = (cur, ly, nrm) => (LY && ly ? { d: `${pct((cur / ly - 1) * 100)} vs last year`, dc: cur >= ly ? C.up : C.red }
    : nrm ? { d: `${pct((cur / nrm - 1) * 100)} vs 10-yr normal`, dc: cur >= nrm ? C.up : C.red } : {});
  if (on.pgr) t.push({ v: String(R.primo.length), l: 'PGR applications', d: R.gaps.length ? `Avg ${num(R.gaps.reduce((a, b) => a + b, 0) / R.gaps.length, 0)} GDD apart` : null, dc: C.up });
  if (on.weather && W.actual) t.push({ v: num(W.gdd, 0), l: `GDD (base ${num(R.d.settings.baseTempC)}°C)`, ...vs(W.gdd, LY && LY.gdd, W.nGdd) });
  if (on.nitrogen) t.push({ v: kg(R.nApplied), unit: 'kg N', l: 'N per 100 m²', d: `${num(R.nApplied / R.nTarget * 100, 0)}% of ${num(R.nTarget)} kg yearly target` });
  if (on.mowing) t.push({ v: String(R.M.n), l: R.M.gap != null ? `Mows · avg ${num(R.M.gap, 1)} days apart` : 'Mows', d: R.M.height != null ? `${num(R.M.height, 0)} mm average height` : null });
  if (on.weather && W.actual) t.push({ v: num(W.rain, 0), unit: 'mm', l: 'Rainfall', ...vs(W.rain, LY && LY.rain, W.nRain) });
  if (on.water) t.push({ v: num(R.irrMm, 0), unit: 'mm', l: `Irrigation · ${R.water.length} run${R.water.length === 1 ? '' : 's'}`, d: R.irrKl > 0 ? `About ${num(R.irrKl, R.irrKl < 10 ? 1 : 0)} kL over ${num(R.area, 0)} m²` : null });
  if (on.weather && W.actual) t.push({ v: `${num(W.avgMax, 1)}°`, l: 'Average max temp', d: W.hottest ? `Hottest ${num(W.hottest.tMax, 1)}° on ${fmt.dmy(W.hottest.date)}` : null });
  if (on.costs) t.push({ v: money(R.costTotal), l: 'Products used', d: R.area > 0 && R.costTotal > 0 ? `${money(R.costTotal / R.area)} per m²` : R.unpriced ? 'Add prices in Products' : null });
  kpis(doc, t);
  highlights(doc, highlightText(R, on));
}

function highlightText(R, on) {
  const { W, LY } = R, s = R.d.settings, out = [];
  if (on.pgr && R.gaps.length) {
    const lo = Math.min(...R.gaps), hi = Math.max(...R.gaps);
    out.push(R.gaps.length === 1 ? `The PGR was reapplied ${num(lo, 0)} GDD after the previous spray (the model reapplies at ${num(s.reapplyGdd)} GDD).`
      : `PGR reapplications came ${num(lo, 0)}–${num(hi, 0)} GDD apart (the model reapplies at ${num(s.reapplyGdd)} GDD).`);
  }
  if (on.weather && W.actual) {
    const ref = LY ? LY.gdd : W.nGdd, refName = LY ? 'the same dates last year' : 'the 10-year normal';
    let t = ref ? `GDD ran ${num(Math.abs(W.gdd / ref - 1) * 100, 0)}% ${W.gdd >= ref ? 'above' : 'below'} ${refName}` : `${num(W.gdd, 0)} GDD built up`;
    if (W.hot) t += `, with ${W.hot} day${W.hot === 1 ? '' : 's'} of 35°C or more`;
    out.push(`${t}.`);
  }
  if (on.water && W.et0Days > W.actual * 0.8 && W.et0 > 0) {
    const cover = (W.rain + R.irrMm) / W.et0 * 100;
    out.push(`Rain and irrigation covered ${num(cover, 0)}% of evaporation (ET0)${cover < 60 ? ', so the lawn was likely short of water' : cover > 120 ? ', so water was plentiful' : ''}.`);
  }
  if (on.nitrogen && R.nApplied > 0) out.push(`${kg(R.nApplied)} kg N per 100 m² went on, ${num(R.nApplied / R.nTarget * 100, 0)}% of the ${num(R.nTarget)} kg yearly target.`);
  if ((on.upcoming || on.pgr) && !R.split) {
    const c = R.cycleOf(R.d, R.zoneId);
    if (c.last && c.predicted && c.predicted >= R.today) out.push(`Next PGR is due about ${fmt.pretty(c.predicted)} (${num(c.gddSince, 0)} of ${num(c.threshold)} GDD now).`);
  }
  return out.slice(0, 5);
}

function pgrSection(doc, R, charts) {
  doc.heading('PGR program');
  if (!R.primo.length) { doc.para('No PGR applications logged in these dates.'); return; }
  if (charts && R.W.n > 1) {
    const sets = R.split ? R.zoneSets.map(z => ({ color: z.color, d: z.d })) : [{ color: C.green, d: R.d }];
    const series = [];
    sets.forEach((st, i) => {
      const h = R.eng.history(st.d, R.from, R.wxTo).map(x => x[1]), name = R.split ? R.zoneSets[i].z.name : null;
      const same = series.find(x => x.thr === st.d.settings.reapplyGdd && x.h.every((v, k) => v === h[k]));
      if (same) { same.names.push(name); return; } // zones with the same history share one line
      series.push({ color: st.color, h, names: [name], thr: st.d.settings.reapplyGdd, apps: st.d.primo.filter(p => p.date >= R.from && p.date <= R.wxTo).map(p => daysBetween(R.from, p.date)) });
    });
    const top = niceMax(Math.max(...series.map(s => s.thr), ...series.flatMap(s => s.h.filter(v => v != null))) * 1.08);
    const f = frame(doc, 130, R.W.n, R.from, top, [0, top / 2, top].map(Math.round), v => num(v, 0));
    [...new Set(series.map(s => s.thr))].forEach(thr => {
      doc.line(f.x0, f.Y(thr), f.x1, f.Y(thr), { color: C.thresh, lw: 0.8, dash: [3, 2] });
      doc.text(f.x1, f.Y(thr) - 3, `Reapply at ${num(thr)} GDD`, { size: 6.8, color: C.thresh, anchor: 'end' });
    });
    series.forEach(s => {
      let seg = [];
      s.h.forEach((v, i) => {
        if (v == null) { doc.poly(seg, { color: s.color, lw: 1.4 }); seg = []; return; }
        if (s.apps.includes(i) && seg.length) { seg.push([f.X(i), f.Y(0)]); doc.poly(seg, { color: s.color, lw: 1.4 }); seg = [[f.X(i), f.Y(0)]]; }
        seg.push([f.X(i), f.Y(Math.min(v, top))]);
      });
      doc.poly(seg, { color: s.color, lw: 1.4 });
      s.apps.forEach(i => doc.circle(f.X(i), f.Y(0), 2.6, { fill: s.color }));
    });
    f.done();
    legend(doc, R.split ? series.map(x => [x.color, x.names.join(', '), true]) : [[C.green, 'GDD since last PGR', true], [C.thresh, 'Reapply threshold', true], [C.green, 'Application']]);
  }
  const cols = [{ h: 'Date', w: 82 }, ...(R.areaCell(0) ? [{ h: 'Area', w: 82 }] : []), { h: 'Rate (mL/100 m²)', w: 80, right: true }, { h: 'Product used', w: 74, right: true },
    { h: 'Days since last', w: 70, right: true }, { h: 'GDD since last', w: 0, right: true }];
  table(doc, cols, R.pgrRows.map(({ p, prevDays, prevGdd }) => [fmt.pretty(p.date), ...(R.areaCell(0) ? [R.areaCell(p.zoneId ?? 0)] : []),
    num(p.rateMlPer100m2), `${num(p.rateMlPer100m2 * p.areaM2 / 100, 1)} mL`, prevDays ?? '–', prevGdd != null ? num(prevGdd, 0) : '–']));
}

function inputsSection(doc, R) {
  doc.heading('Inputs');
  if (!R.inputs.length) { doc.para('No inputs logged in these dates.'); return; }
  const ac = !!R.areaCell(0);
  const cols = [{ h: 'Date', w: 44 }, ...(ac ? [{ h: 'Area', w: 70 }] : []), { h: 'Product', w: 0 }, { h: 'Type', w: 86 }, { h: 'Rate', w: 62, right: true },
    { h: 'kg N/100 m²', w: 50, right: true }, { h: 'Cost', w: 42, right: true }];
  let nT = 0, cT = 0;
  const rows = R.inputs.map(e => {
    const n = nPer100(e, entryArea(R.all, e)), c = R.inputCostOf(e);
    nT += (n || 0) * R.share(e); cT += c || 0;
    return [fmt.dmy(e.date), ...(ac ? [R.areaCell(e.zoneId ?? 0)] : []), { s: e.product || '–', bold: true }, SHORT_CAT[categoryOf(e.category).name] || categoryOf(e.category).label,
      `${num(e.rate, 3)} ${e.rateUnit}`, n != null ? kg(n) : '–', c != null ? money(c) : '–'];
  });
  table(doc, cols, rows, { total: [`${R.inputs.length} application${R.inputs.length === 1 ? '' : 's'}`, ...(ac ? [''] : []), '', '', '', kg(nT), cT ? money(cT) : '–'] });
}

function nitrogenSection(doc, R) {
  doc.heading('Nitrogen budget', 60);
  const rows = R.perZone ? R.perZone.map(z => [z.z.name, z.color, z.n]) : [[R.zid === ALL_ZONES ? 'Lawn' : zoneName(R.all, R.zid), C.green, R.nApplied]];
  if (R.perZone) rows.push(['Whole lawn', C.green, R.nApplied]);
  rows.forEach(([name, color, v]) => {
    doc.ensure(16);
    doc.text(M, doc.y + 8, name, { size: 8.5, bold: name === 'Whole lawn' });
    const bx = M + 90, bw = CW - 90 - 120;
    doc.rect(bx, doc.y + 2, bw, 7, { fill: C.track, r: 3.5 });
    doc.rect(bx, doc.y + 2, Math.max(7, bw * Math.min(1, v / R.nTarget)), 7, { fill: color, r: 3.5 });
    doc.text(PW - M, doc.y + 8, `${kg(v)} kg · ${num(v / R.nTarget * 100, 0)}%`, { size: 8.5, anchor: 'end', bold: name === 'Whole lawn' });
    doc.y += 15;
  });
  doc.para(`kg of nitrogen per 100 m² applied in these dates, against a ${num(R.nTarget)} kg yearly target${R.d.settings.nTargetKgPer100m2 > 0 ? '' : ' (Lawn Solutions TifTuf maximum, change it in Settings)'}.`
    + (R.split ? ' The whole-lawn figure weights each area by its size.' : '') + (R.nMissing ? ` ${R.nMissing} fertiliser entr${R.nMissing === 1 ? 'y has' : 'ies have'} no NPK and aren't counted.` : ''));
}

function mowingSection(doc, R) {
  doc.heading('Mowing');
  if (!R.mows.length) { doc.para('No mows logged in these dates.'); return; }
  const row = (name, s, cell) => [cell || name, String(s.n), s.height != null ? `${num(s.height, 0)} mm` : '–', s.gap != null ? num(s.gap, 1) : '–', s.clip != null ? `${num(s.clip * 100, 0)}%` : '–'];
  const cols = [{ h: 'Area', w: 0 }, { h: 'Mows', w: 60, right: true }, { h: 'Avg height', w: 80, right: true }, { h: 'Avg days apart', w: 90, right: true }, { h: 'Clippings collected', w: 100, right: true }];
  if (R.perZone) table(doc, cols, R.perZone.filter(z => z.mow.n).map(z => row(z.z.name, z.mow, { s: z.z.name, dot: z.color })), { total: row('All areas', R.M) });
  else table(doc, cols, [row(R.zid === ALL_ZONES ? 'Lawn' : zoneName(R.all, R.zid), R.M)]);
  const hs = R.mows.map(m => m.heightMm);
  if (Math.min(...hs) !== Math.max(...hs)) doc.para(`Height of cut ranged from ${num(Math.min(...hs))} to ${num(Math.max(...hs))} mm.`);
}

/** Zones of a job as an area cell. */
const workArea1 = (R, w) => (w.zones && w.zones.length ? { s: w.zones.map(z => zoneName(R.all, z)).join(', ') } : R.areaCell(planZoneIds(w)[0]));
function workSection(doc, R) {
  if (!R.works.length) return; // most reports have none
  doc.heading('Lawn work', 60);
  const ac = !!R.areaCell(0);
  table(doc, [{ h: 'Date', w: 70 }, { h: 'Job', w: 100 }, ...(ac ? [{ h: 'Area', w: 110 }] : []), { h: 'Details', w: 0 }],
    R.works.map(w => [fmt.pretty(w.date), { s: workJob(w.job).label, bold: true }, ...(ac ? [workArea1(R, w)] : []), [w.group ? 'Renovation' : '', workText(R.all, w)].filter(Boolean).join(' · ') || '–']));
}

function weatherSection(doc, R, charts) {
  const { W } = R;
  doc.heading('Weather');
  if (!W.actual) { doc.para('No weather history for these dates yet.'); return; }
  if (charts && W.n > 1) {
    const hi = Math.max(...W.days.map(v => v.tMax ?? 0)), top = Math.max(40, Math.ceil(hi / 10) * 10);
    const f = frame(doc, 130, W.n, R.from, top, [0, 10, 20, 30, 40].filter(v => v <= top), v => `${v}°`, { right: true });
    const rainTop = Math.max(20, Math.ceil(Math.max(...W.days.map(v => v.rain || 0)) / 10) * 10);
    const rh = (f.y1 - f.y0) * 0.45;
    const ok = W.days.map((v, i) => [v, i]).filter(([v]) => v.tMax != null && v.tMin != null);
    doc.poly([...ok.map(([v, i]) => [f.X(i), f.Y(v.tMax)]), ...ok.reverse().map(([v, i]) => [f.X(i), f.Y(v.tMin)])], { fill: C.band });
    ok.reverse();
    const bw = Math.max(0.8, Math.min(4, (f.x1 - f.x0) / W.n * 0.6));
    W.days.forEach((v, i) => { if (v.rain >= 0.2) { const h = Math.min(1, v.rain / rainTop) * rh; doc.rect(f.X(i) - bw / 2, f.y1 - h, bw, h, { fill: C.rain }); } });
    doc.poly(ok.map(([v, i]) => [f.X(i), f.Y(v.tMax)]), { color: C.hot, lw: 1 });
    doc.poly(ok.map(([v, i]) => [f.X(i), f.Y(v.tMin)]), { color: C.cold, lw: 1 });
    doc.text(f.x1 + 4, f.y1 - rh + 3, `${rainTop} mm`, { size: 6.8, color: C.rain });
    f.done();
    legend(doc, [[C.hot, 'Max °C', true], [C.cold, 'Min °C', true], [C.rain, 'Rain (mm)']]);
  }
  const months = []; W.days.forEach(v => { const k = v.date.slice(0, 7); let m = months[months.length - 1]; if (!m || m.k !== k) months.push(m = { k, v: [] }); m.v.push(v); });
  const rows = months.map(({ k, v }) => {
    const a = v.filter(x => x.src !== 'NORMAL' && x.tMax != null), nr = a.map(x => R.eng.normalDay(x.date)).filter(Boolean);
    const rain = sum(a, x => x.rain), gdd = sum(a, x => x.gdd), nRain = nr.length === a.length && a.length ? sum(nr, x => x.rain) : null, nG = nr.length === a.length && a.length ? sum(nr, x => x.gdd) : null;
    const soil = avg(a, x => x.soil);
    const partial = v.length < new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7), 0)).getUTCDate();
    return [fmt.monthYear(k) + (partial ? ` (${v.length} d)` : ''), `${num(avg(a, x => x.tMax), 1)}°`, `${num(avg(a, x => x.tMin), 1)}°`, String(a.filter(x => x.tMax >= 35).length),
      `${num(rain, 0)} mm`, nRain != null ? { s: `${rain - nRain >= 0 ? '+' : '−'}${num(Math.abs(rain - nRain), 0)}`, color: rain >= nRain ? C.up : C.red } : '–',
      num(gdd, 0), nG ? { s: pct((gdd / nG - 1) * 100), color: gdd >= nG ? C.up : C.red } : '–', soil != null ? `${num(soil, 1)}°` : '–'];
  });
  table(doc, [{ h: 'Month', w: 0 }, { h: 'Avg max', w: 48, right: true }, { h: 'Avg min', w: 48, right: true }, { h: 'Days 35°+', w: 46, right: true }, { h: 'Rain', w: 50, right: true },
    { h: 'vs normal', w: 48, right: true }, { h: 'GDD', w: 40, right: true }, { h: 'vs normal', w: 48, right: true }, { h: 'Soil 6 cm', w: 48, right: true }], rows);
  if (R.LY) doc.para(`Same dates last year: ${num(R.LY.gdd, 0)} GDD, ${num(R.LY.rain, 0)} mm rain, average max ${num(R.LY.avgMax, 1)}°C, ${R.LY.primo} PGR applications and ${R.LY.mows} mows.`);
  if (R.to >= R.today) doc.para('Weather covers whole days up to yesterday. Soil temperature is only kept for the last 3 months.');
}

function waterSection(doc, R, charts) {
  const { W } = R;
  doc.heading('Irrigation & water balance');
  const irrByDay = new Map(); R.water.forEach(e => irrByDay.set(e.date, (irrByDay.get(e.date) || 0) + e.mm * R.share(e)));
  if (charts && W.n > 6) {
    const weeks = []; for (let i = 0; i < W.n; i += 7) { const s = W.days.slice(i, i + 7); weeks.push({ i, rain: sum(s, v => v.rain), irr: sum(s, v => irrByDay.get(v.date)), et: sum(s, v => v.et0), n: s.length }); }
    const top = niceMax(Math.max(10, ...weeks.map(w => Math.max(w.rain + w.irr, w.et))) * 1.1);
    const f = frame(doc, 120, W.n, R.from, top, [0, top / 2, top].map(Math.round), v => num(v, 0));
    const bw = (f.x1 - f.x0) / W.n * 7 * 0.6;
    weeks.forEach(w => {
      const x = f.X(Math.min(W.n - 1, w.i + (w.n - 1) / 2)) - bw / 2;
      if (w.rain > 0) doc.rect(x, f.Y(w.rain), bw, f.y1 - f.Y(w.rain), { fill: C.rain });
      if (w.irr > 0) doc.rect(x, f.Y(w.rain + w.irr), bw, f.Y(w.rain) - f.Y(w.rain + w.irr), { fill: C.irr });
    });
    doc.poly(weeks.map(w => [f.X(Math.min(W.n - 1, w.i + (w.n - 1) / 2)), f.Y(w.et)]), { color: C.et, lw: 1.6 });
    f.done();
    legend(doc, [[C.rain, 'Rain (mm/week)'], [C.irr, 'Irrigation'], [C.et, 'Evaporation (ET0)', true]]);
  }
  const bal = W.rain + R.irrMm - W.et0;
  kpis(doc, [{ v: num(W.rain, 0), unit: 'mm', l: 'Rain' }, { v: num(R.irrMm, 0), unit: 'mm', l: `Irrigation (${R.water.length} run${R.water.length === 1 ? '' : 's'})` },
    { v: num(W.et0, 0), unit: 'mm', l: 'Evaporation (ET0)' }, { v: `${bal >= 0 ? '+' : '−'}${num(Math.abs(bal), 0)}`, unit: 'mm', l: bal >= 0 ? 'Water surplus' : 'Water deficit', dc: bal >= 0 ? C.up : C.red }]);
  if (R.perZone) table(doc, [{ h: 'Area', w: 0 }, { h: 'Runs', w: 60, right: true }, { h: 'Irrigation', w: 80, right: true }, { h: 'Water used', w: 90, right: true }],
    R.perZone.map(z => [{ s: z.z.name, dot: z.color }, String(z.irrRuns), `${num(z.irrMm, 0)} mm`, `${num(z.irrKl, 1)} kL`]), { total: ['Whole lawn (weighted by area)', String(R.water.length), `${num(R.irrMm, 0)} mm`, `${num(R.irrKl, 1)} kL`] });
  doc.para(`Warm-season grass needs about 60–70% of ET0 to stay green (cool-season about 80%). ET0 is the evaporation from a reference lawn, from Open-Meteo.${R.split ? ' All-areas irrigation is weighted by each area\'s size.' : ''}`);
}

function sprayLog(R) {
  const rows = R.primo.map(p => ({ date: p.date, product: 'PGR', zone: p.zoneId ?? 0, rate: `${num(p.rateMlPer100m2)} mL/100 m²` }));
  R.inputs.filter(e => e.form === InputForm.LIQUID).forEach(e => rows.push({ date: e.date, product: e.product, zone: e.zoneId ?? 0, rate: `${num(e.rate, 3)} ${e.rateUnit}` }));
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}
function spraySection(doc, R) {
  doc.heading('Spray record');
  const list = sprayLog(R);
  if (!list.length) { doc.para('No PGR or liquid applications logged in these dates.'); return; }
  const ac = !!R.areaCell(0);
  table(doc, [{ h: 'Date', w: 72 }, { h: 'Product', w: 0 }, ...(ac ? [{ h: 'Area', w: 70 }] : []), { h: 'Rate', w: 78, right: true }, { h: 'Max wind', w: 62, right: true },
    { h: 'Temp', w: 52, right: true }, { h: 'Rain day + next', w: 58, right: true }], list.map(s => {
    const w = R.eng.byDate.get(s.date), n = R.eng.byDate.get(addDays(s.date, 1));
    const rain = w && w.rain != null ? (w.rain || 0) + ((n && n.rain) || 0) : null;
    return [fmt.pretty(s.date), { s: s.product, bold: true }, ...(ac ? [R.areaCell(s.zone)] : []), s.rate, w && w.wind != null ? `${num(w.wind, 0)} km/h ${compass(w.windDir)}` : '–',
      w && w.tMax != null ? `${num(w.tMin, 0)}–${num(w.tMax, 0)}°` : '–', rain != null ? `${num(rain, 0)} mm` : '–'];
  }));
  doc.para('Daily weather for each spray date from Open-Meteo: maximum wind at 10 m, low and high temperature, and rain on the day and the day after. Logs don\'t record the time of day, so check your own notes for exact conditions.');
}

function costsSection(doc, R) {
  doc.heading('Costs', 60);
  if (!R.costRows.length) { doc.para('No costs yet. Add a price and pack size to your products (and the PGR price in Settings) to see spend here.'); return; }
  const g = new Map(); R.costRows.forEach(r => g.set(r.group, (g.get(r.group) || 0) + r.cost));
  const rows = [...g.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, money(v), `${num(v / R.costTotal * 100, 0)}%`]);
  table(doc, [{ h: 'Group', w: 0 }, { h: 'Spend', w: 90, right: true }, { h: 'Share', w: 90, right: true }], rows, { total: ['Total', money(R.costTotal), R.area > 0 ? `${money(R.costTotal / R.area)}/m²` : ''] });
  if (R.unpriced) doc.para(`${R.unpriced} entr${R.unpriced === 1 ? 'y has' : 'ies have'} no price and aren't counted.`);
}

function photoList(R) {
  const out = [];
  const add = (list, label) => list.forEach(e => (e.photos || []).forEach(name => out.push({ name, date: e.date, zone: e.zoneId ?? 0, label: label(e) })));
  add(R.primo, () => 'PGR'); add(R.mows, m => `Mowed ${num(m.heightMm)} mm`); add(R.inputs, e => e.product); add(R.water, w => `Irrigation ${num(w.mm)} mm`); add(R.works, w => workJob(w.job).label);
  out.sort((a, b) => a.date.localeCompare(b.date));
  if (out.length <= 6) return out;
  return [0, 1, 2, 3, 4, 5].map(i => out[Math.round(i * (out.length - 1) / 5)]);
}
function photosSection(doc, R, photos) {
  doc.heading('Photos', 140);
  const list = photos.filter(p => p.img);
  if (!list.length) { doc.para('No photos on entries in these dates.'); return; }
  const g = 8, w = (CW - 2 * g) / 3, h = w * 0.72;
  for (let i = 0; i < list.length; i += 3) {
    doc.ensure(h + 30);
    list.slice(i, i + 3).forEach((p, k) => {
      const x = M + k * (w + g);
      doc.image(x, doc.y, w, h, p.img, 6);
      const cap = [fmt.dmy(p.date), multiZone(R.all) ? zoneName(R.all, p.zone).replace('All zones', 'All areas') : null, p.label].filter(Boolean).join(' · ');
      wrap(cap, w - 4, 7.5).slice(0, 2).forEach((l, j) => doc.text(x + 2, doc.y + h + 11 + j * 9.5, l, { size: 7.5, color: C.muted }));
    });
    doc.y += h + 30;
  }
}

function upcomingSection(doc, R) {
  doc.heading('Coming up', 60);
  const rows = [];
  const sets = R.split ? R.zoneSets.map(z => ({ d: z.d, id: z.z.id, cell: { s: z.z.name, dot: z.color } })) : [{ d: R.d, id: R.zoneId, cell: R.areaCell(R.zid) }];
  sets.forEach(st => {
    const c = R.cycleOf(st.d, st.id);
    if (c.last && c.predicted) rows.push({ date: c.predicted, cells: [c.predicted <= R.today ? 'Now' : `~${fmt.pretty(c.predicted)}`, { s: 'PGR', bold: true }, st.cell, `${num(c.gddSince, 0)} of ${num(c.threshold)} GDD since ${fmt.dmy(c.last.date)}`] });
  });
  R.dues.slice(0, 8).forEach(du => rows.push({ date: du.date || '9', cells: [du.date ? ((du.date === R.today && du.was < R.today) || du.date < R.today ? 'Overdue' : fmt.pretty(du.date)) : '–', du.entry.product, R.areaCell(du.entry.zoneId ?? 0), du.basis] }));
  if (!rows.length) { doc.para('Nothing due. Log a PGR application or turn on reminders for your inputs.'); return; }
  rows.sort((a, b) => a.date.localeCompare(b.date));
  const ac = !!R.areaCell(0);
  table(doc, [{ h: 'Due', w: 78 }, { h: 'What', w: 130 }, ...(ac ? [{ h: 'Area', w: 80 }] : []), { h: 'Why', w: 0 }], rows.map(r => (ac ? r.cells : r.cells.filter((_, i) => i !== 2))));
  doc.para(`As of ${fmt.pretty(R.today)}, from the forecast and climate averages.`);
}

function notesSection(doc, R) {
  doc.heading('Notes from logs', 50);
  const rows = [];
  R.primo.forEach(e => e.notes && rows.push([e.date, 'PGR', e.zoneId, e.notes]));
  R.mows.forEach(e => e.notes && rows.push([e.date, 'Mow', e.zoneId, e.notes]));
  R.inputs.forEach(e => e.notes && rows.push([e.date, e.product, e.zoneId, e.notes]));
  R.water.forEach(e => e.notes && rows.push([e.date, 'Irrigation', e.zoneId, e.notes]));
  R.works.forEach(w => w.notes && rows.push([w.date, workJob(w.job).label, w.zoneId, w.notes]));
  if (!rows.length) { doc.para('No notes on entries in these dates.'); return; }
  rows.sort((a, b) => a[0].localeCompare(b[0]));
  const ac = !!R.areaCell(0);
  table(doc, [{ h: 'Date', w: 50 }, { h: 'Entry', w: 110 }, ...(ac ? [{ h: 'Area', w: 78 }] : []), { h: 'Note', w: 0 }],
    rows.map(([d, w, z, n]) => [fmt.dmy(d), w, ...(ac ? [R.areaCell(z ?? 0)] : []), n]));
}

/** Lays the report out. assets: { logo, photos: [{ ...photoList item, img }] }. */
export function layoutReport(R, assets = {}) {
  const o = R.opts, on = o.sections, s = R.all.settings;
  const zoneLabel = R.zid === ALL_ZONES ? (multiZone(R.all) ? `${zoneList(R.all).length} areas` : grassName(R.d.settings)) : zoneName(R.all, R.zid);
  const rangeText = `${fmt.dmy(R.from)} ${R.from.slice(0, 4) !== R.to.slice(0, 4) ? R.from.slice(0, 4) + ' ' : ''}– ${fmt.dmy(R.to)} ${R.to.slice(0, 4)}`;
  const metaLines = [`${rangeText} (${daysBetween(R.from, R.to) + 1} days)`, `${s.locationName} · ${zoneLabel} · ${num(R.area, 0)} m²`,
    [o.preparedBy && `Prepared by ${o.preparedBy}`, o.preparedFor && `for ${o.preparedFor}`, fmt.dmy(R.today) + ' ' + R.today.slice(0, 4)].filter(Boolean).join(' · ')];
  const doc = new Doc({ title: (o.title || 'Lawn report').trim(), metaLines, rangeText, logo: assets.logo });
  const charts = o.layout === 'detailed';
  if (on.summary || o.layout === 'onepage') summary(doc, R, on);
  if (o.layout === 'onepage') { if (on.upcoming) upcomingSection(doc, R); return doc.finish(); }
  if (on.pgr) pgrSection(doc, R, charts);
  if (on.inputs) inputsSection(doc, R);
  if (on.nitrogen) nitrogenSection(doc, R);
  if (on.mowing) mowingSection(doc, R);
  if (on.work) workSection(doc, R);
  if (on.weather) weatherSection(doc, R, charts);
  if (on.water) waterSection(doc, R, charts);
  if (on.spray) spraySection(doc, R);
  if (on.costs) costsSection(doc, R);
  if (on.photos) photosSection(doc, R, assets.photos || []);
  if (on.upcoming) upcomingSection(doc, R);
  if (on.notes) notesSection(doc, R);
  return doc.finish();
}
export { photoList };

// ---------------- PDF writer ----------------
const f2 = v => (Math.round(v * 100) / 100).toString();
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(v => f2(v)).join(' '); };
function pdfStr(s) {
  let out = '';
  for (const ch of s) { const c = code(ch); out += c === 40 || c === 41 || c === 92 ? '\\' + ch : c > 126 ? '\\' + c.toString(8) : String.fromCharCode(c); }
  return `(${out})`;
}
const K = 0.5523;
function rrPath(x, y, w, h, r) { // PDF coordinates, y = bottom
  r = Math.min(r, w / 2, h / 2);
  if (!r) return `${f2(x)} ${f2(y)} ${f2(w)} ${f2(h)} re`;
  const k = r * K, X = x + w, Y = y + h;
  return [`${f2(x + r)} ${f2(y)} m`, `${f2(X - r)} ${f2(y)} l`, `${f2(X - r + k)} ${f2(y)} ${f2(X)} ${f2(y + r - k)} ${f2(X)} ${f2(y + r)} c`, `${f2(X)} ${f2(Y - r)} l`,
    `${f2(X)} ${f2(Y - r + k)} ${f2(X - r + k)} ${f2(Y)} ${f2(X - r)} ${f2(Y)} c`, `${f2(x + r)} ${f2(Y)} l`, `${f2(x + r - k)} ${f2(Y)} ${f2(x)} ${f2(Y - r + k)} ${f2(x)} ${f2(Y - r)} c`,
    `${f2(x)} ${f2(y + r)} l`, `${f2(x)} ${f2(y + r - k)} ${f2(x + r - k)} ${f2(y)} ${f2(x + r)} ${f2(y)} c`, 'h'].join(' ');
}
const circlePath = (x, y, r) => { const k = r * K; return `${f2(x + r)} ${f2(y)} m ${f2(x + r)} ${f2(y + k)} ${f2(x + k)} ${f2(y + r)} ${f2(x)} ${f2(y + r)} c ${f2(x - k)} ${f2(y + r)} ${f2(x - r)} ${f2(y + k)} ${f2(x - r)} ${f2(y)} c ${f2(x - r)} ${f2(y - k)} ${f2(x - k)} ${f2(y - r)} ${f2(x)} ${f2(y - r)} c ${f2(x + k)} ${f2(y - r)} ${f2(x + r)} ${f2(y - k)} ${f2(x + r)} ${f2(y)} c h`; };

/** JPEG size from its SOF header. */
export function jpegSize(bytes) {
  let i = 2;
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) { i++; continue; }
    const m = bytes[i + 1], len = (bytes[i + 2] << 8) | bytes[i + 3];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: (bytes[i + 5] << 8) | bytes[i + 6], w: (bytes[i + 7] << 8) | bytes[i + 8], comps: bytes[i + 9] };
    i += 2 + len;
  }
  return null;
}

export function toPdf(doc) {
  const enc = new TextEncoder(), chunks = [], offsets = [];
  let len = 0;
  const push = b => { const u = typeof b === 'string' ? enc.encode(b) : b; chunks.push(u); len += u.length; };
  const images = []; const imgIdx = new Map();
  doc.pages.forEach(ops => ops.forEach(o => { if (o.t === 'image' && !imgIdx.has(o.img)) { imgIdx.set(o.img, images.length); images.push(o.img); } }));
  const nPages = doc.pages.length, fontObj = 3, imgObj0 = 5, pageObj0 = imgObj0 + images.length;
  const obj = (n, body) => { offsets[n] = len; push(`${n} 0 obj\n`); if (typeof body === 'string') push(body); else body(); push('\nendobj\n'); };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'.replace(/[\u0080-\u00ff]/g, '%'));
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${nPages} /Kids [${doc.pages.map((_, i) => `${pageObj0 + i * 2} 0 R`).join(' ')}] >>`);
  obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  images.forEach((im, i) => obj(imgObj0 + i, () => {
    push(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /${im.comps === 1 ? 'DeviceGray' : im.comps === 4 ? 'DeviceCMYK' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`);
    push(im.bytes); push('\nendstream');
  }));
  const xo = images.map((_, i) => `/Im${i} ${imgObj0 + i} 0 R`).join(' ');
  doc.pages.forEach((ops, pi) => {
    const s = [];
    for (const o of ops) {
      if (o.t === 'text') {
        const w = textWidth(o.s, o.size, o.bold), x = o.anchor === 'end' ? o.x - w : o.anchor === 'middle' ? o.x - w / 2 : o.x;
        s.push(`BT /F${o.bold ? 2 : 1} ${f2(o.size)} Tf ${rgb(o.color)} rg ${f2(x)} ${f2(PH - o.y)} Td ${pdfStr(o.s)} Tj ET`);
      } else if (o.t === 'rect') {
        const p = rrPath(o.x, PH - o.y - o.h, o.w, o.h, o.r);
        if (o.fill && o.stroke) s.push(`${rgb(o.fill)} rg ${rgb(o.stroke)} RG ${f2(o.lw)} w ${p} B`);
        else if (o.fill) s.push(`${rgb(o.fill)} rg ${p} f`);
        else if (o.stroke) s.push(`${rgb(o.stroke)} RG ${f2(o.lw)} w ${p} S`);
      } else if (o.t === 'line') {
        s.push(`${rgb(o.color)} RG ${f2(o.lw)} w ${o.dash ? `[${o.dash.join(' ')}] 0 d ` : ''}${f2(o.x1)} ${f2(PH - o.y1)} m ${f2(o.x2)} ${f2(PH - o.y2)} l S${o.dash ? ' [] 0 d' : ''}`);
      } else if (o.t === 'poly') {
        const p = o.pts.map((q, i) => `${f2(q[0])} ${f2(PH - q[1])} ${i ? 'l' : 'm'}`).join(' ');
        if (o.fill) s.push(`${rgb(o.fill)} rg ${p} h f`); else s.push(`${rgb(o.color)} RG ${f2(o.lw)} w 1 j 1 J ${p} S`);
      } else if (o.t === 'circle') {
        const p = circlePath(o.x, PH - o.y, o.r);
        if (o.fill) s.push(`${rgb(o.fill)} rg ${p} f`); else s.push(`${rgb(o.stroke)} RG ${f2(o.lw)} w ${p} S`);
      } else if (o.t === 'image') {
        const im = o.img, sc = Math.max(o.w / im.w, o.h / im.h), dw = im.w * sc, dh = im.h * sc;
        const dx = o.x - (dw - o.w) / 2, dy = PH - o.y - o.h - (dh - o.h) / 2;
        s.push(`q ${rrPath(o.x, PH - o.y - o.h, o.w, o.h, o.r)} W n ${f2(dw)} 0 0 ${f2(dh)} ${f2(dx)} ${f2(dy)} cm /Im${imgIdx.get(im)} Do Q`);
      }
    }
    const content = s.join('\n');
    obj(pageObj0 + pi * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f2(PW)} ${f2(PH)}] /Contents ${pageObj0 + pi * 2 + 1} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xo ? ` /XObject << ${xo} >>` : ''} >> >>`);
    obj(pageObj0 + pi * 2 + 1, `<< /Length ${enc.encode(content).length} >>\nstream\n${content}\nendstream`);
  });
  const nObj = pageObj0 + nPages * 2, xref = len;
  push(`xref\n0 ${nObj}\n0000000000 65535 f \n`);
  for (let i = 1; i < nObj; i++) push(`${String(offsets[i] || 0).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${nObj} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(len); let p = 0; chunks.forEach(c => { out.set(c, p); p += c.length; });
  return out;
}

// ---------------- SVG preview ----------------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function toSvg(doc, pageIndex) {
  const ops = doc.pages[pageIndex]; let clip = 0;
  const body = ops.map(o => {
    if (o.t === 'text') return `<text x="${f2(o.x)}" y="${f2(o.y)}" font-size="${o.size}" font-weight="${o.bold ? 700 : 400}" fill="${o.color}" text-anchor="${o.anchor}">${esc(o.s)}</text>`;
    if (o.t === 'rect') return `<rect x="${f2(o.x)}" y="${f2(o.y)}" width="${f2(o.w)}" height="${f2(o.h)}" rx="${o.r}" fill="${o.fill || 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.lw}"` : ''}/>`;
    if (o.t === 'line') return `<line x1="${f2(o.x1)}" y1="${f2(o.y1)}" x2="${f2(o.x2)}" y2="${f2(o.y2)}" stroke="${o.color}" stroke-width="${o.lw}"${o.dash ? ` stroke-dasharray="${o.dash.join(' ')}"` : ''}/>`;
    if (o.t === 'poly') return `<polyline points="${o.pts.map(p => `${f2(p[0])},${f2(p[1])}`).join(' ')}" fill="${o.fill || 'none'}"${o.fill ? '' : ` stroke="${o.color}" stroke-width="${o.lw}" stroke-linejoin="round" stroke-linecap="round"`}/>`;
    if (o.t === 'circle') return `<circle cx="${f2(o.x)}" cy="${f2(o.y)}" r="${o.r}" fill="${o.fill || 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.lw}"` : ''}/>`;
    if (o.t === 'image') { const id = `c${pageIndex}_${clip++}`; return `<clipPath id="${id}"><rect x="${f2(o.x)}" y="${f2(o.y)}" width="${f2(o.w)}" height="${f2(o.h)}" rx="${o.r}"/></clipPath><image href="${o.img.url}" x="${f2(o.x)}" y="${f2(o.y)}" width="${f2(o.w)}" height="${f2(o.h)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`; }
    return '';
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f2(PW)} ${f2(PH)}" font-family="Helvetica, Arial, sans-serif"><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
}
