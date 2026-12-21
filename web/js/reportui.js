// Create report: the picker (dates, areas, sections, look) and the preview with Share / Save PDF.
import { html, useState, useEffect, Icon, Modal, Switch, DateField, TextField, toast } from './ui.js';
import { state, today, photoUrl } from './store.js';
import { ALL_ZONES, zoneList, multiZone, num, fmt } from './engine.js';
import { CSV_FILES, DEFAULT_CSV, buildCsv } from './csv.js';
import { SECTIONS, PRESETS, LAYOUTS, presetRange, restoreOptions, reportModel, layoutReport, photoList, toPdf, toSvg, jpegSize, ZONE_COLORS } from './report.js';

const KEY = 'turfpilot-report';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) { /* private mode */ } };

/** Image as a JPEG asset for the PDF, scaled to fit [max] px, on white. */
async function jpegAsset(src, max) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * sc)); c.height = Math.max(1, Math.round(img.naturalHeight * sc));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.85));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const sz = jpegSize(bytes);
  return sz ? { bytes, ...sz, url: URL.createObjectURL(blob) } : null;
}

async function buildReport(all, opts) {
  const R = reportModel(all, state.wx, opts, today(), state.library || []);
  const logo = await jpegAsset('icons/icon-192.png', 192).catch(() => null);
  let photos = [];
  if (opts.sections.photos && opts.layout !== 'onepage') {
    photos = await Promise.all(photoList(R).map(async p => {
      const u = await photoUrl(p.name).catch(() => null);
      return { ...p, img: u ? await jpegAsset(u, 900).catch(() => null) : null };
    }));
  }
  return layoutReport(R, { logo, photos });
}

const fileName = o => `Turf Pilot report ${o.from} to ${o.to}.pdf`;
function download(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
/** Share sheet with the PDF where the browser can share files, otherwise a download. */
async function share(bytes, opts) {
  const file = new File([bytes], fileName(opts), { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: opts.title || 'Lawn report' }); return true; } catch (e) { if (e.name === 'AbortError') return true; if (e.name !== 'NotAllowedError') throw e; return false; }
  }
  download(bytes, fileName(opts)); return true;
}

