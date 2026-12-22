// Guided setup: when it shows, what it starts with and what its answers change. Same rules as gdd/Setup.kt on the phone.
import { DEFAULT_ZONE_ID, ALL_ZONES, zoneList, multiZone, zoneModel, presetOf, coolSeason, mowProfile, targetHeight, stampAreas, setZoneArea, totalArea, newId, num } from './engine.js';
import { isDefaultSettings, sharedSettings } from './records.js';

/**
 * Grasses to pick from. "Not sure" uses the couch or cool-season numbers as a custom model, with a cut height in the
 * middle of the guides. nTarget = yearly nitrogen (kg/100 m²), blank = the app's default (Lawn Solutions Australia's TifTuf
 * maximum). The others are the lower of the published university figures, converted from lb/1,000 sq ft: UC IPM
 * (ipm.ucanr.edu/TOOLS/TURF/MAINTAIN/fertrate.html), NC State (content.ces.ncsu.edu/caring-for-your-lawn-and-the-environment)
 * and University of Maryland (extension.umd.edu/node/3112).
 */
export const SETUP_GRASSES = [
  { id: 'couch_220', label: 'Couch (TifTuf, Santa Ana, bermuda)' },
  { id: 'buffalo_220', label: 'Buffalo (Sir Walter, Sapphire)', nTarget: 1.0 }, // NC State 2 lb, UC 4 lb
  { id: 'kikuyu_220', label: 'Kikuyu', nTarget: 1.0 }, // UC 2 lb
  { id: 'zoysia_220', label: 'Zoysia', nTarget: 1.0 }, // NC State 2 lb, UC 2 to 4 lb
  { id: 'fescue_200', label: 'Tall fescue', nTarget: 1.3 }, // Maryland 2.7 lb, UC 3 to 6 lb
  { id: 'rye_200', label: 'Perennial ryegrass', nTarget: 1.5 }, // NC State 3 lb, UC 4 to 6 lb
  { id: 'kbg_200', label: 'Kentucky bluegrass', nTarget: 1.3 }, // Maryland 2.7 lb, UC 4 to 6 lb
  { id: 'warm', label: 'Not sure, browns off in winter', name: 'Warm-season grass', base: 10, threshold: 220, height: 30 },
  { id: 'cool', label: 'Not sure, stays green in winter', name: 'Cool-season grass', base: 0, threshold: 200, height: 50, nTarget: 1.3 },
];
const grass = id => SETUP_GRASSES.find(g => g.id === id);
export const setupGrassName = g => (grass(g) || {}).name || presetOf(g).short;
export const setupNTarget = g => (grass(g) || {}).nTarget || 0;
/** The model fields for a grass picked in the setup. */
export function setupModel(g) {
  const u = grass(g), p = presetOf(g);
  return u && u.base != null ? { modelPreset: 'custom', baseTempC: u.base, reapplyGdd: u.threshold } : { modelPreset: p.id, baseTempC: p.base, reapplyGdd: p.threshold };
}
/** The model an area will have: the picked grass, or the one it has now when the grass wasn't changed. */
export const areaModel = a => (a.model && a.g === a.g0 ? a.model : setupModel(a.g));
export const setupGuide = a => (grass(a.g) && grass(a.g).height) || mowProfile(areaModel(a)).defaultMm;
export const areaHeight = a => a.h || setupGuide(a);
export const areaCool = a => coolSeason(areaModel(a));

const noLogs = d => ['primo', 'mows', 'inputs', 'water'].every(k => !d[k].length);
/** Still on the settings the app came with, and no zones of its own. */
export const untouched = d => !d.zones.length && isDefaultSettings(sharedSettings(d.settings));
/** A new lawn: nothing logged, planned or added, and every setting as the app came. */
export const needsSetup = d => noLogs(d) && !d.products.length && !(d.plan || []).length && untouched(d);

export const areaName = i => ['Front lawn', 'Back lawn'][i] || `Area ${i + 1}`;
/** A further area starts on the first one's grass. */
export const newArea = (i, first) => ({ id: 0, name: areaName(i), m: '', h: 0, g: '', ...(first && first.g ? { g: first.g, g0: first.g0, model: first.model } : {}) });

/** What the setup starts with: blank for a new lawn, otherwise filled in from the current settings. */
export function setupDraft(d) {
  const s = d.settings, z0 = zoneList(d)[0], fresh = needsSetup(d), multi = multiZone(d);
  return {
    loc: fresh ? null : { name: s.locationName, latitude: s.latitude, longitude: s.longitude },
    areas: fresh ? [newArea(0)] : zoneList(d).map(z => {
      const model = multi ? zoneModel(s, z) : s, h = targetHeight(d, z);
      const m = { modelPreset: presetOf(model.modelPreset).id, baseTempC: model.baseTempC, reapplyGdd: model.reapplyGdd };
      return { id: z.id, name: z.name, m: num(z.areaM2), m0: num(z.areaM2), g: m.modelPreset, g0: m.modelPreset, model: m, h, h0: h };
    }),
    soil: z0.soil || 'loam', days: [...(z0.waterDays || [])], rate: z0.sprinklerMmHr > 0 ? num(z0.sprinklerMmHr) : '',
    catcher: s.askCatcher !== false, size: num(s.catcherL > 0 ? s.catcherL : 50),
    pgr: fresh ? '' : d.primo.length && s.primoNotify ? 'yes' : 'no', last: '', ml: '',
    push: true, hour: s.notifyHour, mow: fresh || !!s.mowReminderSmart,
  };
}

