// Guided setup: five short steps, then a check of the answers. Nothing is saved until Finish. The rules are in setupplan.js.
import { html, useState, useEffect, Icon, Card, Switch, NumberField, TextField, DateField, Select, toast } from './ui.js';
import { num, fmt, fmtMin, plannerMonth, mowProfile, mowRangeText, presetOf, DEFAULT_N_TARGET, diseasesFor } from './engine.js';
import { SOILS, soilOf, WATER_DOW, bucketFor } from './irrigation.js';
import { update } from './store.js';
import { PlaceSearch } from './settings.js';
import { MeasureMap } from './measure.js';
import { mapCovers } from './mapmath.js';
import { pushSupported, enablePush, currentSubscription, isIos, isStandalone } from './push.js';
import { SETUP_GRASSES, setupDraft, setupNeeds, applySetup, newArea, needsSetup, setupGrassName, setupNTarget, areaModel, areaHeight, areaCool } from './setupplan.js';

const STEPS = 5;
const SQUEEZE = { sandy: ['Sandy', 'Falls apart as soon as you open your hand'], loam: ['Loam, or not sure', 'Holds its shape, then crumbles when poked'], clay: ['Clay', 'Sticky, and rolls into a ribbon'] };

const Option = ({ on, title, sub, onClick }) => html`<button class=${'su-opt' + (on ? ' on' : '')} aria-pressed=${!!on} onClick=${onClick}>
  <span class="grow"><b>${title}</b>${sub && html`<span class="small muted">${sub}</span>`}</span>${on && html`<${Icon} name="check" />`}</button>`;
const Say = ({ children }) => html`<div class="su-say"><${Icon} name="sprout" /><span>${children}</span></div>`;

function AreaCard({ a, onChange, onRemove, onMap }) {
  const [calc, setCalc] = useState(null); // { l, w } while working out length × width
  const size = calc && parseFloat(String(calc.l).replace(',', '.')) * parseFloat(String(calc.w).replace(',', '.'));
  const list = a.g0 && !SETUP_GRASSES.some(g => g.id === a.g0) ? [{ id: a.g0, label: a.g0 === 'custom' ? 'My own numbers' : presetOf(a.g0).label }, ...SETUP_GRASSES] : SETUP_GRASSES;
  const m = a.g && areaModel(a);
  return html`<${Card}><div class="col">
    <${TextField} label="Name" value=${a.name} onInput=${name => onChange({ name })} />
    <div class="row" style="align-items:flex-end"><${NumberField} label="Size" value=${a.m} suffix="m²" onInput=${v => onChange({ m: v })} />
      ${!calc && html`<button class="btn tonal" style="min-height:44px" onClick=${() => setCalc({ l: '', w: '' })}>Length × width</button>`}</div>
    ${calc && html`<div class="su-calc"><${NumberField} label="Length, m" value=${calc.l} onInput=${l => setCalc({ ...calc, l })} /><${NumberField} label="Width, m" value=${calc.w} onInput=${w => setCalc({ ...calc, w })} />
      <button class="btn tonal" style="min-height:44px" onClick=${() => { if (size > 0) onChange({ m: num(size, 1) }); setCalc(null); }}>${size > 0 ? `Use ${num(size, 0)} m²` : 'Cancel'}</button></div>`}
    ${onMap && html`<button class="btn tonal" onClick=${onMap}><${Icon} name="map-pin" />Measure on the map</button>`}
    <label class="field"><span>Grass</span><select value=${a.g} onChange=${e => onChange({ g: e.target.value, h: 0 })}>
      <option value="">Choose your grass</option>${list.map(g => html`<option value=${g.id}>${g.label}</option>`)}</select></label>
    ${m && html`<p class="small muted" style="margin:0">PGR every ${num(m.reapplyGdd)} GDD, counted from ${num(m.baseTempC)}°C. ${areaCool(a) ? 'Cool-season' : 'Warm-season'} grass.</p>`}
    ${onRemove && html`<div><button class="btn text" style="margin-left:-10px" onClick=${onRemove}>Remove ${a.name || 'this area'}</button></div>`}
  </div><//>`;
}

