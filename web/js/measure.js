// Full-screen satellite map: tap each corner of a lawn to get its size. The sums are in mapmath.js.
import { html, useState, useEffect, useRef, Icon } from './ui.js';
import { num } from './engine.js';
import { currentPosition, geoSupported } from './geo.js';
import * as M from './mapmath.js';
import { ESRI_KEY } from './config.js';

const NEAR = 24; // finger reach for a corner, in points
const KEEP = 400; // photos held at once, several screens' worth
const AREA = 14; // level of the tiles that share a deepest level
const LEAST = 12; // no point asking for photos wider than this
const USEFUL = 16; // houses can't be made out on photos wider than this

/** Loads photos and keeps them while the map is open. Where a level has none, the next one out is used. */
class Photos {
  constructor(changed) { this.changed = changed; this.got = new Map(); this.deepest = new Map(); this.loading = 0; this.failed = false; this.wanted = []; this.stop = new AbortController(); }
  /** Levels to skip because a tile nearby (within about 2 km) had none that deep, so each one isn't asked for in turn. */
  skip(z, x, y) { return z > AREA ? Math.max(0, z - (this.deepest.get(`${x >> (z - AREA)}/${y >> (z - AREA)}`) ?? z)) : 0; }
  /** The best photo loaded for a tile: { img, up } where `up` = levels further out, or null. Queues what's missing. */
  find(z, x, y) {
    let best = null;
    for (let up = this.skip(z, x, y); z - up >= LEAST; up++) {
      const k = `${z - up}/${x >> up}/${y >> up}`, t = this.got.get(k);
      if (t && t.img) { this.got.delete(k); this.got.set(k, t); best = { img: t.img, up }; break; }
      if (t && t.none) continue;
      if (!t) this.wanted.push(k);
      // While it loads, show any wider photo that is already here, but don't ask for one.
      for (let u = up + 1; z - u >= LEAST; u++) { const o = this.got.get(`${z - u}/${x >> u}/${y >> u}`); if (o && o.img) return { img: o.img, up: u }; }
      break;
    }
    return best;
  }
  /** Whether a spot has no photo near enough to measure from. */
  isNone(z, x, y) { if (z < USEFUL) return false; for (let up = this.skip(z, x, y); z - up >= USEFUL; up++) { const t = this.got.get(`${z - up}/${x >> up}/${y >> up}`); if (!t || !t.none) return false; } return true; }
  /** Loads what the last drawing wanted, six at a time, and drops the photos not looked at for longest. */
  pump() {
    for (const [k, t] of this.got) { if (this.got.size <= KEEP) break; if (t.img) t.img.close(); if (t.img || t.none) this.got.delete(k); }
    const list = this.wanted; this.wanted = [];
    for (const k of list) { if (this.loading >= 6) return; if (!this.got.has(k)) this.load(k); }
  }
  async load(k) {
    this.got.set(k, {}); this.loading++;
    try {
      const r = await fetch(M.PHOTOS.url(...k.split('/'), ESRI_KEY), { signal: this.stop.signal, referrerPolicy: 'origin' }); // the key only works from this site
      if (!r.ok && r.status !== 404) throw new Error(`Photo error ${r.status}`);
      if (r.ok) this.got.set(k, { img: await createImageBitmap(await r.blob()) }); // throws on an error page, such as for an old key
      else {
        this.got.set(k, { none: true });
        const [z, x, y] = k.split('/').map(Number), a = `${x >> (z - AREA)}/${y >> (z - AREA)}`;
        if (z > AREA) this.deepest.set(a, Math.min(z - 1, this.deepest.get(a) ?? z));
      }
      this.failed = false;
    } catch (_) { this.failed = true; if (!this.stop.signal.aborted) setTimeout(() => { this.got.delete(k); this.changed(); }, 4000); }
    this.loading--;
    if (!this.stop.signal.aborted) this.changed();
  }
  close() { this.stop.abort(); for (const t of this.got.values()) if (t.img) t.img.close(); }
}

