// Shared UI building blocks (Preact + htm, no build step).
import { html, useState, useEffect, useRef, useMemo, useContext, createContext } from '../vendor/preact-htm.mjs';
import { ICONS } from './icons.js';
import { photoUrl, addPhoto } from './store.js';
import { num, parseNum } from './engine.js';

export { html, useState, useEffect, useRef, useMemo };

/**
 * Layouts by window width, the same numbers as in app.css:
 * under 700 phone, 700 iPad upright, 1000 iPad sideways or a small laptop (side menu, 2 columns), 1500 HD monitor (3 columns), 2200 widescreen (4 columns).
 */
export const WIDE = 1000, HD = 1500, ULTRA = 2200;
/** Whether the window is at least this wide. Follows the window when it is resized. */
export function useWide(from = WIDE) {
  const query = `(min-width: ${from}px)`;
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => { const m = window.matchMedia(query), f = () => setWide(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [query]);
  return wide;
}
/** Inside this, cards that fold show open and without the arrow: Settings on a wide screen shows one at a time. */
export const Unfolded = createContext(false);

export function Icon({ name, style }) {
  return html`<span class="icon" style=${style} dangerouslySetInnerHTML=${{ __html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>` }}></span>`;
}

// Which cards are open on this device: { key: true | false }. Cards not in it start the way they were made.
const FOLDS = 'turfpilot-folds';
let folds = null;
const readFolds = () => { if (!folds) try { folds = JSON.parse(localStorage.getItem(FOLDS)) || {}; } catch (_) { folds = {}; } return folds; };
function saveFold(key, open) { folds = { ...readFolds(), [key]: open }; try { localStorage.setItem(FOLDS, JSON.stringify(folds)); } catch (_) { /* private mode */ } }

/**
 * A card. With `fold` (a name to remember it by) a tap on the heading folds it to one line, `summary`, and opens it again;
 * `folded` = starts folded.
 */
export function Card({ title, icon, action, cls = '', children, style, fold, folded, summary, summaryColor }) {
  if (useContext(Unfolded)) fold = null;
  const [open, setOpen] = useState(() => !fold || (readFolds()[fold] ?? !folded));
  if (!fold) return html`<section class=${'card ' + cls} style=${style}>
    ${title && html`<h3>${icon && html`<${Icon} name=${icon} />`}<span>${title}</span>${action && html`<span class="act">${action}</span>`}</h3>`}
    ${children}
  </section>`;
  const toggle = () => { saveFold(fold, !open); setOpen(!open); };
  return html`<section class=${'card fold ' + cls + (open ? '' : ' folded')} style=${style}>
    <h3><button class="fold-hd" aria-expanded=${open} onClick=${toggle}>${icon && html`<${Icon} name=${icon} />`}
      <span class="grow"><span>${title}</span>${!open && summary && html`<span class="fold-sum" style=${{ color: summaryColor }}>${summary}</span>`}</span>
      ${!open && html`<${Icon} name="chevron-down" />`}</button>
      ${open && action && html`<span class="act">${action}</span>`}
      ${open && html`<button class="fold-hd up" aria-label=${`Fold ${title}`} onClick=${toggle}><${Icon} name="chevron-up" /></button>`}</h3>
    ${open && children}
  </section>`;
}

export function Badge({ text, color }) {
  return html`<span class="badge" style=${{ background: color + '26', color }}>${text}</span>`;
}

export function Empty({ icon, title, text }) {
  return html`<div class="empty"><${Icon} name=${icon} /><div class="title" style="margin-top:8px;color:var(--text)">${title}</div><p>${text}</p></div>`;
}

export function Bar({ frac, color, thin, mark, markColor }) {
  const pct = f => `${Math.max(0, Math.min(1, f)) * 100}%`;
  const bar = html`<div class=${'bar' + (thin ? ' thin' : '')}><div style=${{ width: pct(frac), background: color || 'var(--primary)' }}></div></div>`;
  if (mark == null) return bar;
  // Highlighted target tick (e.g. where you should be by now), drawn over the bar.
  return html`<div class="barwrap">${bar}<span class="barmark" style=${{ left: pct(mark), background: markColor || '#F9A825' }}></span></div>`;
}

let toastSet = null;
/** Short message at the bottom. action = { label, run } adds a button (Undo) and keeps it up longer. */
export function toast(msg, action) { if (toastSet) toastSet({ msg, action }); }
export function Toaster() {
  const [msg, setMsg] = useState(null);
  useEffect(() => { toastSet = m => { setMsg(m); clearTimeout(toastSet.t); toastSet.t = setTimeout(() => setMsg(null), m.action ? 8000 : 3500); }; }, []);
  return msg ? html`<div class=${'toast' + (msg.action ? ' act' : '')} role="status"><span>${msg.msg}</span>${msg.action
    && html`<button onClick=${() => { msg.action.run(); setMsg(null); }}>${msg.action.label}</button>`}</div>` : null;
}

const dialogs = []; // open ones, the last on top
/** A dialog. `keep` = a form: only its buttons close it, so a stray tap or the Escape key can't lose what was typed. */
export function Modal({ title, onClose, children, actions, keep }) {
  const box = useRef(), close = useRef(); close.current = keep ? null : onClose;
  useEffect(() => {
    const me = {}, from = document.activeElement; dialogs.push(me);
    document.body.style.overflow = 'hidden'; box.current.focus({ preventScroll: true });
    const key = e => {
      if (dialogs[dialogs.length - 1] !== me) return;
      if (e.key === 'Escape' && close.current) close.current();
      if (e.key !== 'Tab') return; // stay inside the dialog
      const f = [...box.current.querySelectorAll('button, input, select, textarea, a[href]')].filter(x => !x.disabled && x.offsetParent);
      const at = document.activeElement, first = f[0], last = f[f.length - 1];
      if (first && e.shiftKey && (at === first || at === box.current || !box.current.contains(at))) { e.preventDefault(); last.focus(); }
      else if (first && !e.shiftKey && (at === last || !box.current.contains(at))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); dialogs.splice(dialogs.indexOf(me), 1); if (!dialogs.length) document.body.style.overflow = '';
      if (from && from.isConnected && from.focus) from.focus({ preventScroll: true }); };
  }, []);
  return html`<div class="modal-bg" onClick=${e => { if (e.target === e.currentTarget && !keep) onClose(); }}>
    <div class="modal" role="dialog" aria-modal="true" aria-label=${title} tabindex="-1" ref=${box}>
      <div class="hd">${title}</div>
      <div class="bd">${children}</div>
      <div class="ft">${actions || html`<button class="btn text" onClick=${onClose}>Close</button>`}</div>
    </div></div>`;
}

/** Tells the form around a photo picker that a photo is still being added, so Save waits for it. */
const PhotoBusy = createContext(() => {});
export function EntryDialog({ title, canSave, onSave, onClose, children }) {
  const [busy, setBusy] = useState(false);
  return html`<${PhotoBusy.Provider} value=${setBusy}><${Modal} title=${title} onClose=${onClose} keep actions=${html`
    <button class="btn text" onClick=${onClose}>Cancel</button>
    <button class="btn save" disabled=${!canSave || busy} onClick=${onSave}>${busy ? 'Adding photo…' : 'Save'}</button>`}>${children}<//><//>`;
}

