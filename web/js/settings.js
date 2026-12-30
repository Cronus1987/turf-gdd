import { html, useState, useEffect, useWide, HD, Unfolded, Card, Icon, Select, Segments, Switch, SettingNumber, TextField, Confirm, Modal, toast } from './ui.js';
import { newId, removeZone, setZoneArea, stampAreas, nSeasonMonth, plannerMonth, num, fmt, fmtMin, MODEL_PRESETS, presetOf, DEFAULT_N_TARGET, zoneList, ALL_ZONES, normalise, multiZone, zoneModel, mowProfile, mowRangeText, DISEASES, DEFAULT_DOLLAR_SPOT_PCT } from './engine.js';
import { state, update, replaceData, today } from './store.js';
import { backupName, isBackup } from './logview.js';
import { signOut, syncNow, changeEmail, setNewPassword, confirmPassword, deleteAccount, sb, reloadLibrary } from './sync.js';
import { publishLibrary } from './library.js';
import { pushSupported, enablePush, disablePush, currentSubscription, requestServer, lastRun, isIos, isStandalone } from './push.js';
import { ZoneDialog } from './dialogs.js';
import { soilOf } from './irrigation.js';
import { TREND_RANGES } from './trends.js';
import { searchPlaces, nameFor, currentPosition, geoSupported } from './geo.js';

const setS = f => update(d => ({ ...d, settings: f(d.settings) }));
const hourLabel = h => `${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 ? 'am' : 'pm'}`;

