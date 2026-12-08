// Fetches data for every platform whose secrets are set and writes <out>/<platform>.json plus <out>/meta.json.
// Platforms without secrets are skipped, so the website hides them automatically.
// Usage: node scripts/fetch.mjs <output dir>   (secrets come from environment variables)
import { readJSON, writeJSON } from './lib/util.mjs';
import { fetchYouTube, youtubeSecrets } from './lib/youtube.mjs';
import { fetchTikTok, tiktokSecrets } from './lib/tiktok.mjs';
import { fetchFacebook, fetchInstagram, facebookSecrets, instagramSecrets } from './lib/meta.mjs';
import { openSnap, recordSnap, saveSnap } from './lib/snap.mjs';

const OUT = process.argv[2] || 'data';
const env = process.env;
const PLATFORMS = [
  ['tiktok', tiktokSecrets, fetchTikTok],
  ['facebook', facebookSecrets, fetchFacebook],
  ['youtube', youtubeSecrets, fetchYouTube],
  ['instagram', instagramSecrets, fetchInstagram]
];

const live = [];
const snap = openSnap(OUT); // intraday per-video snapshots for the Summary "hari ini"
const errors = {};
for (const [id, secrets, fn] of PLATFORMS) {
  const missing = secrets.filter((s) => !env[s]);
  if (missing.length) { console.log(`${id}: not connected (missing ${missing.join(', ')}), hidden`); continue; }
  const path = `${OUT}/${id}.json`;
  const prev = readJSON(path, null);
  try {
    const data = await fn(env, prev, OUT);
    if (!data) { console.log(`${id}: connected but not authorized yet, hidden`); continue; }
    data.updated = new Date().toISOString();
    writeJSON(path, data);
    live.push(id);
    try { recordSnap(snap, id, data); } catch (e) { console.error(`${id}: snapshot failed ${e.message}`); }
    console.log(`${id}: ok, ${data.videos.length} videos, ${data.daily.length} days`);
  } catch (e) {
    errors[id] = e.message;
    console.error(`${id}: FAILED ${e.message}`);
    // Keep showing the last good data if there is any.
    if (prev && prev.daily && prev.daily.length) live.push(id);
  }
}
try { saveSnap(OUT, snap); } catch (e) { console.error(`snapshot save failed ${e.message}`); }
writeJSON(`${OUT}/meta.json`, { updated: new Date().toISOString(), live, errors });
console.log('live platforms:', live.join(', ') || '(none, site shows sample data)');