export function Confirm({ title, text, okText = 'Delete', onOk, onClose }) {
  return html`<${Modal} title=${title} onClose=${onClose} actions=${html`
    <button class="btn text" onClick=${onClose}>Cancel</button>
    <button class="btn text" style="color:var(--danger)" onClick=${() => { onOk(); onClose(); }}>${okText}</button>`}><p>${text}</p><//>`;
}

export { parseNum };
/** The rate box after picking a product: its usual rate, or blank when it has none, never the last product's. */
export const refilled = rate => (rate > 0 ? num(rate, 3) : '');

export function TextField({ label, value, onInput, placeholder, type = 'text', supporting, error }) {
  return html`<label class=${`field${error ? ' err' : ''}`}><span>${label}</span>
    <input type=${type} value=${value} placeholder=${placeholder} onInput=${e => onInput(e.target.value)} autocomplete="off" aria-invalid=${error ? 'true' : undefined} />
    ${error ? html`<small role="alert">${error}</small>` : supporting && html`<small>${supporting}</small>`}</label>`;
}
/** What to fix before signing in or creating an account, per box, or null when it can go ahead. Same as signInProblems in Cloud.kt. */
export function signInProblems(email, password, create) {
  const e = email.trim(), p = {};
  if (!e) p.email = 'Enter your email address.';
  else if (!/^[^\s@]+@[^\s@]+$/.test(e)) p.email = 'Check the email address. It should look like name@example.com.';
  if (!password) p.password = create ? 'Choose a password with at least 6 characters.' : 'Enter your password.';
  else if (password.length < 6) p.password = 'The password needs at least 6 characters.';
  return p.email || p.password ? p : null;
}
export function NumberField({ label, value, onInput, suffix, supporting, decimal = true }) {
  return html`<label class="field"><span>${label}</span>
    <div class="suffix"><input inputmode=${decimal ? 'decimal' : 'numeric'} value=${value} onInput=${e => onInput(e.target.value)} />${suffix && html`<em>${suffix}</em>`}</div>
    ${supporting && html`<small>${supporting}</small>`}</label>`;
}
export function TextArea({ label, value, onInput }) {
  return html`<label class="field"><span>${label}</span><textarea value=${value} onInput=${e => onInput(e.target.value)}></textarea></label>`;
}
export function DateField({ label, value, onInput }) {
  return html`<label class="field"><span>${label}</span><input type="date" value=${value} onInput=${e => e.target.value && onInput(e.target.value)} /></label>`;
}
export function Select({ label, options, value, display = String, onChange }) {
  const idx = options.findIndex(o => o === value);
  return html`<label class="field"><span>${label}</span>
    <select value=${String(idx)} onChange=${e => onChange(options[+e.target.value])}>
      ${idx < 0 && html`<option value="-1">${display(value)}</option>`}
      ${options.map((o, i) => html`<option value=${String(i)}>${display(o)}</option>`)}
    </select></label>`;
}
export function Segments({ options, value, onChange, labels = x => x }) {
  return html`<div class="seg">${options.map(o => html`<button class=${o === value ? 'on' : ''} aria-pressed=${o === value} onClick=${() => onChange(o)}>${labels(o)}</button>`)}</div>`;
}
export function Switch({ title, sub, checked, onChange }) {
  return html`<label class="switch"><div class="grow"><div>${title}</div>${sub && html`<div class="small muted">${sub}</div>`}</div>
    <input type="checkbox" checked=${checked} onChange=${e => onChange(e.target.checked)} /></label>`;
}