function SyncCard() {
  const { session, sync } = state;
  const [dlg, setDlg] = useState(null);
  const close = () => setDlg(null);
  return html`<${Card} title="Account & sync" fold="set-account" icon="cloud">
    <div class="row"><div class="grow"><div>${session.user.email}</div>
      <div class="small muted">${sync.status === 'syncing' ? 'Syncing…' : sync.status === 'error' ? `Sync problem: ${sync.error}` : sync.at ? `Synced ${new Date(sync.at).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' })}` : 'Not synced yet'}</div></div>
      ${sync.status === 'syncing' ? html`<div class="spin"></div>` : html`<${Icon} name=${sync.status === 'error' ? 'cloud-off' : 'check'} style=${{ color: sync.status === 'error' ? 'var(--danger)' : 'var(--primary)' }} />`}</div>
    ${session.user.new_email && html`<p class="small">Waiting for you to confirm the change to ${session.user.new_email}. Check that inbox.</p>`}
    <p class="small muted">Your logs, products, zones, settings and photos sync with the Android app when both are signed in to this account.</p>
    <div class="row wrap"><button class="btn tonal" onClick=${() => { syncNow(); reloadLibrary(); }}><${Icon} name="refresh-cw" />Sync now</button>
      <button class="btn outline" onClick=${() => signOut()}><${Icon} name="log-out" />Sign out</button></div>
    <div class="row wrap" style="margin-top:4px">
      <button class="btn text" onClick=${() => setDlg('password')}>Change password</button>
      <button class="btn text" onClick=${() => setDlg('email')}>Change email</button>
      <button class="btn text" style="color:var(--danger)" onClick=${() => setDlg('delete')}>Delete account</button></div>
    ${dlg === 'password' && html`<${PasswordDialog} onClose=${close} />`}
    ${dlg === 'email' && html`<${EmailDialog} onClose=${close} />`}
    ${dlg === 'delete' && html`<${DeleteAccountDialog} onClose=${close} />`}
  <//>`;
}

function LibraryCard() {
  const { library, libraryOwner, libraryAt, libraryError, data } = state;
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const mine = data.products.length;
  const publish = async () => {
    setAsk(false); setBusy(true);
    try { const n = await publishLibrary(sb, state.data.products); toast(`Shared library updated: ${n} products`); }
    catch (e) { toast(`Couldn't publish: ${e.message || e}`); }
    setBusy(false);
  };
  const when = libraryAt ? new Date(libraryAt).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : null;
  return html`<${Card} title="Shared product library" fold="set-library" folded summary=${'Products everyone using Turf Pilot can pick'} icon="users">
    <div>${library.length ? `${library.length} products shared with everyone using Turf Pilot` : 'The shared library is empty.'}</div>
    <div class="small muted">${libraryError ? html`<span style="color:var(--danger)">Couldn't load it: ${libraryError}</span>` : when ? `Checked ${when}` : 'Not loaded yet'}</div>
    <p class="small muted">Library products show in Logs > Products and when you log an input. Their rates come from the brands' websites, so the app asks you to check the label every time one is picked. Copy one to your products to change its rate or price.</p>
    ${libraryOwner && html`<hr /><div class="strong">You manage this library</div>
      <p class="small muted">Edit or import your own products first, then publish. Everyone gets your ${mine} products in place of the current library. Their own products and copies aren't touched.</p>
      <div class="row wrap"><button class="btn tonal" disabled=${busy || !mine} onClick=${() => setAsk(true)}><${Icon} name="upload" />${busy ? 'Publishing…' : 'Publish my products to the library'}</button></div>`}
    ${ask && html`<${Confirm} title="Publish to the shared library?" okText="Publish" onOk=${publish} onClose=${() => setAsk(false)}
      text=${`This replaces the shared library (${library.length} products) with your ${mine} products. Everyone signed in will see them.`} />`}
  <//>`;
}

function AccountDialog({ title, okText, danger, canOk, onOk, onClose, children }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const ok = async () => {
    setBusy(true); setErr(null);
    try { await onOk(); onClose(); } catch (e) { setErr(e.message || String(e)); setBusy(false); }
  };
  return html`<${Modal} title=${title} keep onClose=${onClose} actions=${html`
    <button class="btn text" disabled=${busy} onClick=${onClose}>Cancel</button>
    <button class=${danger ? 'btn danger' : 'btn save'} disabled=${busy || !canOk} onClick=${ok}>${busy ? 'Working…' : okText}</button>`}>
    <div class="col">${children}${err && html`<div class="small" style="color:var(--danger)">${err}</div>`}</div><//>`;
}

function PasswordDialog({ onClose }) {
  const [cur, setCur] = useState(''); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  return html`<${AccountDialog} title="Change password" okText="Save" onClose=${onClose} canOk=${cur && pw.length >= 6 && pw === pw2}
    onOk=${async () => { await confirmPassword(cur); await setNewPassword(pw); toast('Password changed. Use it on your phone too.'); }}>
    <${TextField} label="Current password" type="password" value=${cur} onInput=${setCur} />
    <${TextField} label="New password" type="password" value=${pw} onInput=${setPw} supporting="At least 6 characters" />
    <${TextField} label="New password again" type="password" value=${pw2} onInput=${setPw2} />
    ${pw2 && pw !== pw2 && html`<div class="small" style="color:var(--danger)">The passwords don't match.</div>`}
  <//>`;
}

function EmailDialog({ onClose }) {
  const [email, setEmail] = useState(''); const [cur, setCur] = useState('');
  return html`<${AccountDialog} title="Change email" okText="Send link" onClose=${onClose} canOk=${email.includes('@') && cur}
    onOk=${async () => { await confirmPassword(cur); await changeEmail(email.trim()); toast('Check your new inbox (and the old one) for a confirmation link.'); }}>
    <p class="small muted">We'll email a link to the new address. The change happens once you open it. Your logs stay as they are.</p>
    <${TextField} label="New email" type="email" value=${email} onInput=${setEmail} />
    <${TextField} label="Current password" type="password" value=${cur} onInput=${setCur} />
  <//>`;
}

function DeleteAccountDialog({ onClose }) {
  const [cur, setCur] = useState(''); const [word, setWord] = useState('');
  return html`<${AccountDialog} title="Delete account?" okText="Delete forever" danger onClose=${onClose} canOk=${cur && word.trim().toUpperCase() === 'DELETE'}
    onOk=${async () => {
      await confirmPassword(cur);
      await disablePush().catch(() => {});
      await deleteAccount();
      toast('Your account and its cloud data are deleted.');
    }}>
    <p class="small">This permanently deletes your account and everything stored in the cloud: logs, products, zones, settings, photos and iPad reminders. It also clears Turf Pilot on this device. It can't be undone.</p>
    <p class="small muted">The Android app keeps its own copy of your logs on the phone until you remove them there. Make a backup first if you want one.</p>
    <${TextField} label="Password" type="password" value=${cur} onInput=${setCur} />
    <${TextField} label="Type DELETE to confirm" value=${word} onInput=${setWord} />
  <//>`;
}

function PushCard({ s }) {
  const [sub, setSub] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState(null);
  const refresh = () => { currentSubscription().then(x => setSub(x)).catch(() => setSub(null)); lastRun().then(setRun).catch(() => {}); };
  useEffect(refresh, []);
  const act = async (f, msg) => { setBusy(true); try { await f(); if (msg) toast(msg); } catch (e) { toast(e.message || String(e)); } setBusy(false); refresh(); };
  const supported = pushSupported();
  return html`<${Card} title="Notifications on this device" fold="set-push" folded summary=${sub ? `On, summary at ${fmtMin(s.notifyHour * 60)}` : sub === null ? 'Off' : ''} icon="bell">
    ${!supported ? html`<p class="small">${isIos() && !isStandalone() ? 'To get reminders on this iPad, add Turf Pilot to your Home Screen (Share, then Add to Home Screen) and open it from there.' : 'This browser does not support notifications.'}</p>`
      : html`<p class="small muted">One summary each morning at your daily check time, with the day's jobs and any warnings. Nothing is sent on a day with nothing to do. It works even when the app is closed, and your phone sends its own.</p>
      <div class="row wrap">
        ${sub ? html`<button class="btn tonal" disabled=${busy} onClick=${() => act(() => requestServer('test'), 'Test sent. It should arrive within 2 minutes.')}>Test</button>
          <button class="btn tonal" disabled=${busy} onClick=${() => act(() => requestServer('check'), 'Checking. If there is anything to do today, the summary arrives within 2 minutes.')}>Check now</button>
          <button class="btn outline" disabled=${busy} onClick=${() => act(disablePush, 'Notifications turned off on this device')}>Turn off</button>`
        : html`<button class="btn" disabled=${busy || sub === undefined} onClick=${() => act(enablePush, 'Notifications are on')}><${Icon} name="bell-ring" />Turn on notifications</button>`}
      </div>
      ${run && html`<p class="tiny muted">${run.last_date ? `Last daily check: ${fmt.pretty(run.last_date)}` : ''}${run.last_error ? ` · Last error: ${run.last_error}` : ''}</p>`}`}
    <hr />
    <${Switch} title="PGR reapply" sub="When the growing degree day interval is reached" checked=${s.primoNotify} onChange=${v => setS(x => ({ ...x, primoNotify: v }))} />
    <${Switch} title="Fertiliser & amendments" sub="When an input with a reminder or a planned item is due, and when stock runs low" checked=${s.inputNotify} onChange=${v => setS(x => ({ ...x, inputNotify: v }))} />
    <${Switch} title="Weather alerts" sub="Frost and heat the day before (with what to hold off on), heavy rain near a PGR due date" checked=${s.weatherAlerts} onChange=${v => setS(x => ({ ...x, weatherAlerts: v }))} />
    <${Switch} title="Seasonal timing alerts" sub="Spring pre-emergent (soil 13°C) and autumn spring dead spot / winter grass window" checked=${s.soilAlerts} onChange=${v => setS(x => ({ ...x, soilAlerts: v }))} />
    <${Switch} title="Watering days" sub="When the watering plan says to water" checked=${s.waterNotify !== false} onChange=${v => setS(x => ({ ...x, waterNotify: v }))} />
    <${Switch} title="Smart mow reminder" sub="On the day the mowing guide says the grass needs a cut (one-third rule)" checked=${!!s.mowReminderSmart} onChange=${v => setS(x => ({ ...x, mowReminderSmart: v }))} />
    <div class="row top mt">${!s.mowReminderSmart && html`<${SettingNumber} label="Mow reminder after" value=${s.mowReminderDays} suffix="days" supporting="0 = off" min=${0} max=${60} decimal=${false} onSet=${v => setS(x => ({ ...x, mowReminderDays: Math.round(v) }))} />`}
      <${Select} label="Morning summary time" options=${[...Array(17).keys()].map(i => i + 5)} value=${s.notifyHour} display=${hourLabel} onChange=${h => setS(x => ({ ...x, notifyHour: h }))} /></div>
    <p class="tiny muted">These settings are shared with the Android app.</p>
  <//>`;
}

/** Town search and "use my location". onChoose(name, latitude, longitude). */
export function PlaceSearch({ onChoose }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(null); // 'search' | 'gps'
  const [err, setErr] = useState('');
  const choose = (name, latitude, longitude) => { onChoose(name, latitude, longitude); setResults(null); setQ(''); setErr(''); };
  const search = async () => {
    if (q.trim().length < 2) return;
    setBusy('search'); setErr('');
    try { const r = await searchPlaces(q); setResults(r); if (!r.length) setErr(`No towns found for "${q.trim()}". Check the spelling or try a nearby town.`); }
    catch (_) { setErr("Couldn't search right now. Check your internet connection."); }
    setBusy(null);
  };
  const useGps = async () => {
    setBusy('gps'); setErr(''); setResults(null);
    try { const p = await currentPosition(); choose(await nameFor(p.latitude, p.longitude), p.latitude, p.longitude); }
    catch (e) { setErr(e.message); }
    setBusy(null);
  };
  return html`<div>
    <div class="row" style="align-items:flex-end">
      <div class="grow"><label class="field"><span>Search for your town or suburb</span>
        <input type="search" enterkeyhint="search" value=${q} placeholder="e.g. Dubbo or 2830" autocomplete="off"
          onInput=${e => setQ(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); search(); } }} /></label></div>
      <button class="btn tonal" style="min-height:44px;padding:10px 14px" disabled=${busy || q.trim().length < 2} onClick=${search} aria-label="Search">
        ${busy === 'search' ? html`<div class="spin" style="width:18px;height:18px"></div>` : html`<${Icon} name="search" />`}</button>
    </div>
    ${results && results.length > 0 && html`<div class="place-results">${results.map(r => html`
      <button class="list-item place" onClick=${() => choose(r.label, r.latitude, r.longitude)}>
        <${Icon} name="map-pin" /><div class="grow"><div>${r.label}</div><div class="tiny muted">${r.detail}</div></div></button>`)}</div>`}
    ${geoSupported() && html`<button class="btn outline mt" disabled=${!!busy} onClick=${useGps}>
      ${busy === 'gps' ? html`<div class="spin" style="width:18px;height:18px"></div>` : html`<${Icon} name="locate-fixed" />`}Use my location</button>`}
    ${err && html`<p class="small" style="color:var(--danger)">${err}</p>`}
  </div>`;
}

function LocationCard({ s, onLocationChanged }) {
  const [loc, setLoc] = useState(s.locationName);
  useEffect(() => setLoc(s.locationName), [s.locationName]);
  const choose = (name, latitude, longitude) => {
    setLoc(name); setS(x => ({ ...x, locationName: name, latitude, longitude })); onLocationChanged();
    toast(`Location set to ${name}`);
  };
  return html`<${Card} title="Location" fold="set-location" folded summary=${s.locationName} icon="map-pin">
    <${PlaceSearch} onChoose=${choose} />
    <div class="mt"><${TextField} label="Name" value=${loc} onInput=${v => { setLoc(v); setS(x => ({ ...x, locationName: v })); }} /></div>
    <div class="row top mt"><${SettingNumber} label="Latitude" value=${s.latitude} min=${-90} max=${90} onSet=${v => { setS(x => ({ ...x, latitude: v })); onLocationChanged(); }} />
      <${SettingNumber} label="Longitude" value=${s.longitude} min=${-180} max=${180} onSet=${v => { setS(x => ({ ...x, longitude: v })); onLocationChanged(); }} /></div>
    <button class="btn text" onClick=${() => choose('Dubbo, NSW', -32.25, 148.60)}>Reset to Dubbo</button>
    <p class="tiny muted">Search finds the town centre. For your exact yard, tap "Use my location" while you're at home, or type the coordinates.</p>
  <//>`;
}

/** What a restore does, with how many logs made since the backup would go. */
export function restoreText(now, backup, synced) {
  const lost = ['primo', 'mows', 'inputs', 'water', 'works'].reduce((n, k) => { const ids = new Set((backup[k] || []).map(e => e.id)); return n + (now[k] || []).filter(e => !ids.has(e.id)).length; }, 0);
  return `This replaces all current logs and settings with the backup.${lost ? ` ${lost} ${lost === 1 ? "log that isn't" : "logs that aren't"} in the backup will be deleted.` : ''}${synced ? ' The change syncs to your account and your other devices.' : ''}`;
}
const zoneGrassLabel = (z, lawn) => (!z.modelPreset ? `Lawn default (${presetOf(lawn.modelPreset).short})`
  : (m => `${presetOf(z.modelPreset).short} · base ${num(m.baseTempC)}°C, ${num(m.reapplyGdd)} GDD`)(zoneModel(lawn, z)));

export function SettingsScreen({ data, onLocationChanged, onSetup }) {
  const s = data.settings;
  const preset = presetOf(s.modelPreset);
  const [zone, setZone] = useState(null);
  const [pending, setPending] = useState(null);
  const [delZone, setDelZone] = useState(null);
  const wide = useWide(), hd = useWide(HD);
  const [open, setOpen] = useState(null); // wide screens: the part shown on the right
  const times = [...Array(40).keys()].map(i => (i + 8) * 30);
  // A window has to end after it starts, or it never comes up.
  const from = (a, b) => v => setS(x => ({ ...x, [a]: v, [b]: x[b] > v ? x[b] : Math.min(v + 120, times[times.length - 1]) }));
  const later = v => times.filter(t => t > v), starts = times.slice(0, -1);
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = backupName(today()); a.click();
  };
  const importJson = e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    f.text().then(t => { try { const d = JSON.parse(t); if (!isBackup(d)) throw new Error(); setPending(d); } catch (_) { toast("That isn't a Turf Pilot .json backup"); } });
  };
  const guided = html`<button class="rp-entry" onClick=${onSetup}><${Icon} name="sprout" /><div class="grow">Guided setup<div class="small">Go through location, grass, soil and reminders again</div></div><${Icon} name="chevron-right" /></button>`;
  // Each part has its own title and icon. The ones that are their own component carry a copy for the list on wide screens.
  const parts = html`
    ${state.session && html`<${SyncCard} title="Account & sync" icon="cloud" summary=${state.session.user.email} />`}
    ${state.session && html`<${LibraryCard} title="Shared product library" icon="users" summary="Products everyone can pick" />`}
    <${PushCard} s=${s} title="Notifications" icon="bell" summary=${`Summary at ${fmtMin(s.notifyHour * 60)}`} />
    <${LocationCard} s=${s} onLocationChanged=${onLocationChanged} title="Location" icon="map-pin" summary=${s.locationName} />
    <${Card} title="GDD model" fold="set-model" folded summary=${`${preset.short}, reapply at ${num(s.reapplyGdd)} GDD`} icon="flask-conical">
      ${multiZone(data) && html`<p class="small muted">This is the lawn default. Give a zone its own grass under Lawn zones.</p>`}
      <${Select} label="Grass type" options=${MODEL_PRESETS} value=${preset} display=${p => p.label}
        onChange=${p => setS(x => (p.id === 'custom' ? { ...x, modelPreset: p.id } : { ...x, modelPreset: p.id, baseTempC: p.base, reapplyGdd: p.threshold }))} />
      <p class="small muted">${preset.note}</p>
      <div class="row top"><${SettingNumber} label="Base temp" value=${s.baseTempC} suffix="°C" min=${-5} max=${20} onSet=${v => setS(x => ({ ...x, baseTempC: v, modelPreset: 'custom' }))} />
        <${SettingNumber} label="Reapply at" value=${s.reapplyGdd} suffix="GDD" min=${20} max=${2000} onSet=${v => setS(x => ({ ...x, reapplyGdd: v, modelPreset: 'custom' }))} /></div>
      <div class="mt"><${SettingNumber} label="Early warning at" value=${s.warnPercent} suffix="% of interval" min=${50} max=${100} decimal=${false} onSet=${v => setS(x => ({ ...x, warnPercent: Math.round(v) }))} /></div>
      <p class="tiny muted">Daily GDD = max(0, (max temp + min temp) ÷ 2 − base). Summed from the day of application.</p>
    <//>
    <${Card} title="Lawn zones" fold="set-zones" folded summary=${zoneList(data).map(z => z.name).join(', ')} icon="layers" action=${html`<button class="btn text" onClick=${() => setZone({ id: 0, name: '', areaM2: 50 })}>Add</button>`}>
      <p class="small muted">Split your lawn into zones (e.g. front and back) if you treat them differently. Each zone has its own area, grass type, PGR cycle, watering plan and logs. Entries logged to "All zones" count for every zone.</p>
      ${zoneList(data).map(z => html`<div class="list-item"><div class="grow"><div>${z.name}</div><div class="small muted">${num(z.areaM2)} m²${multiZone(data) ? ' · ' + zoneGrassLabel(z, s) : ''} · ${soilOf(z.soil).label} soil${z.sprinklerMmHr > 0 ? ` · ${num(z.sprinklerMmHr, 1)} mm/h` : ''}</div></div>
        <button class="iconbtn" aria-label=${`Edit ${z.name}`} onClick=${() => setZone(z)}><${Icon} name="pencil" /></button>
        ${zoneList(data).length > 1 && html`<button class="iconbtn" aria-label=${`Delete ${z.name}`} onClick=${() => setDelZone(z)}><${Icon} name="trash-2" /></button>`}</div>`)}
    <//>
    <${Card} title="Nitrogen budget" fold="set-nitrogen" folded summary=${`${num(s.nTargetKgPer100m2 > 0 ? s.nTargetKgPer100m2 : DEFAULT_N_TARGET)} kg N/100 m² a year`} icon="leaf">
      <${SettingNumber} label="Yearly target" value=${s.nTargetKgPer100m2} suffix="kg N / 100 m²" min=${0} max=${10}
        supporting=${`0 = default ${num(DEFAULT_N_TARGET)} kg (Lawn Solutions Australia's maximum for TifTuf). Guided setup fills in a university figure for other grasses.`} onSet=${v => setS(x => ({ ...x, nTargetKgPer100m2: v }))} />
      <div class="mt"><${Select} label="Season starts" options=${[...Array(13).keys()]} value=${s.nSeasonStartMonth} display=${m => (m ? fmt.month(m) : `Same as the planner (${fmt.month(plannerMonth(s.latitude))})`)} onChange=${v => setS(x => ({ ...x, nSeasonStartMonth: v }))} /></div>
      ${nSeasonMonth(s) !== plannerMonth(s.latitude) && html`<p class="small muted">Your nitrogen year starts in ${fmt.month(nSeasonMonth(s))}, but the season planner starts in ${fmt.month(plannerMonth(s.latitude))}, so their nitrogen totals won't line up.</p>
        <button class="btn text" onClick=${() => setS(x => ({ ...x, nSeasonStartMonth: 0 }))}>Match the planner</button>`}
    <//>
    <${Card} title="Heat and frost stress" fold="set-stress" folded summary=${s.stressAlerts ? `Hold PGR from ${num(s.pgrHeatC)}°C, frost at ${num(s.frostC)}°C` : 'Off'} icon="thermometer">
      <${Switch} title="Stress watch" sub="Home card, forecast markers, log warnings and notifications" checked=${s.stressAlerts} onChange=${v => setS(x => ({ ...x, stressAlerts: v }))} />
      ${s.stressAlerts && html`<div class="col mt">
        <${SettingNumber} label="Hold herbicide from" value=${s.herbHeatC} suffix="°C high" min=${20} max=${50} onSet=${v => setS(x => ({ ...x, herbHeatC: v }))} />
        <${SettingNumber} label="Hold PGR from" value=${s.pgrHeatC} suffix="°C high" min=${20} max=${50} onSet=${v => setS(x => ({ ...x, pgrHeatC: v }))} />
        <${SettingNumber} label="Hold liquid fertiliser and iron from" value=${s.liquidHeatC} suffix="°C high" min=${20} max=${50} onSet=${v => setS(x => ({ ...x, liquidHeatC: v }))} />
        <${SettingNumber} label="Hold granular fertiliser from" value=${s.granularHeatC} suffix="°C high" supporting="Unless you water it in" min=${20} max=${50} onSet=${v => setS(x => ({ ...x, granularHeatC: v }))} />
        <${SettingNumber} label="Frost at or below" value=${s.frostC} suffix="°C low" supporting="Holds PGR, herbicide and liquid fertiliser" min=${-10} max=${10} onSet=${v => setS(x => ({ ...x, frostC: v }))} />
      </div>
      <p class="tiny muted">Counts the day you apply and the 2 days after. Zones with a cool-season grass hold 4°C lower.</p>`}
    <//>
    <${Card} title="Lawn & product" fold="set-lawn" folded summary=${'PGR rate, cut height and catcher'} icon="sprout"><div class="col">
      <${SettingNumber} label="Usual PGR rate" value=${s.defaultRateMl} suffix="mL/100 m²" supporting="Pre-fills new applications. 0 = use last rate" min=${0} onSet=${v => setS(x => ({ ...x, defaultRateMl: v }))} />
      <${SettingNumber} label="Product concentration" value=${s.primoConcGPerL} suffix="g/L TE" min=${1} onSet=${v => setS(x => ({ ...x, primoConcGPerL: v }))} />
      <${SettingNumber} label="PGR price" value=${s.primoPricePerL} suffix="$ per litre" supporting="Optional, for season cost. 0 = off" min=${0} onSet=${v => setS(x => ({ ...x, primoPricePerL: v }))} />
      ${(() => { const mp = mowProfile(s); return html`<${SettingNumber} label="Cut height" value=${s.mowHeightMm || 0} suffix="mm" min=${0} max=${200}
        supporting=${`For the mowing guide. 0 = ${mp.grass.toLowerCase()} guide (${mp.defaultMm} mm, range ${mowRangeText(mp)})${multiZone(data) ? '. Zones can have their own.' : ''}`}
        onSet=${v => setS(x => ({ ...x, mowHeightMm: v }))} />`; })()}
      <${Switch} title="Ask for catcher fill" sub="When you log a mow, to track how much the PGR slows growth" checked=${s.askCatcher} onChange=${v => setS(x => ({ ...x, askCatcher: v }))} />
      ${s.askCatcher && html`<${SettingNumber} label="Catcher size" value=${s.catcherL} suffix="L" supporting="Used from the next mow you log" min=${1} max=${1000} onSet=${v => setS(x => ({ ...x, catcherL: v }))} />`}
    </div><//>
    <${Card} title="Spray windows" fold="set-spray" folded summary=${`${fmtMin(s.amStartMin)}–${fmtMin(s.amEndMin)} and ${fmtMin(s.pmStartMin)}–${fmtMin(s.pmEndMin)}, wind up to ${num(s.maxWindKmh)} km/h`} icon="wind">
      <p class="small muted">When you usually spray liquids. The traffic light on the home screen rates these times.</p>
      <div class="row top"><${Select} label="Morning from" options=${starts} value=${s.amStartMin} display=${fmtMin} onChange=${from('amStartMin', 'amEndMin')} />
        <${Select} label="to" options=${later(s.amStartMin)} value=${s.amEndMin} display=${fmtMin} onChange=${v => setS(x => ({ ...x, amEndMin: v }))} /></div>
      <div class="row top mt"><${Select} label="Evening from" options=${starts} value=${s.pmStartMin} display=${fmtMin} onChange=${from('pmStartMin', 'pmEndMin')} />
        <${Select} label="to" options=${later(s.pmStartMin)} value=${s.pmEndMin} display=${fmtMin} onChange=${v => setS(x => ({ ...x, pmEndMin: v }))} /></div>
      <div class="mt"><${SettingNumber} label="Max wind speed" value=${s.maxWindKmh} suffix="km/h" supporting="Red above this; amber above 75% of it, or when gusty" min=${5} max=${60} onSet=${v => setS(x => ({ ...x, maxWindKmh: v }))} /></div>
    <//>
    <${Card} title="Disease risk" fold="set-disease" folded summary=${s.diseaseAlerts ? `Alerts on, dollar spot at ${num(s.dollarSpotPct)}%` : 'Alerts off'} icon="triangle-alert">
      <p class="small muted">The Home card rates fungal disease risk from humidity and temperature. Brown patch shows for cool-season grass and large patch for warm-season grass.</p>
      ${DISEASES.map(dz => { const off = String(s.diseaseOff || '').split(',').filter(Boolean); return html`<${Switch} title=${dz.name} checked=${!off.includes(dz.id)}
        onChange=${v => setS(x => { const o = String(x.diseaseOff || '').split(',').filter(id => id && id !== dz.id); return { ...x, diseaseOff: (v ? o : [...o, dz.id]).join(',') }; })} />`; })}
      <div class="mt"><${SettingNumber} label="Dollar spot alert at" value=${s.dollarSpotPct} suffix="% chance" min=${5} max=${60} decimal=${false}
        supporting=${`Smith-Kerns model. ${DEFAULT_DOLLAR_SPOT_PCT}% is the published threshold; lower warns earlier`} onSet=${v => setS(x => ({ ...x, dollarSpotPct: Math.round(v) }))} /></div>
      <${Switch} title="Disease risk alerts" sub="A notification when a disease turns high within the next 3 days" checked=${s.diseaseAlerts} onChange=${v => setS(x => ({ ...x, diseaseAlerts: v }))} />
    <//>
    <${Card} title="Trends & appearance" fold="set-look" folded summary=${`Theme: ${['System', 'Light', 'Dark'][s.themeMode] || 'System'}`} icon="palette">
      <${Select} label="Default trend range" options=${TREND_RANGES.map(r => r[0])} value=${s.defaultTrendDays} display=${d => (TREND_RANGES.find(r => r[0] === d) || [0, `${d} d`])[1]} onChange=${v => setS(x => ({ ...x, defaultTrendDays: v }))} />
      <div class="mt label muted mb">Theme on this device</div>
      <${Segments} options=${[0, 1, 2]} value=${s.themeMode} labels=${v => ['System', 'Light', 'Dark'][v]} onChange=${v => setS(x => ({ ...x, themeMode: v }))} />
    <//>
    <${Card} title="Backup" fold="set-backup" folded summary=${'Export or restore your logs'} icon="hard-drive-download">
      <p class="small muted">Your data is kept in the cloud when signed in. You can also save a .json copy (the Android app can restore it too), or restore one here.</p>
      <div class="row wrap"><button class="btn" onClick=${exportJson}><${Icon} name="upload" />Export</button>
        <label class="btn outline"><${Icon} name="download" />Restore<input type="file" accept="application/json,.json" style="display:none" onChange=${importJson} /></label></div>
    <//>
    <${Card} title="About the model" fold="set-about" folded summary=${'Where the numbers come from'} icon="info">
      <p class="small">Turf Pilot tracks growing degree days (GDD) since each plant growth regulator (PGR) application, such as trinexapac-ethyl (Primo Maxx), and predicts when regulation wears off, using research from Auburn University and the University of Wisconsin (Kreuser & Soldat).</p>
      <p class="small">Published GDD models exist only for couch/bermuda and for cool-season greens grasses (bentgrass and Poa: base 0°C, 200 GDD). Buffalo, zoysia and kikuyu have no GDD study, so they use the couch model. Ryegrass and tall fescue use the cool-season model. Kentucky bluegrass has been studied but needs a different threshold, so 200 GDD is a starting point. Cool-season grasses also use a cool-season growth potential curve (best at 20°C).</p>
      <div class="col small"><a href="https://etd.auburn.edu/handle/10415/6777" target="_blank" rel="noopener">Auburn University GDD study</a>
        <a href="https://issuu.com/leadingedgepubs/docs/ms-turfgrass-2019-winter/s/10319291" target="_blank" rel="noopener">Parkes & Reasor article</a>
        <a href="https://open-meteo.com/" target="_blank" rel="noopener">Weather data by Open-Meteo.com (CC BY 4.0)</a></div>
    <//>`.filter(Boolean);
  const dialogs = html`
    ${zone && html`<${ZoneDialog} zone=${zone} lawn=${s} showGrass=${multiZone(data) || !zone.id} onClose=${() => setZone(null)} onSave=${(z, past) => {
      update(d => {
        const list = zoneList(d).length && d.zones.some(x => !x.removed) ? d.zones : [...d.zones, ...zoneList(d)];
        if (z.id) { const n = setZoneArea({ ...d, zones: list }, z.id, z.areaM2, past); return { ...n, zones: n.zones.map(x => (x.id === z.id ? z : x)) }; }
        return { ...stampAreas(d), zones: [...list, { ...z, id: newId() }] };
      }); setZone(null);
    }} />`}
    ${delZone && html`<${Confirm} title=${`Delete ${delZone.name}?`} okText="Delete" text="Its logs stay in your history under All areas, but no longer count for your other zones. Anything planned just for this zone is deleted."
      onOk=${() => update(d => removeZone(d, delZone.id))} onClose=${() => setDelZone(null)} />`}
    ${pending && html`<${Confirm} title="Restore backup?" text=${restoreText(data, pending, !!state.session)} okText="Restore"
      onOk=${() => { update(() => normalise(pending)); toast('Backup restored'); }} onClose=${() => setPending(null)} />`}`;
  if (!wide) return html`<div class="grid two masonry">${parts[0] && state.session && parts.splice(0, 2)}${guided}${parts}${dialogs}</div>`;
  // A monitor has room for every part, open, side by side.
  if (hd) return html`<div class="set-all"><${Unfolded.Provider} value=${true}>${guided}${parts}<//>${dialogs}</div>`;
  const cur = parts.find(p => p.props.title === open) || parts[0];
  return html`<div class="split settings">
    <div class="set-list">${guided}<div class="card">${parts.map(p => html`<button class=${'set-item' + (p === cur ? ' on' : '')} aria-current=${p === cur ? 'true' : null} onClick=${() => { setOpen(p.props.title); window.scrollTo(0, 0); }}>
      <${Icon} name=${p.props.icon} /><span class="grow"><span class="strong">${p.props.title}</span><span class="small muted">${p.props.summary}</span></span><${Icon} name="chevron-right" /></button>`)}</div></div>
    <div class="set-open" key=${cur.props.title}><${Unfolded.Provider} value=${true}>${cur}<//></div>${dialogs}</div>`;
}
export { replaceData };
