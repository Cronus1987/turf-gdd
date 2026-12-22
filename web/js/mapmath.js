// Measuring a lawn on satellite photos: the map sums, with no screen code. Same rules as gdd/MapMath.kt on the phone.
// A point is { lat, lon }. A view is { x, y, zoom }: its centre as a 0-1 position on the web map, and a zoom where the whole
// world is 256 × 2^zoom wide.

/**
 * NSW Government aerial photos (Spatial Services). They cover NSW and the ACT, with a few border towns, and go to level 20
 * in towns. Other maps' terms don't allow measuring from them (Google), or need a paid or signed-up account.
 */
export const PHOTOS = {
  url: (z, x, y) => `https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Imagery/MapServer/tile/${z}/${y}/${x}`,
  maxLevel: 20, credit: '© NSW Government (Spatial Services)', south: -37.6, north: -28.1, west: 140.9, east: 153.7,
};
export const MIN_ZOOM = 13, MAX_ZOOM = 22;
/** Further out than this a finger is too coarse to mark a corner, so a tap zooms in instead. */
export const TAP_ZOOM = 19;

/** Whether to offer the map at a location. The edges of the box have no photos, which the map says when it's opened. */
export const mapCovers = (lat, lon) => lat >= PHOTOS.south && lat <= PHOTOS.north && lon >= PHOTOS.west && lon <= PHOTOS.east;

const RAD = Math.PI / 180;
export const toWorld = p => ({ x: (p.lon + 180) / 360, y: (1 - Math.asinh(Math.tan(p.lat * RAD)) / Math.PI) / 2 });
export const toPoint = w => ({ lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * w.y))) / RAD, lon: w.x * 360 - 180 });
export const worldSize = zoom => 256 * 2 ** zoom;

/** Where a point is on a w × h screen, and the point under a spot on it. */
export function toScreen(p, v, w, h) { const q = toWorld(p), s = worldSize(v.zoom); return { x: (q.x - v.x) * s + w / 2, y: (q.y - v.y) * s + h / 2 }; }
export function fromScreen(sx, sy, v, w, h) { const s = worldSize(v.zoom); return toPoint({ x: v.x + (sx - w / 2) / s, y: v.y + (sy - h / 2) / s }); }
/** Zoom so that what is under (sx, sy) stays there. */
export function zoomAt(v, zoom, sx, sy, w, h) {
  const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)), k = 1 / worldSize(v.zoom) - 1 / worldSize(z);
  return { x: v.x + (sx - w / 2) * k, y: v.y + (sy - h / 2) * k, zoom: z };
}
/** A view with all the points on it, no closer than zoom 21. */
export function fitView(points, w, h) {
  const q = points.map(toWorld), xs = q.map(a => a.x), ys = q.map(a => a.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const span = Math.max((x1 - x0) / w, (y1 - y0) / h, 1e-12);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, zoom: Math.min(21, Math.max(MIN_ZOOM, Math.log2(0.7 / span / 256))) };
}

/** The points in metres east and north of the first one, on the WGS84 ellipsoid. */
function metres(points) {
  if (!points.length) return [];
  const o = points[0], a = o.lat * RAD;
  const north = 111132.954 - 559.822 * Math.cos(2 * a) + 1.175 * Math.cos(4 * a);
  const east = 111412.84 * Math.cos(a) - 93.5 * Math.cos(3 * a) + 0.118 * Math.cos(5 * a);
  return points.map(p => [(p.lon - o.lon) * east, (p.lat - o.lat) * north]);
}
export const areaOf = points => Math.abs(metres(points).reduce((t, [x, y], i, m) => { const [u, v] = m[(i + 1) % m.length]; return t + x * v - u * y; }, 0)) / 2;
/** Length of each side in metres, the last one back to the first corner. */
export const sidesOf = points => metres(points).map(([x, y], i, m) => { const [u, v] = m[(i + 1) % m.length]; return Math.hypot(u - x, v - y); });

const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Whether two sides cross, so the outline has no single inside to measure. */
export function crossed(points) {
  const p = metres(points), n = p.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue; // neighbours
    const a = p[i], b = p[i + 1], c = p[j], d = p[(j + 1) % n];
    if (turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0) return true;
  }
  return false;
}
/** The size to use in whole m², or 0 while the outline can't be measured yet. */
export const measured = points => (points.length > 2 && !crossed(points) ? Math.round(areaOf(points)) : 0);

/** Where a tapped corner goes in the list: on a side (within `near` pixels) it splits that side, otherwise it goes last. */
export function cornerIndex(points, sx, sy, v, w, h, near) {
  const s = points.map(p => toScreen(p, v, w, h));
  for (let i = 0; i + 1 < s.length; i++) {
    const a = s[i], b = s[i + 1], dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy;
    const t = len ? ((sx - a.x) * dx + (sy - a.y) * dy) / len : 0;
    if (t > 0 && t < 1 && Math.hypot(sx - a.x - t * dx, sy - a.y - t * dy) <= near) return i + 1;
  }
  return points.length;
}
/** The corner within `near` pixels of a spot, or -1. */
export function cornerAt(points, sx, sy, v, w, h, near) {
  let best = -1, d0 = near;
  points.forEach((p, i) => { const s = toScreen(p, v, w, h), d = Math.hypot(s.x - sx, s.y - sy); if (d <= d0) { best = i; d0 = d; } });
  return best;
}

/** The photo level to load for a zoom, with `density` screen pixels to a point. */
export const photoLevel = (zoom, density) => Math.min(PHOTOS.maxLevel, Math.round(zoom + Math.log2(density)));
/** The photos on the screen at a level: [{ x, y }], nearest the middle first. */
export function photosFor(v, level, w, h) {
  const n = 2 ** level, s = worldSize(v.zoom), out = [], cap = i => Math.min(n - 1, Math.max(0, i));
  const cx = v.x * n - 0.5, cy = v.y * n - 0.5, dx = w / 2 / s, dy = h / 2 / s;
  for (let y = cap(Math.floor((v.y - dy) * n)); y <= cap(Math.floor((v.y + dy) * n)); y++)
    for (let x = cap(Math.floor((v.x - dx) * n)); x <= cap(Math.floor((v.x + dx) * n)); x++) out.push({ x, y });
  return out.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
}
