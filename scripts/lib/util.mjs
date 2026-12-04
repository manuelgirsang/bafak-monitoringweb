// Shared helpers for the data fetcher.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function todayJakarta(offsetDays = 0) {
  const t = new Date(Date.now() + 7 * 3600e3 + offsetDays * 86400e3);
  return t.toISOString().slice(0, 10);
}
export function toJakartaDate(iso) {
  return new Date(new Date(iso).getTime() + 7 * 3600e3).toISOString().slice(0, 10);
}
export function dateAdd(s, d) {
  const t = new Date(s + 'T00:00:00Z');
  t.setUTCDate(t.getUTCDate() + d);
  return t.toISOString().slice(0, 10);
}
export function readJSON(path, fallback) {
  try { return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback; } catch { return fallback; }
}
export function writeJSON(path, obj) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(obj));
}
export async function http(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  if (!res.ok) {
    const msg = typeof body === 'object' ? JSON.stringify(body.error || body).slice(0, 300) : String(body).slice(0, 300);
    throw new Error(`${res.status} ${url.split('?')[0]}: ${msg}`);
  }
  return body;
}
export const num = (v) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
export const r1 = (n) => (n == null ? null : Math.round(n * 10) / 10);

/*
 * Snapshot-based daily series for platforms whose API only returns lifetime totals.
 * Each run stores today's cumulative totals in row.cum; the day's activity is the difference
 * from the previous stored day. Running every 30 minutes keeps "today" fresh.
 */
const CUM_FIELDS = ['views', 'watchHours', 'likes', 'comments', 'shares', 'saves'];
export function upsertSnapshotDay(daily, date, cum, extras = {}) {
  daily = daily.filter((r) => r.date !== date).sort((a, b) => (a.date < b.date ? -1 : 1));
  const prev = daily.filter((r) => r.date < date).pop();
  const row = { date, cum, followers: cum.followers };
  for (const f of CUM_FIELDS) {
    if (cum[f] == null) { row[f] = null; continue; }
    row[f] = prev && prev.cum && prev.cum[f] != null ? Math.max(0, cum[f] - prev.cum[f]) : null;
  }
  if (prev && prev.followers != null && cum.followers != null) {
    const net = cum.followers - prev.followers;
    row.newFollowers = extras.newFollowers ?? Math.max(0, net);
    row.lostFollowers = extras.lostFollowers ?? Math.max(0, -net);
  } else {
    row.newFollowers = extras.newFollowers ?? null;
    row.lostFollowers = extras.lostFollowers ?? null;
  }
  Object.assign(row, extras);
  daily.push(row);
  return daily.slice(-730);
}
