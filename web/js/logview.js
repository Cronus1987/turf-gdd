// How Logs and the Calendar list things. Same rules as the Android app's gdd/LogView.kt. Pure functions.
import { num, zoneList, zoneName, showZoneNames, ALL_ZONES } from './engine.js';

const join = l => (l.length <= 1 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);

/** Logs by day, newest first: [{ date, items }]. `name` splits a day further (products). Items stay in the order they were logged. */
export function groupLogs(logs, name = () => '') {
  const by = new Map();
  for (const e of logs) { const k = `${e.date}|${(name(e) || '').trim().toLowerCase()}`; if (by.has(k)) by.get(k).items.push(e); else by.set(k, { key: k, date: e.date, items: [e] }); }
  return [...by.values()].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

/** The zones a reminder is still open for, in words. null when the lawn has no zones to name. */
export function dueZones(all, ids) {
  if (!showZoneNames(all)) return null;
  return !ids.length || zoneList(all).every(z => ids.includes(z.id)) ? zoneName(all, ALL_ZONES) : join(ids.map(id => zoneName(all, id)));
}

/** Mowing and watering days for the Calendar, from the Today card's jobs. zoneId = the zone being looked at, null = all of them. */
export function calendarJobs(jobs, zoneId) {
  return [...jobs.today, ...jobs.next].filter(j => (j.kind === 'mow' || j.kind === 'water') && (zoneId == null || j.zones.includes(zoneId)))
    .map(j => ({ kind: j.kind, date: j.date, text: j.kind === 'mow' ? `Mow due at ${num(j.height, 0)} mm` : `Water ${num(j.mm, 0)} mm`, zones: zoneId == null ? j.zones : [zoneId] }));
}

export const backupName = today => `turf-pilot-backup-${today}.json`;
/** Whether a file is a backup of the app: settings alone would wipe every log. */
export const isBackup = d => !!d && !!d.settings && Array.isArray(d.mows) && Array.isArray(d.primo);
