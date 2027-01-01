import { html, useState, useEffect, Icon, Toaster, PhotoViewer, TextField, signInProblems, toast } from './ui.js';
import { render } from '../vendor/preact-htm.mjs';
import { state, subscribe, init, update, refreshWeather, today } from './store.js';
import { loadLibraryCache } from './library.js';
import { Engine, forZone, forView, currentZone, zoneList, multiZone, latest, num, newId, ALL_ZONES, targetHeight, areaFor, reapply } from './engine.js';
import { configured, initAuth, signIn, signUp, signOut, sendPasswordReset, setNewPassword, syncSoon } from './sync.js';
import { HomeScreen } from './home.js';
import { TrendsScreen } from './trends.js';
import { LogsScreen } from './logs.js';
import { SettingsScreen } from './settings.js';
import { ReportDialog } from './reportui.js';
import { PrimoDialog, MowDialog, InputDialog, WaterDialog, ProductDialog } from './dialogs.js';
import { SetupScreen, SetupCard } from './setup.js';
import { needsSetup, untouched } from './setupplan.js';
import { planLog as planEntry, planKind, planZoneIds, clearMarks, fmt, workJob } from './engine.js';
import { PlanInputDialog } from './planinput.js';
import { findProduct } from './library.js';
import { WorkDialog } from './work.js';

const locTimer = { t: null }; // outside the screen, or each redraw would forget the timer it should stop
function useStore() {
  const [, force] = useState(0);
  useEffect(() => subscribe(() => force(x => x + 1)), []);
  return state;
}