/** Makes something that isn't a button work like one, with the keyboard too. */
export const tappable = f => ({ role: 'button', tabindex: 0, style: 'cursor:pointer', onClick: f, onKeyDown: e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); f(); } } });

/** Number setting that commits on blur, enter or leaving the screen, within a range. Only an edit is saved: what's shown is rounded. */
export function SettingNumber({ label, value, suffix, supporting, min = -1e9, max = 1e9, onSet, decimal = true }) {
  const [t, setT] = useState(num(value, 4));
  useEffect(() => setT(num(value, 4)), [value]);
  const v = parseNum(t);
  const ok = v != null && v >= min && v <= max;
  const commit = () => { if (!ok) setT(num(value, 4)); else if (t !== num(value, 4)) onSet(v); };
  const last = useRef(); last.current = ok ? commit : () => {};
  useEffect(() => () => last.current(), []);
  return html`<label class=${'field' + (ok ? '' : ' err')}><span>${label}</span>
    <div class="suffix"><input inputmode=${decimal ? 'decimal' : 'numeric'} value=${t} onInput=${e => setT(e.target.value)} onBlur=${commit}
      onKeyDown=${e => { if (e.key === 'Enter') e.target.blur(); }} />${suffix && html`<em>${suffix}</em>`}</div>
    ${supporting && html`<small>${supporting}</small>`}</label>`;
}

// ---------- photos ----------
export function Photo({ name, size, onOpen }) {
  const [u, setU] = useState(null);
  useEffect(() => { let live = true; photoUrl(name).then(x => { if (live) setU(x); }); return () => { live = false; }; }, [name]);
  const st = size ? { width: size + 'px', height: size + 'px' } : null;
  return u ? html`<img src=${u} alt="Photo from this log" style=${st} onClick=${e => { e.stopPropagation(); onOpen && onOpen(u); }} />` : html`<div class="ph" style=${st}></div>`;
}
let viewerSet = null;
export function PhotoViewer() {
  const [u, setU] = useState(null);
  useEffect(() => { viewerSet = setU; }, []);
  useEffect(() => { if (!u) return; const key = e => { if (e.key === 'Escape') { e.stopPropagation(); setU(null); } };
    document.addEventListener('keydown', key, true); return () => document.removeEventListener('keydown', key, true); }, [u]);
  return u ? html`<div class="viewer" onClick=${() => setU(null)}><img src=${u} alt="" /><button class="iconbtn" aria-label="Close photo"><${Icon} name="x" /></button></div>` : null;
}
export function PhotoStrip({ photos, size }) {
  if (!photos || !photos.length) return null;
  return html`<div class="photos">${photos.map(p => html`<${Photo} key=${p} name=${p} size=${size} onOpen=${u => viewerSet && viewerSet(u)} />`)}</div>`;
}
export function PhotoEditor({ photos, onChange }) {
  const ref = useRef();
  const [busy, setBusy] = useState(false), form = useContext(PhotoBusy);
  const now = useRef(); now.current = photos; // one can be removed while another is being added
  const pick = async e => {
    const files = [...e.target.files]; e.target.value = '';
    setBusy(true); form(true);
    const names = [];
    for (const f of files) { try { names.push(await addPhoto(f)); } catch (_) { toast("Couldn't add that photo"); } }
    setBusy(false); form(false);
    onChange([...now.current, ...names]);
  };
  return html`<div><div class="label muted">Photos</div><div class="photos">
    ${photos.map(p => html`<div class="wrap" key=${p}><${Photo} name=${p} onOpen=${u => viewerSet && viewerSet(u)} />
      <button class="rm" aria-label="Remove photo" onClick=${() => onChange(photos.filter(x => x !== p))}>✕</button></div>`)}
    <button class="ph add" aria-label="Add photos" disabled=${busy} onClick=${() => ref.current.click()}>${busy ? html`<div class="spin"></div>` : html`<${Icon} name="camera" />`}</button>
    <input ref=${ref} type="file" accept="image/*" multiple style="display:none" onChange=${pick} />
  </div></div>`;
}
