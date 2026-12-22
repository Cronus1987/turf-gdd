// Town search (Open-Meteo geocoding, free, no key) and "use my location" (browser GPS).

const AU_STATES = {
  'New South Wales': 'NSW', 'Victoria': 'VIC', 'Queensland': 'QLD', 'South Australia': 'SA', 'Western Australia': 'WA',
  'Tasmania': 'TAS', 'Northern Territory': 'NT', 'Australian Capital Territory': 'ACT',
};
const round4 = v => Math.round(v * 1e4) / 1e4;

/** Short place label, e.g. "Dubbo, NSW" in Australia or "Auckland, Auckland, New Zealand" elsewhere. */
export function placeLabel(name, region, country, countryCode) {
  if (countryCode === 'AU') return [name, AU_STATES[region] || region].filter(Boolean).join(', ');
  return [name, region !== name ? region : null, country].filter(Boolean).join(', ');
}

/** Search towns and suburbs by name (or postcode). Returns [{ label, detail, latitude, longitude }]. */
export async function searchPlaces(query) {
  const q = query.trim();
  if (q.length < 2) return [];
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=en&format=json`);
  if (!r.ok) throw new Error(`Search error ${r.status}`);
  const j = await r.json();
  return (j.results || []).map(p => ({
    label: placeLabel(p.name, p.admin1, p.country, p.country_code),
    detail: [p.admin2, p.country].filter(Boolean).join(' · '),
    latitude: round4(p.latitude), longitude: round4(p.longitude),
  }));
}

/** Nearest town name for a coordinate (BigDataCloud's free client-side lookup). Falls back to "My location". */
export async function nameFor(lat, lon) {
  try {
    const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
    if (!r.ok) throw new Error();
    const j = await r.json();
    const town = j.locality || j.city;
    if (!town) throw new Error();
    return placeLabel(town, j.principalSubdivision, j.countryName, j.countryCode);
  } catch (_) { return 'My location'; }
}

export const geoSupported = () => 'geolocation' in navigator;

/** Current position from the device. Resolves { latitude, longitude, accuracy }, rounded to about 10 m unless `exact` (for the map). */
export function currentPosition(exact) {
  const at = v => (exact ? v : round4(v));
  return new Promise((resolve, reject) => {
    if (!geoSupported()) { reject(new Error("This browser can't share your location")); return; }
    navigator.geolocation.getCurrentPosition(
      p => resolve({ latitude: at(p.coords.latitude), longitude: at(p.coords.longitude), accuracy: p.coords.accuracy }),
      e => reject(new Error(e.code === 1
        ? 'Location access is off. On an iPad or iPhone, turn it on in Settings > Privacy & Security > Location Services > Safari Websites, then try again.' + (exact ? '' : ' Or search for your town instead.')
        : e.code === 3 ? "Couldn't get a fix in time. Try again near a window or outside." : "Couldn't find your location.")),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  });
}