function draw(cv, photos, v, pts, others, me) {
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight, c = cv.getContext('2d');
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#2b3029'; c.fillRect(0, 0, w, h);
  const level = M.photoLevel(v.zoom, dpr), n = 2 ** level, s = M.worldSize(v.zoom), at = p => M.toScreen(p, v, w, h);
  for (const t of M.photosFor(v, level, w, h)) {
    const p = photos.find(level, t.x, t.y);
    if (!p) continue;
    const k = 2 ** p.up, part = p.img.width / k, x = (t.x / n - v.x) * s + w / 2, y = (t.y / n - v.y) * s + h / 2;
    // Half a pixel of overlap hides the joins.
    c.drawImage(p.img, (t.x % k) * part, (t.y % k) * part, part, part, x, y, s / n + 0.5, s / n + 0.5);
  }
  const outline = (points, fill, stroke, dash) => {
    c.beginPath(); points.map(at).forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.closePath();
    c.setLineDash(dash); c.fillStyle = fill; c.fill(); c.lineWidth = 2.5; c.strokeStyle = stroke; c.stroke(); c.setLineDash([]);
  };
  others.forEach(o => outline(o, 'rgba(255,255,255,.25)', '#fff', [7, 5]));
  if (me) {
    const q = at(me);
    for (const [r, f] of [[16, 'rgba(26,115,232,.25)'], [8, '#fff'], [6, '#1a73e8']]) { c.beginPath(); c.arc(q.x, q.y, r, 0, 7); c.fillStyle = f; c.fill(); }
  }
  if (pts.length > 1) { const bad = M.crossed(pts); outline(pts, bad ? 'rgba(211,47,47,.35)' : 'rgba(255,225,77,.3)', bad ? '#ff6b60' : '#ffe14d', []); }
  const q = pts.map(at);
  if (pts.length > 1) {
    c.font = '600 13px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    M.sidesOf(pts).forEach((m, i) => {
      const a = q[i], b = q[(i + 1) % q.length];
      if ((pts.length === 2 && i) || Math.hypot(a.x - b.x, a.y - b.y) < 48) return;
      const t = `${num(m, 1)} m`, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(t, x, y); c.fillStyle = '#fff'; c.fillText(t, x, y);
    });
  }
  q.forEach(a => { c.beginPath(); c.arc(a.x, a.y, 8, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#191d17'; c.stroke(); });
  photos.pump();
  const mid = i => Math.min(n - 1, Math.max(0, Math.floor(i * n)));
  return photos.isNone(level, mid(v.x), mid(v.y));
}

/**
 * place = where to open the map, corners = the outline from last time, others = outlines of other areas to show.
 * onUse(m2, corners) when the person takes the size.
 */
export function MeasureMap({ name, place, corners = [], others = [], onUse, onClose }) {
  const [pts, setPts] = useState(corners);
  const [past, setPast] = useState([]); // outlines to go back to with Undo
  const [zoom, setZoom] = useState(0);
  const [none, setNone] = useState(false); // no photos where the map is
  const [offline, setOffline] = useState(false);
  const [gps, setGps] = useState(''); // 'busy' or what went wrong
  const cv = useRef(null);
  const st = useRef({ view: null, me: null, fingers: new Map(), g: null }).current;
  Object.assign(st, { pts, others });
  const size = () => [cv.current.clientWidth, cv.current.clientHeight];

  const paint = () => {
    if (st.frame) return;
    st.frame = requestAnimationFrame(() => {
      st.frame = 0;
      if (!cv.current || !st.view) return;
      setNone(draw(cv.current, st.photos, st.view, st.pts, st.others, st.me)); setZoom(st.view.zoom); setOffline(st.photos.failed);
    });
  };
  const show = v => { st.view = v; paint(); };
  useEffect(paint, [pts]);
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    st.photos = new Photos(paint);
    const known = corners.length ? corners : others.flat();
    show(known.length ? M.fitView(known, ...size()) : { ...M.toWorld(place), zoom: 17 });
    const ro = new ResizeObserver(paint); ro.observe(cv.current);
    return () => { ro.disconnect(); cancelAnimationFrame(st.frame); st.gone = true; st.photos.close(); document.body.style.overflow = ''; };
  }, []);

  const change = next => { setPast(p => [...p, st.pts]); setPts(next); };
  const undo = () => { setPts(past[past.length - 1]); setPast(past.slice(0, -1)); };
  const findMe = async () => {
    setGps('busy');
    try {
      const p = await currentPosition(true);
      if (st.gone) return;
      st.me = { lat: p.latitude, lon: p.longitude };
      show({ ...M.toWorld(st.me), zoom: p.accuracy > 60 ? 18 : 20 }); setGps('');
    } catch (e) { if (!st.gone) setGps(e.message); }
  };
  const step = k => { const [w, h] = size(); show(M.zoomAt(st.view, Math.round(st.view.zoom) + k, w / 2, h / 2, w, h)); };

  // One finger drags a corner or the map, two pinch, and a still tap adds a corner.
  const spot = e => { const r = cv.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const start = () => {
    const f = [...st.fingers.values()], [w, h] = size();
    if (f.length === 1) st.g = { from: f[0], view: st.view, pts: st.pts, corner: st.g ? -1 : M.cornerAt(st.pts, f[0].x, f[0].y, st.view, w, h, NEAR), still: !st.g };
    else if (f.length === 2) {
      if (st.g && st.g.corner >= 0) setPts(st.g.pts); // the second finger makes it a pinch, so the corner goes back
      st.g = { pinch: Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y) || 1, from: { x: (f[0].x + f[1].x) / 2, y: (f[0].y + f[1].y) / 2 }, view: st.view };
    }
  };
  const down = e => { e.preventDefault(); try { cv.current.setPointerCapture(e.pointerId); } catch (_) { /* already up */ } st.fingers.set(e.pointerId, spot(e)); start(); };
  const move = e => {
    if (!st.fingers.has(e.pointerId) || !st.g) return;
    st.fingers.set(e.pointerId, spot(e));
    const f = [...st.fingers.values()], g = st.g, [w, h] = size();
    if (f.length === 1) {
      const dx = f[0].x - g.from.x, dy = f[0].y - g.from.y;
      if (g.still && Math.hypot(dx, dy) < 8) return;
      g.still = false;
      if (g.corner >= 0) {
        const o = M.toScreen(g.pts[g.corner], g.view, w, h);
        setPts(g.pts.map((p, i) => (i === g.corner ? M.fromScreen(o.x + dx, o.y + dy, g.view, w, h) : p)));
      } else { const s = M.worldSize(g.view.zoom); show({ ...g.view, x: g.view.x - dx / s, y: g.view.y - dy / s }); }
    } else if (f.length === 2 && g.pinch) {
      const mx = (f[0].x + f[1].x) / 2, my = (f[0].y + f[1].y) / 2, d = Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y) || 1;
      const v = M.zoomAt(g.view, g.view.zoom + Math.log2(d / g.pinch), g.from.x, g.from.y, w, h), s = M.worldSize(v.zoom);
      show({ ...v, x: v.x - (mx - g.from.x) / s, y: v.y - (my - g.from.y) / s });
    }
  };
  const up = e => {
    if (!st.fingers.delete(e.pointerId)) return;
    const g = st.g, [w, h] = size();
    if (st.fingers.size) { start(); return; }
    st.g = null;
    if (!g || g.pinch) return;
    if (e.type === 'pointercancel') { if (g.corner >= 0) setPts(g.pts); return; }
    if (!g.still) { if (g.corner >= 0) setPast(p => [...p, g.pts]); return; }
    if (g.corner >= 0) return;
    if (st.view.zoom < M.TAP_ZOOM) { show({ ...M.toWorld(M.fromScreen(g.from.x, g.from.y, st.view, w, h)), zoom: 20 }); return; }
    const i = M.cornerIndex(st.pts, g.from.x, g.from.y, st.view, w, h, 12);
    change([...st.pts.slice(0, i), M.fromScreen(g.from.x, g.from.y, st.view, w, h), ...st.pts.slice(i)]);
  };
  const wheel = e => { e.preventDefault(); const p = spot(e), [w, h] = size(); show(M.zoomAt(st.view, st.view.zoom - e.deltaY / 300, p.x, p.y, w, h)); };
  // Preact adds wheel as a passive listener, which can't stop the page from zooming.
  useEffect(() => { const c = cv.current; c.addEventListener('wheel', wheel, { passive: false }); return () => c.removeEventListener('wheel', wheel); }, []);

  const m2 = M.measured(pts), who = name.trim() || 'the lawn';
  const say = none ? html`<span>There are no photos here to measure from. Move the map, or tap Cancel and type the size.</span>`
    : offline ? html`<span>Couldn't load the photos. Check your internet connection, or tap Cancel and type the size.</span>`
    : M.crossed(pts) ? html`<span style="color:var(--danger)">The edges cross. Drag a corner, or tap Undo.</span>`
    : m2 > 0 ? html`<span><b class="mm-size">${num(m2)} m²</b> <span class="small muted">Drag a corner to adjust it.</span></span>`
    : zoom < M.TAP_ZOOM ? html`<span>${geoSupported() ? 'Move the map to your lawn, or use the button to find it. Then tap it to zoom in.' : 'Move the map to your lawn, then tap it to zoom in.'}</span>`
    : html`<span>Tap ${pts.length ? 'the next corner' : 'the first corner'} of ${who}.</span>`;
  return html`<div class="mmap" role="dialog" aria-label=${`Measure ${who} on the map`}>
    <header><button class="btn text" onClick=${onClose}>Cancel</button><span class="grow center">${name.trim() || 'Measure'}</span>
      <button class="btn text" disabled=${!past.length} onClick=${undo}>Undo</button></header>
    <div class="mm-view"><canvas ref=${cv} role="img" aria-label="Satellite photo. Tap each corner of the lawn." onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}></canvas>
      <div class="mm-tools"><button aria-label="Zoom in" onClick=${() => step(1)}>+</button><button aria-label="Zoom out" onClick=${() => step(-1)}>−</button>
        ${geoSupported() && html`<button aria-label="Find my location" disabled=${gps === 'busy'} onClick=${findMe}>${gps === 'busy' ? html`<div class="spin" style="width:18px;height:18px"></div>` : html`<${Icon} name="locate-fixed" />`}</button>`}</div>
      <div class="mm-credit">${M.PHOTOS.credit}</div></div>
    <footer>${gps && gps !== 'busy' && html`<p class="small" style="color:var(--danger)">${gps}</p>`}<p aria-live="polite">${say}</p>
      <button class="btn block" disabled=${!m2} onClick=${() => onUse(m2, pts)}>Use this size</button></footer></div>`;
}