export function SetupScreen({ data, today, onLeave }) {
  const [fresh] = useState(() => needsSetup(data));
  const [x, setX] = useState(() => setupDraft(data));
  const [step, setStep] = useState(fresh ? 0 : 1);
  const [back, setBack] = useState(false); // came from "Change" on the last step
  const [map, setMap] = useState(-1); // the area being measured on the map
  const [push, setPush] = useState(null); // null = not known yet, 'on', 'off' or 'none' (this browser can't)
  const [busy, setBusy] = useState(false);
  const [pushErr, setPushErr] = useState('');
  const set = p => setX(o => ({ ...o, ...p }));
  useEffect(() => { if (!pushSupported()) setPush('none'); else currentSubscription().then(s => setPush(s ? 'on' : 'off')).catch(() => setPush('off')); }, []);
  const goto = (n, b = false) => { setStep(n); setBack(b); window.scrollTo(0, 0); };
  const need = setupNeeds(step, x, today);
  const next = async () => {
    if (step === STEPS && push === 'off' && x.push && !pushErr) {
      setBusy(true);
      try { await enablePush(); setPush('on'); } catch (e) { setPushErr(e.message || String(e)); setBusy(false); return; }
      setBusy(false);
    }
    if (step > STEPS) { update(d => applySetup(d, x)); toast('Your lawn is ready'); onLeave(true); } else goto(back ? STEPS + 1 : step + 1);
  };
  const prev = () => { if (step === 1 && !back) { if (fresh) goto(0); else onLeave(false); } else goto(back ? STEPS + 1 : step - 1); };
  const setArea = (i, p) => set({ areas: x.areas.map((a, j) => (j === i ? { ...a, ...p } : a)) });
  const season = x.loc && fmt.month(plannerMonth(x.loc.latitude));

  if (step === 0) return html`<div class="setup welcome">
    <main><img class="logo" src="icons/icon-192.png" alt="" /><h1>Let's set up your lawn</h1>
      <p class="muted">Five short questions, about two minutes. Turf Pilot works out the rest of the settings from your answers, and you can change any of them later.</p></main>
    <footer><button class="btn block" onClick=${() => goto(1)}>Start</button><button class="btn text block" onClick=${() => onLeave(false)}>Skip setup</button></footer></div>`;

  let body;
  if (step === 1) body = html`<h1>Where is your lawn?</h1><p class="muted">This sets your forecast, frost and heat warnings, spray times and growing season.</p>
    <${PlaceSearch} onChoose=${(name, latitude, longitude) => set({ loc: { name, latitude, longitude } })} />
    ${x.loc && html`<${Say}><b>${x.loc.name}</b>. Your growing season starts in ${season}, so the season planner starts then.<//>`}`;
  if (step === 2) body = html`<h1>What are you growing?</h1><p class="muted">Add a second area if you treat part of the lawn differently, such as front and back.</p>
    ${x.areas.map((a, i) => html`<${AreaCard} key=${i} a=${a} onChange=${p => setArea(i, p)} onRemove=${!a.id && x.areas.length > 1 ? () => set({ areas: x.areas.filter((_, j) => j !== i) }) : null}
      onMap=${mapCovers(x.loc.latitude, x.loc.longitude) ? () => setMap(i) : null} />`)}
    ${map >= 0 && html`<${MeasureMap} name=${x.areas[map].name} place=${{ lat: x.loc.latitude, lon: x.loc.longitude }} corners=${x.areas[map].corners}
      others=${x.areas.filter((a, i) => i !== map && a.corners).map(a => a.corners)} onClose=${() => setMap(-1)} onUse=${(m2, corners) => { setArea(map, { m: num(m2), corners }); setMap(-1); }} />`}
    <button class="btn tonal" onClick=${() => set({ areas: [...x.areas, newArea(x.areas.length, x.areas[0])] })}><${Icon} name="plus" />Add another area</button>`;
  if (step === 3) body = html`<h1>Soil and watering</h1><p class="muted">Squeeze a handful of damp soil. What happens?</p>
    ${SOILS.map(s => html`<${Option} on=${x.soil === s.id} title=${SQUEEZE[s.id][0]} sub=${SQUEEZE[s.id][1]} onClick=${() => set({ soil: s.id })} />`)}
    <h2>Which days can you water?</h2><p class="small muted">Leave them all off if you can water any day.</p>
    <div class="su-days">${WATER_DOW.map((d, i) => html`<button class=${x.days.includes(i) ? 'on' : ''} aria-pressed=${x.days.includes(i)}
      onClick=${() => set({ days: x.days.includes(i) ? x.days.filter(k => k !== i) : [...x.days, i].sort() })}>${d}</button>`)}</div>
    <${NumberField} label="Sprinkler rate (optional)" value=${x.rate} suffix="mm an hour" onInput=${v => set({ rate: v })}
      supporting="To measure it, run the sprinkler for 15 minutes into a few tuna cans, then multiply the depth by 4." />
    ${!fresh && x.areas.length > 1 && html`<p class="small muted">A change here applies to every area. Edit a zone in Settings to change just one.</p>`}`;
  if (step === 4) body = html`<h1>Mowing and PGR</h1><h2>Cut height</h2><p class="small muted">Filled in from the guide for your grass. Change it if you cut higher or lower.</p>
    <${Card}>${x.areas.map((a, i) => { const h = areaHeight(a), by = k => setArea(i, { h: Math.min(100, Math.max(5, h + k * (h + (k < 0 ? -1 : 0) >= 30 ? 5 : 1))) }); return html`<div class="list-item"><div class="grow"><div>${a.name}</div>
      <div class="small muted">${setupGrassName(a.g)}${presetOf(a.g).id === a.g && a.g !== 'custom' ? `, ${mowRangeText(mowProfile(areaModel(a)))}` : ''}</div></div>
      <button class="su-step" aria-label=${`Lower ${a.name}`} onClick=${() => by(-1)}>−</button><output class="su-h">${num(h)} mm</output><button class="su-step" aria-label=${`Higher ${a.name}`} onClick=${() => by(1)}>+</button></div>`; })}<//>
    <${Switch} title="I use a catcher" sub="The app asks how full it was, to track growth" checked=${x.catcher} onChange=${v => set({ catcher: v })} />
    ${x.catcher && html`<${NumberField} label="Catcher size" value=${x.size} suffix="litres" onInput=${v => set({ size: v })} />`}
    <h2>Do you use a plant growth regulator (PGR)?</h2>
    <${Option} on=${x.pgr === 'yes'} title="Yes" onClick=${() => set({ pgr: 'yes' })} />
    ${x.pgr === 'yes' && !data.primo.length && html`<${Card}><p class="small muted" style="margin-top:0">Add your last application and the PGR ring starts straight away. Leave it blank if you haven't sprayed yet.</p>
      <div class="col"><${DateField} label="Last applied" value=${x.last} onInput=${v => set({ last: v })} /><${NumberField} label="Rate" value=${x.ml} suffix="mL / 100 m²" onInput=${v => set({ ml: v })} />
        ${(x.last || x.ml) && html`<div><button class="btn text" style="margin-left:-10px" onClick=${() => set({ last: '', ml: '' })}>Clear</button></div>`}</div><//>`}
    <${Option} on=${x.pgr === 'no'} title="No, or not yet" sub=${data.primo.length ? 'Turns PGR reminders off' : 'PGR reminders stay off until you log one'} onClick=${() => set({ pgr: 'no' })} />`;
  if (step === 5) body = html`<h1>Morning summary</h1><p class="muted">One notification with the day's jobs and any frost, heat or disease warnings. Nothing is sent on a day with nothing to do.</p>
    ${push === 'on' ? html`<${Say}>Notifications are already on for this device.<//>` : push === 'none' ? html`<p class="small muted">${isIos() && !isStandalone()
        ? 'To get it on this iPad or iPhone, add Turf Pilot to your Home Screen (Share, then Add to Home Screen), open it from there and turn it on in Settings.' : 'This browser does not support notifications.'}</p>`
      : html`<${Switch} title="Send me the summary" sub="Your device asks for permission when you tap Next" checked=${x.push} onChange=${v => { set({ push: v }); setPushErr(''); }} />`}
    ${pushErr && html`<p class="small" style="color:var(--danger)">${pushErr} Tap Next to carry on without it. You can turn it on later in Settings.</p>`}
    ${(x.push || push === 'on') && html`<${Select} label="Time" options=${[...Array(17).keys()].map(i => i + 5)} value=${x.hour} display=${h => fmtMin(h * 60)} onChange=${h => set({ hour: h })} />`}
    <${Switch} title="Tell me when to mow" sub="Works out the day from growth and your cut height" checked=${x.mow} onChange=${v => set({ mow: v })} />`;
  if (step > STEPS) body = html`<${Check} x=${x} data=${data} push=${push === 'on' || (push === 'off' && x.push && !pushErr)} season=${season} change=${n => goto(n, true)} />`;

  return html`<div class="setup">
    <header><div class="row"><button class="btn text" onClick=${prev}><${Icon} name="chevron-left" />Back</button><span class="grow center small muted">${step > STEPS ? 'Last check' : `${step} of ${STEPS}`}</span>
      <button class="btn text" onClick=${() => onLeave(false)}>${fresh ? 'Skip setup' : 'Cancel'}</button></div>
      <div class="su-bar">${[1, 2, 3, 4, 5].map(i => html`<i class=${i <= step ? 'on' : ''}></i>`)}</div></header>
    <main>${body}</main>
    <footer>${need && html`<p class="small muted" style="margin:0 0 8px">${need}</p>`}
      <button class="btn block" disabled=${!!need || busy} onClick=${next}>${busy ? 'Working…' : step > STEPS ? 'Finish' : back ? 'Back to check' : 'Next'}</button></footer></div>`;
}

function Check({ x, data, push, season, change }) {
  const line = (icon, title, sub, step) => html`<div class="list-item"><${Icon} name=${icon} style="color:var(--primary)" /><div class="grow"><div>${title}</div><div class="small muted">${sub}</div></div>
    ${step && html`<button class="btn text" aria-label=${`Change ${title}`} onClick=${() => change(step)}>Change</button>`}</div>`;
  const after = applySetup(data, x), s = after.settings, many = x.areas.length > 1, of = (a, t) => (many ? `${a.name}: ${t.toLowerCase().replace('pgr', 'PGR')}` : t);
  const cool = x.areas.some(areaCool), warm = x.areas.some(a => !areaCool(a));
  const n = s.nTargetKgPer100m2 > 0 ? s.nTargetKgPer100m2 : DEFAULT_N_TARGET;
  const cold = `${num(s.pgrHeatC - 4)}°C`, hot = `${num(s.pgrHeatC)}°C`;
  const ill = diseasesFor(after).map(d => d.name.toLowerCase());
  return html`<h1>Check your setup</h1>
    <h2>Your answers</h2><div>
      ${line('map-pin', x.loc.name, 'Weather and season', 1)}
      ${x.areas.map(a => line('layers', `${a.name}, ${a.m} m²`, setupGrassName(a.g), 2))}
      ${line('droplets', `${soilOf(x.soil).label} soil`, x.days.length ? `Water on ${x.days.map(i => WATER_DOW[i]).join(', ')}` : 'Water any day', 3)}
      ${line('scissors', `${x.areas.map(a => `${num(areaHeight(a))} mm`).join(', ')} cut`, x.pgr === 'yes' ? (x.last ? `PGR last applied ${fmt.pretty(x.last)}` : data.primo.length ? 'PGR reminders on' : 'PGR on, nothing logged yet') : 'PGR reminders off', 4)}
      ${line('bell', push ? `Summary at ${fmtMin(x.hour * 60)}` : 'No notifications on this device', x.mow ? 'Mowing days included' : 'No mowing reminder', 5)}</div>
    <h2>Worked out for you</h2><div>
      ${x.areas.map(a => { const m = areaModel(a); return line('gauge', of(a, 'PGR interval'), `${num(m.reapplyGdd)} GDD, base ${num(m.baseTempC)}°C`); })}
      ${x.areas.map(a => line('droplet', of(a, 'Watering'), `Water once about ${num(bucketFor(areaModel(a), { soil: x.soil }).raw, 0)} mm has been used`))}
      ${line('leaf', 'Nitrogen', `Up to ${num(n)} kg per 100 m² a year${many && setupNTarget(x.areas[0].g) !== setupNTarget((x.areas.find(a => a.g !== x.areas[0].g) || x.areas[0]).g) ? `, set for ${x.areas[0].name}` : ''}, counted from ${s.nSeasonStartMonth ? fmt.month(s.nSeasonStartMonth) : season}`)}
      ${s.stressAlerts && line('thermometer', 'Frost and heat', `Holds PGR at ${num(s.frostC)}°C and below, or ${cool ? cold : hot} and above${cool && warm ? ` (${hot} on warm-season areas)` : ''}`)}
      ${ill.length > 0 && line('triangle-alert', 'Disease watch', ill.join(', ').replace(/^./, c => c.toUpperCase()))}</div>`;
}

/** On Home after the setup was skipped, until a setting or zone is changed. */
export function SetupCard({ onOpen, onHide }) {
  return html`<${Card} title="Finish setting up" icon="sprout" cls="ter" style="margin-bottom:12px"><p>The weather is still for Dubbo and the numbers are for TifTuf couch until you tell Turf Pilot about your lawn.</p>
    <div class="row wrap"><button class="btn" onClick=${onOpen}>Set up my lawn</button><button class="btn text" onClick=${onHide}>Hide this</button></div><//>`;
}