function applyTheme(mode) {
  const dark = mode === 2 || (mode === 0 && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = dark ? '#11140f' : '#f7fbf1';
}

function Login() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [tried, setTried] = useState(null); // 'in' or 'up': the button tapped with something missing
  const [msg, setMsg] = useState(state.authMessage ? { err: true, text: state.authMessage } : null);
  const run = async f => {
    setBusy(true); setMsg(null);
    try { await f(); } catch (e) { setMsg({ err: true, text: e.message || String(e) }); }
    setBusy(false);
  };
  const go = create => run(async () => {
    if (create) { const live = await signUp(email.trim(), pw); if (!live) setMsg({ text: 'Check your email and tap the confirmation link, then sign in here.' }); }
    else await signIn(email.trim(), pw);
  });
  // The buttons always work: with something missing they say what, and put the cursor in that box.
  const tap = (e, create) => {
    const p = signInProblems(email, pw, create);
    setTried(p ? (create ? 'up' : 'in') : null);
    if (!p) return go(create);
    setMsg(null);
    e.currentTarget.closest('.col').querySelector(`input[type=${p.email ? 'email' : 'password'}]`).focus();
  };
  const missing = (tried && signInProblems(email, pw, tried === 'up')) || {};
  const reset = () => run(async () => {
    await sendPasswordReset(email.trim());
    setMsg({ text: 'If that email has an account, a reset link is on its way. Open it on this device to choose a new password.' });
  });
  const note = msg && html`<div class="small" style=${{ color: msg.err ? 'var(--danger)' : 'var(--primary)' }}>${msg.text}</div>`;
  return html`<div class="login">
    <img class="logo" src="icons/icon-192.png" alt="" />
    <h1 class="center" style="margin:0 0 4px">Turf Pilot</h1>
    <p class="center muted">${forgot ? 'Enter your account email and we\'ll send you a link to set a new password.' : 'Sign in with the same account as the Android app so your logs stay in sync.'}</p>
    ${!configured ? html`<div class="card ter mt2"><p>This copy isn't connected to Supabase yet. Fill in web/js/config.js (see docs/IPAD-SETUP.md).</p></div>`
    : forgot ? html`
    <div class="col mt2">
      <${TextField} label="Email" type="email" value=${email} onInput=${setEmail} />
      ${note}
      <button class="btn block" disabled=${busy || !email.includes('@')} onClick=${reset}>Send reset link</button>
      <button class="btn text block" onClick=${() => { setForgot(false); setMsg(null); }}>Back to sign in</button>
    </div>` : html`
    <div class="col mt2">
      <${TextField} label="Email" type="email" value=${email} onInput=${setEmail} error=${missing.email} />
      <${TextField} label="Password" type="password" value=${pw} onInput=${setPw} error=${missing.password} supporting="At least 6 characters" />
      ${note}
      <button class="btn block" disabled=${busy} onClick=${e => tap(e, false)}>Sign in</button>
      <button class="btn outline block" disabled=${busy} onClick=${e => tap(e, true)}>Create account</button>
      <button class="btn text block" onClick=${() => { setForgot(true); setMsg(null); }}>Forgot password?</button>
    </div>`}
  </div>`;
}

/** Shown after opening a password reset link: the link signs you in, then you choose a new password. */
function NewPassword() {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const save = async () => {
    setBusy(true); setErr(null);
    try { await setNewPassword(pw); toast('Password changed. Use it on your other devices too.'); } catch (e) { setErr(e.message || String(e)); }
    setBusy(false);
  };
  return html`<div class="login">
    <img class="logo" src="icons/icon-192.png" alt="" />
    <h1 class="center" style="margin:0 0 4px">Choose a new password</h1>
    <p class="center muted">For ${state.session ? state.session.user.email : 'your account'}.</p>
    <div class="col mt2">
      <${TextField} label="New password" type="password" value=${pw} onInput=${setPw} supporting="At least 6 characters" />
      <${TextField} label="New password again" type="password" value=${pw2} onInput=${setPw2} />
      ${pw2 && pw !== pw2 && html`<div class="small" style="color:var(--danger)">The passwords don't match.</div>`}
      ${err && html`<div class="small" style="color:var(--danger)">${err}</div>`}
      <button class="btn block" disabled=${busy || pw.length < 6 || pw !== pw2} onClick=${save}>Save password</button>
      <button class="btn text block" onClick=${() => signOut()}>Cancel and sign out</button>
    </div>
  </div>`;
}

const SCREENS = [['home', 'Home', 'house'], ['trends', 'Trends', 'chart-line'], ['logs', 'Logs', 'list'], ['settings', 'Settings', 'settings']];

function ZoneSwitcher({ all, value, onChange }) {
  const total = zoneList(all).reduce((a, z) => a + z.areaM2, 0);
  return html`<select class="zone-pick" aria-label="Zone" value=${String(value)}
    onChange=${e => onChange(+e.target.value)}>
    <option value=${String(ALL_ZONES)}>All areas (${num(total, 0)} m²)</option>
    ${zoneList(all).map(z => html`<option value=${String(z.id)}>${z.name} (${num(z.areaM2, 0)} m²)</option>`)}</select>`;
}

const SKIPPED = 'turfpilot-setup-skipped'; // on this device: 'card' = Home offers to finish it, 'hidden' = that card was closed

function App() {
  const st = useStore();
  const [screen, setScreen] = useState('home');
  const [logTab, setLogTab] = useState(0);
  const [edit, setEdit] = useState(null); // { tab, id, zone }
  const [report, setReport] = useState(false);
  const [planLog, setPlanLog] = useState(null); // season planner item being logged
  const [planInput, setPlanInput] = useState(null); // Plan input: { item, date }
  const [work, setWork] = useState(null); // Lawn work: { item, group, log, date }, see WorkDialog
  const [viewZone, setViewZone] = useState(ALL_ZONES); // Trends + Logs zone; starts on All areas
  const [setup, setSetup] = useState(false); // guided setup, run again from Settings or the Home card
  const [skipped, setSkipped] = useState(() => { try { return localStorage.getItem(SKIPPED) || ''; } catch (_) { return ''; } });
  const skip = v => { setSkipped(v); try { v ? localStorage.setItem(SKIPPED, v) : localStorage.removeItem(SKIPPED); } catch (_) { /* private mode */ } };
  const all = st.data;
  useEffect(() => applyTheme(all.settings.themeMode), [all.settings.themeMode]);
  useEffect(() => { if (st.ready) refreshWeather(false, 30); }, [all.settings.latitude, all.settings.longitude]);
  useEffect(() => { if (st.error) { toast(st.error); st.error = null; } }, [st.error]);
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'visible') refreshWeather(false, 30); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  // A new lawn starts with the setup. On an account, only once its saved lawn has had the chance to come down.
  const blank = needsSetup(all) && !skipped, waiting = blank && !!st.session && !st.sync.at;
  useEffect(() => { if (st.ready && waiting) syncSoon(0); }, [st.ready, waiting]);
  if (!st.ready) return null;
  if (configured && !st.session) return html`<${Login} /><${Toaster} />`;
  if (configured && st.recovery) return html`<${NewPassword} /><${Toaster} />`;
  if (waiting && st.sync.status !== 'error') return html`<div class="login center"><div class="spin" style="margin:40px auto 12px"></div><p class="muted">Checking your account for a saved lawn…</p></div>`;
  if (setup || (blank && !waiting)) {
    const leave = done => { setSetup(false); if (done) skip(''); else if (blank) skip('card'); setScreen('home'); window.scrollTo(0, 0); };
    return html`<${SetupScreen} data=${all} today=${today()} onLeave=${leave} /><${Toaster} />`;
  }

  const zone = currentZone(all);
  const data = forZone(all, zone);
  const vzId = zoneList(all).some(z => z.id === viewZone) ? viewZone : ALL_ZONES;
  const view = forView(all, vzId);
  const engine = new Engine(st.wx, data.settings, today());
  const go = (sc, tab) => { if (tab != null) setLogTab(tab); setScreen(sc); window.scrollTo(0, 0); };
  const openEdit = (tab, id) => setEdit({ tab, id, zone: screen === 'logs' ? vzId : zone.id });
  const close = () => setEdit(null);
  const put = (key, item) => { update(d => ({ ...d, [key]: [...d[key].filter(x => x.id !== item.id), item] })); close(); };
  const onLocationChanged = () => { clearTimeout(locTimer.t); locTimer.t = setTimeout(() => refreshWeather(true), 1500); };

  // zones = the ones a Today job still has to do, when that isn't everything the item is for
  const onLogPlan = (p, zoneId = planZoneIds(p)[0], zones = planZoneIds(p)) => {
    if (p.kind === 'PGR') { setEdit({ tab: 0, id: null, zone: zoneId }); return; }
    // A planned input is a one-off, so its log starts with the product's own reminder.
    const pr = p.kind === 'INPUT' && findProduct(all.products, st.library || [], p.productId);
    setPlanLog({ item: p, zones, entry: { ...planEntry(all, p, today(), zones), zoneId, ...(pr ? { reminderMode: pr.reminderMode, intervalDays: pr.intervalDays || 0 } : {}) }, title: p.kind === 'INPUT' ? `Log ${p.product}` : null });
  };
  const savePlanInput = p => {
    const was = (all.plan || []).find(x => x.id === p.id);
    update(d => { const n = { ...d, plan: [...(d.plan || []).filter(x => x.id !== p.id), p] }; return was ? clearMarks(n, [`plan-${p.id}`]) : n; }); // the day set here wins over an earlier Reschedule
    setPlanInput(null);
    toast(`${p.product} planned for ${p.date === today() ? 'today' : fmt.pretty(p.date)}`);
  };
  const deletePlanInput = p => {
    update(d => ({ ...d, plan: (d.plan || []).filter(x => x.id !== p.id) })); setPlanInput(null);
    toast(`${p.product} taken off the plan`, { label: 'Undo', run: () => update(d => ({ ...d, plan: [...(d.plan || []).filter(x => x.id !== p.id), p] })) });
  };
  const openWork = o => setWork({ ...o, zone: multiZone(all) ? (screen === 'logs' ? vzId : zone.id) : 0 });
  const saveWork = (works, gone) => {
    const ids = [...works.map(w => w.id), ...gone], open = works.filter(w => !w.done);
    // The days set here win over an earlier Reschedule.
    update(d => clearMarks({ ...d, works: [...(d.works || []).filter(x => !ids.includes(x.id)), ...works] }, ids.map(id => `work-${id}`)));
    const name = works[0].group && works.length > 1 ? 'Renovation' : workJob(works[0].job).label;
    toast(open.length ? `${name} planned` : `${name} saved`); setWork(null);
  };
  const deleteWork = (works, name) => { const ids = works.map(w => w.id);
    update(d => ({ ...d, works: d.works.filter(x => !ids.includes(x.id)) })); setWork(null);
    toast(`${name} deleted`, { label: 'Undo', run: () => update(d => ({ ...d, works: [...d.works.filter(x => !ids.includes(x.id)), ...works] })) });
  };
  const watered = (mm, zoneIds) => {
    const base = newId();
    update(d => ({ ...d, water: [...d.water, ...zoneIds.map((zoneId, i) => ({ id: base + i, date: today(), mm, notes: 'Watering plan', zoneId, photos: [], areaM2: areaFor(d, zoneId) }))] }));
    toast(`Logged ${mm} mm of irrigation`, { label: 'Undo', run: () => update(d => ({ ...d, water: d.water.filter(w => !(w.id >= base && w.id < base + zoneIds.length)) })) });
  };
  // "Log it" on the Today card: the usual log dialog, filled in for the job.
  const onLogJob = (j, item1) => {
    if (j.kind === 'work') { openWork({ item: item1 || all.works.find(w => `work-${w.id}` === j.keys[0]), log: true }); return; }
    const { zoneId, zones, item, entry } = j.log;
    if (j.kind === 'water') watered(j.mm, zones);
    else if (j.kind === 'pgr') setEdit({ tab: 0, id: null, zone: zoneId });
    else if (j.kind === 'mow') setEdit({ tab: 1, id: null, zone: zoneId, zones, height: j.height });
    else if (entry) setPlanLog({ item, zones, entry: { ...reapply(all, entry, zones), zoneId, id: newId(), date: today(), notes: '', photos: [], reminderDone: false }, title: `Log ${entry.product}` });
    else onLogPlan(item, zoneId, zones);
  };
  let dialog = null;
  if (work) dialog = html`<${WorkDialog} ...${work} all=${all} onSave=${saveWork} onClose=${() => setWork(null)}
    onDelete=${!work.log && (work.item || work.group) ? () => deleteWork(work.group || [work.item], work.group ? 'Renovation' : workJob(work.item.job).label) : null} />`;
  else if (planInput) dialog = html`<${PlanInputDialog} initial=${planInput.item} date=${planInput.date} all=${all} library=${st.library || []}
    onSave=${savePlanInput} onDelete=${planInput.item && (() => deletePlanInput(planInput.item))} onClose=${() => setPlanInput(null)} />`;
  else if (planLog) {
    const { item, entry, title, zones } = planLog;
    dialog = html`<${InputDialog} initial=${entry} all=${all} wx=${st.wx} zone=${entry.zoneId} zones=${zones} library=${st.library} recent=${[]} planned=${!!item && item.kind === 'INPUT'} title=${title || `Log planned ${planKind(item).label.toLowerCase()}`}
      onClose=${() => setPlanLog(null)}
      onSave=${(es, np) => { update(d => ({ ...d, inputs: [...d.inputs.filter(x => x.id !== es[0].id), ...es], products: np ? [...d.products, np] : d.products,
        plan: (d.plan || []).map(x => (item && x.id === item.id ? { ...x, loggedId: es[0].id } : x)) })); setPlanLog(null); }} />`;
  } else if (edit) {
    const t = edit.tab;
    if (t === 0) dialog = html`<${PrimoDialog} initial=${all.primo.find(x => x.id === edit.id)} all=${all} wx=${st.wx} zone=${edit.zone} settings=${data.settings}
      lastRate=${(latest(data.primo) || {}).rateMlPer100m2} onSave=${p => put('primo', p)} onClose=${close} />`;
    else if (t === 1) dialog = html`<${MowDialog} initial=${all.mows.find(x => x.id === edit.id)} all=${all} zone=${edit.zone}
      defaultHeight=${edit.height ?? (latest(data.mows) || {}).heightMm ?? targetHeight(all, currentZone(all))} onSave=${ms => { // one log per zone
        update(d => ({ ...d, mows: [...d.mows.filter(x => x.id !== ms[0].id), ...ms] })); close(); }}
      zones=${edit.zones} onClose=${close} />`;
    else if (t === 2) {
      const seen = new Set();
      const recent = [...data.inputs].sort((a, b) => b.date.localeCompare(a.date)).filter(e => { const k = e.product.trim().toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
      dialog = html`<${InputDialog} initial=${all.inputs.find(x => x.id === edit.id)} all=${all} wx=${st.wx} zone=${edit.zone} library=${st.library} recent=${recent} onClose=${close}
        onSave=${(es, np) => { update(d => ({ ...d, inputs: [...d.inputs.filter(x => x.id !== es[0].id), ...es], products: np ? [...d.products, np] : d.products })); close(); }} />`;
    } else if (t === 4) dialog = html`<${ProductDialog} initial=${all.products.find(x => x.id === edit.id)} all=${all} onClose=${close}
      onSave=${(p, pgr) => { update(d => { const cur = d.settings.pgrProductId || 0;
        const pgrId = pgr ? p.id : String(cur) === String(p.id) ? 0 : cur;
        return { ...d, products: [...d.products.filter(x => x.id !== p.id), p], settings: { ...d.settings, pgrProductId: pgrId } }; }); close(); }} />`;
    else dialog = html`<${WaterDialog} initial=${all.water.find(x => x.id === edit.id)} all=${all} zone=${edit.zone} onSave=${w => put('water', w)} onClose=${close} />`;
  }

  const title = screen === 'home' ? 'Turf Pilot' : SCREENS.find(x => x[0] === screen)[1];
  const syncing = st.sync.status === 'syncing';
  return html`<div class="shell">
    <header class="top">
      <div class="grow"><h1>${title}</h1>
        ${multiZone(all) && screen !== 'settings' && screen !== 'home' ? html`<${ZoneSwitcher} all=${all} value=${vzId} onChange=${setViewZone} />`
          : screen === 'home' ? html`<div class="sub">${all.settings.locationName}${st.wx && st.wx.currentTemp != null ? ` · ${num(st.wx.currentTemp, 0)}°C now` : ''}</div>` : null}</div>
      ${st.session && html`<span title=${st.sync.error || ''} style=${{ color: st.sync.status === 'error' ? 'var(--danger)' : 'var(--muted)' }}><${Icon} name=${st.sync.status === 'error' ? 'cloud-off' : syncing ? 'cloud-upload' : 'cloud'} /></span>`}
      ${(screen === 'trends' || screen === 'logs') && html`<button class="iconbtn" aria-label="Create report" title="Create report" onClick=${() => setReport(true)}><${Icon} name="file-text" /></button>`}
      ${st.loading ? html`<div class="spin" style="margin:9px"></div>` : html`<button class="iconbtn" aria-label="Refresh" onClick=${() => refreshWeather(true)}><${Icon} name="refresh-cw" /></button>`}
    </header>
    <main>
      ${screen === 'home' && skipped === 'card' && untouched(all) && html`<${SetupCard} onOpen=${() => setSetup(true)} onHide=${() => skip('hidden')} />`}
      ${screen === 'home' && html`<${HomeScreen} data=${data} all=${all} wx=${st.wx} engine=${engine} go=${go} edit=${openEdit} onLogJob=${onLogJob} onPlanInput=${setPlanInput} onWork=${openWork}
        onSelectZone=${id => update(d => ({ ...d, settings: { ...d.settings, selectedZoneId: id } }))}
        onWatered=${mm => watered(mm, [multiZone(all) ? zone.id : ALL_ZONES])} />`}
      ${screen === 'trends' && html`<${TrendsScreen} data=${view} all=${all} engine=${engine} zone=${zoneList(all).find(z => z.id === vzId) || currentZone(all)} />`}
      ${screen === 'logs' && html`<${LogsScreen} data=${view} all=${all} engine=${engine} zoneId=${vzId} tab=${logTab} setTab=${setLogTab} edit=${openEdit} onLogPlan=${onLogPlan} onPlanInput=${setPlanInput} onWork=${openWork} onDeleteWork=${deleteWork} />`}
      ${screen === 'settings' && html`<${SettingsScreen} data=${all} onLocationChanged=${onLocationChanged} onSetup=${() => { setSetup(true); window.scrollTo(0, 0); }} />`}
    </main>
    <nav class="bottom" aria-label="Screens">${SCREENS.map(([id, l, ic]) => html`<button class=${screen === id ? 'on' : ''} aria-current=${screen === id ? 'page' : null} onClick=${() => go(id)}><span class="pill"><${Icon} name=${ic} /></span>${l}</button>`)}</nav>
    ${dialog}${report && html`<${ReportDialog} all=${all} zoneId=${vzId} onClose=${() => setReport(false)} />`}<${Toaster} /><${PhotoViewer} />
  </div>`;
}

(async () => {
  try { await init(); } catch (e) {
    // Never go on with an empty lawn here: it would look like everything was deleted.
    document.getElementById('app').innerHTML = '<div class="login center"><h1>Turf Pilot</h1><p>The logs saved on this device could not be opened. Close other Turf Pilot tabs, then try again. Your logs are safe.</p><button class="btn" onclick="location.reload()">Try again</button></div>';
    return;
  }
  await loadLibraryCache().catch(() => {});
  applyTheme(state.data.settings.themeMode);
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme(state.data.settings.themeMode));
  await initAuth();
  render(html`<${App} />`, document.getElementById('app'));
  refreshWeather(false, 30);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
