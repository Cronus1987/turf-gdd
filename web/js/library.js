// Shared product library: one list everyone signed in can see. Only the library owner can publish it
// (supabase/setup.sql: library_products, publish_library). Same rules as the Android app (data/Library.kt).
import { state, set, kvGet, kvSet } from './store.js';
import { newId, sortProducts } from './engine.js';

/** Fields that only make sense on a user's own copy, never in the shared list. */
const COPY_FIELDS = ['libraryId', 'libraryRate', 'libraryRateUnit', 'stockTracked', 'stockQty', 'stockDate', 'stockAt', 'lowStockAt'];

const shared = p => { const o = { ...p }; for (const k of COPY_FIELDS) delete o[k]; delete o.lib; return o; };

export async function loadLibraryCache() {
  const c = await kvGet('library');
  if (c && Array.isArray(c.items)) set({ library: c.items, libraryOwner: !!c.owner, libraryAt: c.at || 0 });
}

let busy = null;
/** Downloads the library (at most every 10 minutes unless forced). Errors are kept, not thrown. */
export function refreshLibrary(sb, force = false) {
  if (!sb || !state.session) return Promise.resolve();
  if (!force && Date.now() - (state.libraryAt || 0) < 10 * 60000) return Promise.resolve();
  if (busy) return busy;
  busy = (async () => {
    try {
      const items = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from('library_products').select('id,data').order('id').range(from, from + 999);
        if (error) throw error;
        for (const r of data) if (r.data && r.data.name) items.push({ ...r.data, id: r.data.id ?? Number(r.id) });
        if (data.length < 1000) break;
      }
      const { data: owner, error: e2 } = await sb.rpc('is_library_owner');
      const at = Date.now();
      set({ library: items, libraryOwner: !e2 && owner === true, libraryAt: at, libraryError: null });
      await kvSet('library', { items, owner: !e2 && owner === true, at });
    } catch (e) {
      set({ libraryError: String(e.message || e) });
    } finally { busy = null; }
  })();
  return busy;
}

/** Owner only: replaces the shared library with these products. Returns the new count. */
export async function publishLibrary(sb, products) {
  const items = products.filter(p => (p.name || '').trim()).map(shared);
  const { data, error } = await sb.rpc('publish_library', { items });
  if (error) throw new Error(error.message);
  await refreshLibrary(sb, true);
  return data;
}

/**
 * Library products this user sees: not ones they already have (same id, which is how the owner's own
 * products look) and not ones they have copied. Each is marked lib: true.
 */
export function visibleLibrary(own, library) {
  const ids = new Set(own.map(p => String(p.id)));
  const copied = new Set(own.filter(p => p.libraryId).map(p => String(p.libraryId)));
  return sortProducts(library.filter(p => !ids.has(String(p.id)) && !copied.has(String(p.id)))).map(p => ({ ...p, lib: true }));
}

/** A product by id from the user's own list, then the library. */
export function findProduct(own, library, id) {
  if (!id) return undefined;
  return own.find(p => p.id === id) || (library || []).find(p => String(p.id) === String(id));
}

/** A private copy the user can edit. It remembers the library rate so the label warning stays until they change it. */
export function copyOfLibrary(p) {
  const o = shared(p);
  return { ...o, id: newId(), libraryId: p.id, libraryRate: p.rate, libraryRateUnit: p.rateUnit };
}

/** True when the rate came from the brand's website: a library product, or a copy whose rate hasn't been changed. */
export function needsLabelCheck(p) {
  if (!p) return false;
  if (p.lib) return true;
  return !!p.libraryId && Number(p.rate) === Number(p.libraryRate) && p.rateUnit === p.libraryRateUnit;
}

export const LABEL_WARNING = "Rate is from the brand's website. Check the product label before applying.";