const n = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(x) && x > 0 ? x : 0; };

/** What is missing on a step, or '' when it's fine to go on. */
export function setupNeeds(step, x, today) {
  if (step === 1 && !x.loc) return 'Choose your town to carry on';
  if (step === 2 && !x.areas.every(a => a.name.trim() && n(a.m) && a.g)) return 'Add a name, a size and a grass for each area';
  if (step === 3 && String(x.rate).trim() && !n(x.rate)) return 'Check the sprinkler rate, or leave it blank';
  if (step === 4) {
    if (x.catcher && !n(x.size)) return 'Add your catcher size in litres';
    if (!x.pgr) return 'Choose yes or no for PGR to carry on';
    if (x.pgr === 'yes' && (x.last || x.ml) && !(x.last && x.last <= today && n(x.ml))) return 'Add both the date and the rate, or leave both blank';
  }
  return '';
}

/**
 * The lawn with the setup's answers in it. Only answers that differ from what the setup started with are written, so running
 * it again on a lawn with logs keeps its logs, its zones and anything the setup doesn't ask about.
 */
export function applySetup(d, x) {
  const start = setupDraft(d), first = x.areas[0], wasMulti = multiZone(d), multi = wasMulti || x.areas.length > 1, id0 = newId();
  const old = zoneList(d), blank = !d.zones.length && !x.areas.some(a => a.id), isNew = a => !old.some(z => z.id === a.id);
  let r = d.zones.some(z => !z.removed) || blank ? d : { ...d, zones: [...d.zones, ...old] };
  if (x.areas.some(isNew)) r = stampAreas(r);
  for (const a of x.areas) if (!isNew(a) && a.m !== a.m0) r = setZoneArea(r, a.id, n(a.m));

  const s = { ...r.settings }, height = a => (areaHeight(a) === mowProfile(areaModel(a)).defaultMm ? 0 : areaHeight(a));
  const mowEdited = a => a.g !== a.g0 || areaHeight(a) !== a.h0;
  if (x.loc) Object.assign(s, { locationName: x.loc.name, latitude: x.loc.latitude, longitude: x.loc.longitude });
  if (!wasMulti) {
    // Until now it was one lawn, so the first area's grass is the lawn default. Other areas get their own only if it differs.
    if (first.g !== first.g0) {
      Object.assign(s, areaModel(first));
      if (!(s.nTargetKgPer100m2 > 0) || s.nTargetKgPer100m2 === setupNTarget(first.g0)) s.nTargetKgPer100m2 = setupNTarget(first.g);
    }
    if (multi) s.mowHeightMm = 0; else if (mowEdited(first)) s.mowHeightMm = height(first);
    if (!multi && first.m !== first.m0) s.lawnAreaM2 = n(first.m);
  }
  const answers = { soil: [x.soil, x.soil !== start.soil], waterDays: [x.days, JSON.stringify(x.days) !== JSON.stringify(start.days)], sprinklerMmHr: [n(x.rate), x.rate !== start.rate] };
  const make = (a, z) => {
    const y = { ...z, name: a.name.trim() }, added = isNew(a);
    for (const [k, [v, edited]] of Object.entries(answers)) if (added || edited) y[k] = v;
    if (wasMulti ? added || a.g !== a.g0 : multi && a.g !== first.g) Object.assign(y, areaModel(a));
    else if (added || !wasMulti && multi) Object.assign(y, { modelPreset: '', baseTempC: null, reapplyGdd: null });
    if (wasMulti ? mowEdited(a) : multi) y.mowHeightMm = (wasMulti ? areaHeight(a) : height(a)) || null;
    return y;
  };
  // On a new lawn the first area takes the place of the built-in "Lawn".
  const zones = r.zones.map(z => { const a = !z.removed && x.areas.find(b => b.id === z.id); return a ? make(a, z) : z; });
  x.areas.forEach((a, i) => { if (isNew(a)) zones.push(make(a, { id: blank && i === 0 ? DEFAULT_ZONE_ID : id0 + i, name: '', areaM2: n(a.m), mowHeightMm: null })); });

  s.askCatcher = !!x.catcher;
  if (x.catcher && x.size !== start.size) s.catcherL = n(x.size);
  s.mowReminderSmart = !!x.mow;
  s.notifyHour = x.hour;
  // Without a PGR log there is nothing to remind about, so "no" only has something to turn off once there are logs.
  if (x.pgr === 'yes') s.primoNotify = true; else if (d.primo.length) s.primoNotify = false;
  r = { ...r, settings: s, zones };
  if (x.pgr !== 'yes' || d.primo.length || !x.last || !n(x.ml)) return r;
  return { ...r, primo: [{ id: id0 + 100, date: x.last, rateMlPer100m2: n(x.ml), areaM2: totalArea(r), notes: '', zoneId: ALL_ZONES, photos: [] }] };
}