/** Shares the CSV files at once where the browser can, otherwise downloads each. */
async function shareCsv(files, opts) {
  const fs = files.map(f => new File([f.text], f.name, { type: 'text/csv' }));
  if (navigator.canShare && navigator.canShare({ files: fs })) {
    try { await navigator.share({ files: fs, title: opts.title || 'Lawn records' }); return; } catch (e) { if (e.name === 'AbortError') return; if (e.name !== 'NotAllowedError') throw e; }
  }
  files.forEach((f, i) => setTimeout(() => {
    const url = URL.createObjectURL(new Blob([f.text], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }, i * 400));
}

function Preview({ doc, opts, onClose }) {
  const [bytes] = useState(() => toPdf(doc));
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  const kb = Math.round(bytes.length / 1024);
  return html`<div class="rp-view">
    <div class="rp-bar">
      <button class="iconbtn" aria-label="Close" onClick=${onClose}><${Icon} name="x" /></button>
      <div class="grow"><div class="strong">${opts.title || 'Lawn report'}</div><div class="tiny muted">${doc.pages.length} page${doc.pages.length === 1 ? '' : 's'} · ${kb} KB PDF</div></div>
      <button class="btn tonal" onClick=${() => download(bytes, fileName(opts))}><${Icon} name="download" />Save</button>
      <button class="btn" onClick=${() => share(bytes, opts).catch(e => toast(`Couldn't share: ${e.message || e}`))}><${Icon} name="share-2" />Share</button>
    </div>
    <div class="rp-pages">${doc.pages.map((_, i) => html`<div class="rp-page" dangerouslySetInnerHTML=${{ __html: toSvg(doc, i) }}></div>`)}</div>
  </div>`;
}

export function ReportDialog({ all, zoneId, onClose }) {
  const lat = all.settings.latitude;
  const [o, setO] = useState(() => { const r = restoreOptions(load(), today(), lat); if (zoneId != null) r.zone = zoneId; return r; });
  const [busy, setBusy] = useState(false);
  const [doc, setDoc] = useState(null);
  const set = patch => setO(x => { const n = { ...x, ...patch }; save(n); return n; });
  const pick = id => set({ preset: id, ...(presetRange(id, today(), lat) || {}) });
  const multi = multiZone(all);
  const zones = zoneList(all);
  const onCount = SECTIONS.filter(s => o.sections[s.id]).length;
  const bad = o.to < o.from;
  const csv = { ...DEFAULT_CSV, ...(o.csv || {}) };
  const csvCount = CSV_FILES.filter(f => csv[f.id]).length;
  const exportCsv = async () => {
    setBusy(true);
    try { await shareCsv(buildCsv(all, state.wx, o, csv, today(), state.library || []), o); }
    catch (e) { toast(`Couldn't export: ${e.message || e}`); }
    setBusy(false);
  };
  const run = async shareNow => {
    setBusy(true);
    try {
      const d = await buildReport(all, o);
      if (shareNow) { const ok = await share(toPdf(d), o); if (!ok) { setDoc(d); toast('Tap Share again to send the PDF.'); } }
      else setDoc(d);
    } catch (e) { toast(`Couldn't make the report: ${e.message || e}`); }
    setBusy(false);
  };
  if (doc) return html`<${Preview} doc=${doc} opts=${o} onClose=${() => setDoc(null)} />`;
  const seasonNote = lat < 0 ? 'since 1 Sep' : 'since 1 Mar';
  return html`<${Modal} title="Create report" onClose=${onClose} actions=${html`
    <button class="btn text" onClick=${onClose}>Cancel</button>
    <button class="btn tonal" disabled=${busy || bad} onClick=${() => run(false)}>Preview</button>
    <button class="btn" disabled=${busy || bad} onClick=${() => run(true)}>${busy ? html`<span class="spin sm"></span>` : html`<${Icon} name="share-2" />`}Share PDF</button>`}>
    <div class="rp-group"><div class="label">Dates</div>
      <div class="row wrap">${PRESETS.map(([id, l]) => html`<button class=${'chip' + (o.preset === id ? ' on' : '')} onClick=${() => pick(id)}>${l}</button>`)}</div>
      <div class="row"><${DateField} label="From" value=${o.from} onInput=${v => set({ from: v, preset: 'custom' })} /><${DateField} label="To" value=${o.to} onInput=${v => set({ to: v, preset: 'custom' })} /></div>
      ${bad ? html`<div class="small" style="color:var(--danger)">The end date is before the start date.</div>`
        : html`<div class="tiny muted">${o.preset === 'season' ? `This season = growing season ${seasonNote}. ` : ''}${fmt.pretty(o.from)} to ${fmt.pretty(o.to)}</div>`}
      <${Switch} title="Compare with same dates last year" sub="Totals and weather show the change from last year" checked=${o.compare} onChange=${v => set({ compare: v })} />
    </div>
    ${multi && html`<div class="rp-group"><div class="label">Areas</div>
      <div class="row wrap">
        <button class=${'chip' + (o.zone === ALL_ZONES ? ' on' : '')} onClick=${() => set({ zone: ALL_ZONES })}>All areas</button>
        ${zones.map((z, i) => html`<button class=${'chip' + (o.zone === z.id ? ' on' : '')} onClick=${() => set({ zone: z.id })}><span class="dot" style=${{ background: ZONE_COLORS[i % ZONE_COLORS.length], width: '8px', height: '8px' }}></span>${z.name} · ${num(z.areaM2, 0)} m²</button>`)}
      </div>
      ${o.zone === ALL_ZONES && html`<${Switch} title="Break down by area" sub="Totals for each area in nitrogen, mowing and irrigation" checked=${o.breakdown} onChange=${v => set({ breakdown: v })} />`}
    </div>`}
    <div class="rp-group"><div class="row"><div class="label grow">Sections (${onCount} of ${SECTIONS.length})</div>
      <button class="btn text" onClick=${() => set({ sections: Object.fromEntries(SECTIONS.map(s => [s.id, onCount < SECTIONS.length])) })}>${onCount < SECTIONS.length ? 'Select all' : 'Clear all'}</button></div>
      ${SECTIONS.map(s => html`<${Switch} title=${s.label} sub=${s.sub} checked=${!!o.sections[s.id]} onChange=${v => set({ sections: { ...o.sections, [s.id]: v } })} />`)}
    </div>
    <div class="rp-group"><div class="label">Look</div>
      <div class="seg">${LAYOUTS.map(([id, l]) => html`<button class=${o.layout === id ? 'on' : ''} onClick=${() => set({ layout: id })}>${l}</button>`)}</div>
      <div class="tiny muted">${o.layout === 'detailed' ? 'Charts and tables.' : o.layout === 'onepage' ? 'Headline numbers, highlights and what\'s coming up on one page.' : 'Tables without charts.'}</div>
      <${TextField} label="Report title" value=${o.title} onInput=${v => set({ title: v })} />
      <${TextField} label="Prepared by (optional)" value=${o.preparedBy} onInput=${v => set({ preparedBy: v })} />
      <${TextField} label="Prepared for (optional)" value=${o.preparedFor} placeholder="e.g. client or property name" onInput=${v => set({ preparedFor: v })} />
    </div>
    <div class="rp-group"><div class="label">Spreadsheet (CSV) files</div>
      <div class="tiny muted">Export CSV uses the dates and area above. Each ticked item is its own file for Excel, Numbers or Google Sheets.</div>
      ${CSV_FILES.map(f => html`<${Switch} title=${f.label} sub=${f.sub} checked=${!!csv[f.id]} onChange=${v => set({ csv: { ...csv, [f.id]: v } })} />`)}
      <button class="btn tonal" style="align-self:stretch;justify-content:center" disabled=${busy || bad || !csvCount} onClick=${exportCsv}><${Icon} name="download" />Export CSV</button>
    </div>
  <//>`;
}

/** The green "Create report" row at the top of Logs. */
export function ReportButton({ onClick }) {
  return html`<button class="rp-entry" onClick=${onClick}><${Icon} name="file-text" /><span class="grow">Create report</span><span class="small">Share a PDF ›</span></button>`;
}
