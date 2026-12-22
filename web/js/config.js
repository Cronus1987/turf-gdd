// Supabase project for Turf Pilot. Both values are public by design (access is protected by login and
// row-level security in supabase/setup.sql).
export const SUPABASE_URL = 'https://hrzlvzqbbakltzvexzlu.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_jcWJQTljJZSruf4wX7_-ew_CKyfLj1_';
// Satellite photos for Measure on the map (ArcGIS Location Platform, basemaps only). Also public, and lasts a year at most:
// make a new one before it runs out and change it here and in gdd/MapMath.kt. Blank hides the map.
export const ESRI_KEY = '';
