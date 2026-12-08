// Intraday snapshots for the Summary "hari ini" card: every run stores each video's running totals
// (views, likes, comments, shares) and the follower count, one file per Jakarta day: <out>/snap/YYYY-MM-DD.json.
//   { date, t: ["00:00", "01:30", ...],                  time of each snapshot (Jakarta)
//     f: { youtube: [[ti, followers], ...] },            follower count, stored only when it changes
//     v: { youtube: { <videoId>: [[ti, views, likes, comments, shares], ...] } },  stored only when it changes
//     pub: { youtube: { <videoId>: "YYYY-MM-DD" } } }
// The first entry of a new day ("00:00") repeats the last values of the previous day, so every number
// for a day is "since 00.00 WIB". The site compares today with another day up to the same time of day.
import { readdirSync, unlinkSync, existsSync } from 'node:fs';
import { readJSON, writeJSON, dateAdd } from './util.mjs';

const KEEP_DAYS = 60;
const FIELDS = ['views', 'likes', 'comments', 'shares'];

function nowJakarta() {
  const t = new Date(Date.now() + 7 * 3600e3).toISOString();
  return { date: t.slice(0, 10), time: t.slice(11, 16) };
}
// Value of a change-only series at the end of the day file.
function lastOf(series) { return series && series.length ? series[series.length - 1] : null; }

export function openSnap(out) {
  const { date, time } = nowJakarta();
  const path = `${out}/snap/${date}.json`;
  let day = readJSON(path, null);
  if (!day) {
    day = { date, t: [], f: {}, v: {}, pub: {} };
    const prev = readJSON(`${out}/snap/${dateAdd(date, -1)}.json`, null);
    if (prev && prev.t.length) {
      // Carry the previous day's last values over as today's 00:00 baseline.
      day.t.push('00:00');
      for (const pid of Object.keys(prev.v || {})) {
        day.v[pid] = {};
        for (const [id, s] of Object.entries(prev.v[pid])) { const l = lastOf(s); if (l) day.v[pid][id] = [[0].concat(l.slice(1))]; }
      }
      for (const pid of Object.keys(prev.f || {})) { const l = lastOf(prev.f[pid]); if (l) day.f[pid] = [[0, l[1]]]; }
      day.pub = prev.pub || {};
    }
  }
  if (day.t[day.t.length - 1] !== time) day.t.push(time);
  return { path, day, ti: day.t.length - 1 };
}

export function recordSnap(s, pid, data) {
  const { day, ti } = s;
  const vs = (day.v[pid] = day.v[pid] || {});
  const pub = (day.pub[pid] = day.pub[pid] || {});
  for (const v of data.videos || []) {
    if (!v.id || v.views == null) continue;
    pub[v.id] = v.published;
    const row = [ti].concat(FIELDS.map((k) => (v[k] == null ? null : v[k])));
    const series = (vs[v.id] = vs[v.id] || []);
    const l = lastOf(series);
    if (l && l[0] === ti) series.pop();
    const before = lastOf(series);
    if (!before || row.slice(1).some((x, i) => x !== before[i + 1])) series.push(row);
  }
  const lastDaily = (data.daily || []).filter((r) => r.followers != null).pop();
  const followers = data.liveFollowers ?? (lastDaily ? lastDaily.followers : null);
  if (followers != null) {
    const fs = (day.f[pid] = day.f[pid] || []);
    const l = lastOf(fs);
    if (l && l[0] === ti) fs.pop();
    const before = lastOf(fs);
    if (!before || before[1] !== followers) fs.push([ti, followers]);
  }
}

export function saveSnap(out, s) {
  writeJSON(s.path, s.day);
  // Keep the last KEEP_DAYS days and an index of the stored days for the date picker.
  const dir = `${out}/snap`;
  const cutoff = dateAdd(s.day.date, -KEEP_DAYS);
  const days = existsSync(dir) ? readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map((f) => f.slice(0, 10)).sort() : [];
  for (const d of days) if (d < cutoff) unlinkSync(`${dir}/${d}.json`);
  writeJSON(`${dir}/index.json`, { days: days.filter((d) => d >= cutoff) });
}
