// TikTok: Display API (Login Kit). Gives follower count and per-video views, likes, comments, shares.
// Secrets: TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET (scopes: user.info.basic, user.info.stats, video.list).
// The refresh token comes from a one-time authorization code (workflow input tiktok_code, read from tiktok-callback.html).
// TikTok rotates refresh tokens, so the latest one is kept on the data branch encrypted with a key derived from
// the client secret; nobody needs to copy tokens by hand. TIKTOK_REFRESH_TOKEN is an optional manual fallback.
// Watch time, full-watch rate, For You traffic and profile views need TikTok API for Business.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { http, num, todayJakarta, toJakartaDate, upsertSnapshotDay } from './util.mjs';

export const tiktokSecrets = ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'];
const REDIRECT = 'https://manuelgirsang.github.io/bafak-monitoringweb/tiktok-callback.html';

const keyOf = (secret) => createHash('sha256').update('bafak-tiktok:' + secret).digest();
function saveToken(file, secret, token) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', keyOf(secret), iv);
  const enc = Buffer.concat([c.update(token, 'utf8'), c.final()]);
  writeFileSync(file, JSON.stringify({ iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: enc.toString('base64') }));
}
function loadToken(file, secret) {
  if (!existsSync(file)) return null;
  try {
    const j = JSON.parse(readFileSync(file, 'utf8'));
    const d = createDecipheriv('aes-256-gcm', keyOf(secret), Buffer.from(j.iv, 'base64'));
    d.setAuthTag(Buffer.from(j.tag, 'base64'));
    return Buffer.concat([d.update(Buffer.from(j.data, 'base64')), d.final()]).toString('utf8');
  } catch { console.warn('tiktok: stored token could not be decrypted (client secret changed?)'); return null; }
}
const tokenCall = (params) => http('https://open.tiktokapis.com/v2/oauth/token/', {
  method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params)
});

export async function fetchTikTok(env, prev, outDir = 'data') {
  const file = `${outDir}/tiktok-token.enc`;
  const base = { client_key: env.TIKTOK_CLIENT_KEY, client_secret: env.TIKTOK_CLIENT_SECRET };
  let t;
  if (env.TIKTOK_AUTH_CODE) {
    t = await tokenCall({ ...base, grant_type: 'authorization_code', code: decodeURIComponent(env.TIKTOK_AUTH_CODE.trim()), redirect_uri: REDIRECT });
    console.log('tiktok: authorization code exchanged, scopes: ' + t.scope);
  } else {
    const refresh = loadToken(file, env.TIKTOK_CLIENT_SECRET) || env.TIKTOK_REFRESH_TOKEN;
    if (!refresh) return null; // not authorized yet: platform stays hidden
    t = await tokenCall({ ...base, grant_type: 'refresh_token', refresh_token: refresh });
  }
  if (!t.access_token) throw new Error('tiktok token: ' + JSON.stringify(t).slice(0, 200));
  if (t.refresh_token) saveToken(file, env.TIKTOK_CLIENT_SECRET, t.refresh_token);
  const auth = { Authorization: 'Bearer ' + t.access_token };

  const user = (await http('https://open.tiktokapis.com/v2/user/info/?fields=display_name,follower_count,likes_count,video_count', { headers: auth })).data.user;

  const videos = [];
  let cursor = null, more = true;
  while (more && videos.length < 2000) {
    const r = await http('https://open.tiktokapis.com/v2/video/list/?fields=id,title,video_description,create_time,share_url,view_count,like_count,comment_count,share_count,duration,cover_image_url', {
      method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(cursor ? { max_count: 20, cursor } : { max_count: 20 })
    });
    (r.data.videos || []).forEach((v) => videos.push({
      id: v.id, title: (v.title || v.video_description || '(tanpa judul)').split('\n')[0].replace(/#[^\s#]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) || '(tanpa judul)', url: v.share_url,
      published: toJakartaDate(v.create_time * 1000), duration: v.duration,
      views: num(v.view_count), likes: num(v.like_count), comments: num(v.comment_count), shares: num(v.share_count), saves: null,
      watchHours: null, fullWatch: null, avgWatchTime: null,
      thumb: /^https:\/\//.test(v.cover_image_url || '') ? v.cover_image_url : null
    }));
    more = r.data.has_more; cursor = r.data.cursor;
  }

  const total = (k) => videos.reduce((a, v) => a + (v[k] || 0), 0);
  const daily = upsertSnapshotDay(prev?.daily || [], todayJakarta(), {
    followers: num(user.follower_count), views: total('views'), likes: total('likes'), comments: total('comments'), shares: total('shares'), saves: null, watchHours: null
  });
  return { platform: 'tiktok', handle: '@' + 'bafakbapakfakta', daily, videos };
}
