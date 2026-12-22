import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/mapmath.js';

const DUBBO = { lat: -32.25, lon: 148.6 };
// A w × h metre rectangle, using the ellipsoid's radii worked out separately from the app's series.
function rect(o, w, h) {
  const a = 6378137, e2 = 0.00669437999014, s = Math.sin(o.lat * Math.PI / 180), k = 1 - e2 * s * s;
  const dLat = h / (a * (1 - e2) / k ** 1.5) * 180 / Math.PI, dLon = w / (a / Math.sqrt(k) * Math.cos(o.lat * Math.PI / 180)) * 180 / Math.PI;
  return [o, { lat: o.lat, lon: o.lon + dLon }, { lat: o.lat - dLat, lon: o.lon + dLon }, { lat: o.lat - dLat, lon: o.lon }];
}
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not within ${d} of ${b}`);

test('a known rectangle measures right, whichever corner comes first', () => {
  for (const o of [DUBBO, { lat: -28.2, lon: 153.5 }, { lat: -37.4, lon: 149.9 }]) {
    const r = rect(o, 20, 12.5);
    near(M.areaOf(r), 250, 0.05); near(M.areaOf([...r].reverse()), 250, 0.05); near(M.areaOf([r[2], r[3], r[0], r[1]]), 250, 0.05);
    M.sidesOf(r).forEach((s, i) => near(s, i % 2 ? 12.5 : 20, 0.01));
    assert.equal(M.measured(r), 250);
  }
});
test('an L-shaped lawn', () => {
  const [a, b, , d] = rect(DUBBO, 20, 20), at = (u, v) => ({ lat: a.lat + (d.lat - a.lat) * v, lon: a.lon + (b.lon - a.lon) * u });
  assert.equal(M.measured([at(0, 0), at(1, 0), at(1, 0.5), at(0.5, 0.5), at(0.5, 1), at(0, 1)]), 300);
});
test('no size until there are three corners, or when sides cross', () => {
  const r = rect(DUBBO, 20, 20);
  assert.equal(M.measured(r.slice(0, 2)), 0); assert.equal(M.measured([]), 0);
  assert.equal(M.crossed(r), false); assert.equal(M.crossed([r[0], r[2], r[1], r[3]]), true); assert.equal(M.measured([r[0], r[2], r[1], r[3]]), 0);
});
test('screen and map positions agree, and zooming keeps the spot under the finger', () => {
  const v = { ...M.toWorld(DUBBO), zoom: 19.3 }, p = M.fromScreen(40, 500, v, 390, 700), s = M.toScreen(p, v, 390, 700);
  near(s.x, 40, 1e-3); near(s.y, 500, 1e-3);
  const q = M.toScreen(p, M.zoomAt(v, 21, 40, 500, 390, 700), 390, 700); near(q.x, 40, 1e-3); near(q.y, 500, 1e-3);
  assert.equal(M.zoomAt(v, 40, 0, 0, 390, 700).zoom, M.MAX_ZOOM);
});
test('an outline opens with every corner on the screen', () => {
  const r = rect(DUBBO, 60, 15), v = M.fitView(r, 390, 600);
  for (const p of r) { const s = M.toScreen(p, v, 390, 600); assert.ok(s.x > 0 && s.x < 390 && s.y > 0 && s.y < 600); }
  assert.equal(M.fitView([DUBBO], 390, 600).zoom, 21);
});
test('a tap on a side splits it, a tap elsewhere goes last', () => {
  const v = { ...M.toWorld(DUBBO), zoom: 20 }, at = (x, y) => M.fromScreen(x, y, v, 400, 400), pts = [at(100, 100), at(300, 100), at(300, 300)];
  assert.equal(M.cornerIndex(pts, 200, 104, v, 400, 400, 12), 1); assert.equal(M.cornerIndex(pts, 296, 200, v, 400, 400, 12), 2);
  assert.equal(M.cornerIndex(pts, 100, 300, v, 400, 400, 12), 3); assert.equal(M.cornerIndex(pts, 200, 200, v, 400, 400, 12), 3);
  assert.equal(M.cornerAt(pts, 310, 110, v, 400, 400, 24), 1); assert.equal(M.cornerAt(pts, 200, 200, v, 400, 400, 24), -1);
});
test('photos cover the screen at the right level, middle first', () => {
  const v = { ...M.toWorld(DUBBO), zoom: 19 }, t = M.photosFor(v, 20, 390, 700), n = 2 ** 20;
  assert.deepEqual(t[0], { x: Math.floor(v.x * n), y: Math.floor(v.y * n) });
  assert.ok(t.length >= 4 * 6 && t.length <= 5 * 7);
  assert.equal(M.photoLevel(19, 2), 20); assert.equal(M.photoLevel(17, 1), 17); assert.equal(M.photoLevel(22, 3), 20);
});
test('only offered around NSW', () => {
  assert.ok(M.mapCovers(-32.25, 148.6)); assert.ok(M.mapCovers(-35.28, 149.13));
  assert.ok(!M.mapCovers(-37.81, 144.96)); assert.ok(!M.mapCovers(-27.47, 153.02)); assert.ok(!M.mapCovers(-34.93, 138.6));
});
