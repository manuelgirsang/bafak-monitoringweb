// Facebook Page and Instagram (professional account linked to the Page) via the Meta Graph API.
// Secrets: META_PAGE_TOKEN (long-lived Page token), META_PAGE_ID; Instagram also needs IG_USER_ID.
// Meta renames insight metrics often; every insight call is best-effort so one missing metric never stops the run.
import { http, num, r1, todayJakarta, toJakartaDate, upsertSnapshotDay } from './util.mjs';

const G = 'https://graph.facebook.com/v21.0/';
export const facebookSecrets = ['META_PAGE_TOKEN', 'META_PAGE_ID'];
export const instagramSecrets = ['META_PAGE_TOKEN', 'IG_USER_ID'];

const get = (path, token) => http(G + path + (path.includes('?') ? '&' : '?') + 'access_token=' + encodeURIComponent(token));
// Logs each distinct insight error once per run so a renamed metric or missing permission shows in the Actions log.
const warned = new Set();
function warnOnce(key, msg) { if (!warned.has(key)) { warned.add(key); console.warn(key + ': ' + msg); } }
function readValue(d) {
  if (!d) return undefined;
  if (d.values && d.values.length) return d.values[d.values.length - 1].value;
  return d.total_value?.value;
}
// Videos and Reels use the video_insights edge; plain insights is the fallback.
async function insights(id, metrics, token, edges = ['video_insights', 'insights']) {
  const out = {};
  for (const m of metrics) {
    for (const edge of edges) {
      try {
        const r = await get(`${id}/${edge}?metric=${m}&period=lifetime`, token);
        const v = readValue(r.data && r.data[0]);
        if (v !== undefined) { out[m] = v; break; }
        warnOnce(`facebook ${edge}/${m}`, 'empty response ' + JSON.stringify(r).slice(0, 200));
      } catch (e) { warnOnce(`facebook ${edge}/${m}`, e.message); }
    }
  }
  return out;
}
// Retention graph: an object of interval index -> share of viewers still watching (lifetime).
function retentionOf(g) {
  if (!g || typeof g !== 'object') return undefined;
  const keys = Object.keys(g).map(Number).filter((k) => isFinite(k)).sort((a, b) => a - b);
  if (keys.length < 5) return undefined;
  const last = keys[keys.length - 1] || 1, vals = keys.map((k) => +g[k]);
  const scale = Math.max(...vals) > 3 ? 100 : 1; // some responses give percentages
  return keys.map((k, i) => [Math.round(k / last * 100) / 100, Math.round(vals[i] / scale * 1000) / 1000]);
}
async function pages(path, token, limit = 500) {
  const items = [];
  let r = await get(path, token);
  while (r && items.length < limit) {
    items.push(...(r.data || []));
    r = r.paging && r.paging.next ? await http(r.paging.next) : null;
  }
  return items;
}

export async function fetchFacebook(env, prev) {
  const tk = env.META_PAGE_TOKEN, pid = env.META_PAGE_ID;
  const page = await get(`${pid}?fields=name,followers_count,fan_count`, tk);
  const videos = [];

  const reels = await pages(`${pid}/video_reels?fields=id,description,created_time,permalink_url,length,picture&limit=50`, tk).catch((e) => { warnOnce('facebook video_reels', e.message); return []; });
  for (const v of reels) {
    const i = await insights(v.id, ['blue_reels_play_count', 'post_video_avg_time_watched', 'post_video_view_time', 'post_video_followers', 'post_video_likes_by_reaction_type', 'post_video_social_actions', 'post_video_retention_graph'], tk);
    const likes = i.post_video_likes_by_reaction_type ? Object.values(i.post_video_likes_by_reaction_type).reduce((a, b) => a + b, 0) : null;
    videos.push({
      id: v.id, kind: 'Reels', title: (v.description || '(tanpa judul)').split('\n')[0].replace(/#[^\s#]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) || '(tanpa judul)', url: v.permalink_url ? 'https://www.facebook.com' + v.permalink_url : null,
      published: toJakartaDate(v.created_time), thumb: /^https:\/\//.test(v.picture || '') ? v.picture : null, views: num(i.blue_reels_play_count),
      watchHours: i.post_video_view_time != null ? Math.round(i.post_video_view_time / 60000) / 60 : null,
      avgWatchTime: i.post_video_avg_time_watched != null ? r1(i.post_video_avg_time_watched / 1000) : null,
      duration: num(v.length), retention: retentionOf(i.post_video_retention_graph),
      follows: num(i.post_video_followers), likes, comments: null,
      // Meta reports Reels shares and comments as one "social actions" number.
      shares: num(i.post_video_social_actions?.SHARE ?? i.post_video_social_actions), saves: null
    });
  }
  const seen = new Set(videos.map((v) => v.id));
  const vids = await pages(`${pid}/videos?fields=id,title,description,created_time,permalink_url,length,picture,published,status,likes.summary(true).limit(0),comments.summary(true).limit(0)&limit=50`, tk).catch((e) => { warnOnce('facebook videos', e.message); return []; });
  for (const v of vids) {
    if (seen.has(v.id)) continue;
    // Like YouTube, only published videos count; scheduled or draft uploads are left out.
    if (v.published === false) continue;
    const i = await insights(v.id, ['total_video_views', 'total_video_avg_time_watched', 'total_video_view_total_time', 'total_video_retention_graph'], tk);
    videos.push({
      id: v.id, kind: 'Video', title: (v.title || v.description || '(tanpa judul)').split('\n')[0].replace(/#[^\s#]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) || '(tanpa judul)', url: v.permalink_url ? 'https://www.facebook.com' + v.permalink_url : null,
      published: toJakartaDate(v.created_time), thumb: /^https:\/\//.test(v.picture || '') ? v.picture : null, views: num(i.total_video_views),
      watchHours: i.total_video_view_total_time != null ? Math.round(i.total_video_view_total_time / 60000) / 60 : null,
      avgWatchTime: i.total_video_avg_time_watched != null ? r1(i.total_video_avg_time_watched / 1000) : null,
      duration: num(v.length), retention: retentionOf(i.total_video_retention_graph),
      follows: null, likes: num(v.likes?.summary?.total_count), comments: num(v.comments?.summary?.total_count), shares: null, saves: null
    });
  }

  const total = (k) => videos.reduce((a, v) => a + (v[k] || 0), 0);
  const watched = videos.filter((v) => v.avgWatchTime != null && v.views);
  const avgWatchTime = watched.length ? r1(watched.reduce((a, v) => a + v.avgWatchTime * v.views, 0) / watched.reduce((a, v) => a + v.views, 0)) : null;
  const prevDaily = prev?.daily || [];
  const last = prevDaily.filter((r) => r.date < todayJakarta()).pop();
  const follows = total('follows');
  const daily = upsertSnapshotDay(prevDaily, todayJakarta(), {
    followers: num(page.followers_count ?? page.fan_count), views: total('views'), watchHours: total('watchHours'),
    likes: total('likes'), comments: total('comments'), shares: total('shares'), saves: null, follows
  }, { avgWatchTime, followsReels: last?.cum?.follows != null ? Math.max(0, follows - last.cum.follows) : null });
  // When the Page token and its data access expire (unix seconds; 0 = never). The site warns 30 days ahead.
  let access = null;
  try {
    const t = (await get('debug_token?input_token=' + encodeURIComponent(tk), tk)).data || {};
    const iso = (x) => (x ? new Date(x * 1000).toISOString() : null);
    access = { tokenExpires: iso(t.expires_at), dataAccessExpires: iso(t.data_access_expires_at) };
  } catch (e) { warnOnce('facebook debug_token', e.message); }
  return { platform: 'facebook', handle: page.name, daily, videos, access };
}

export async function fetchInstagram(env, prev) {
  const tk = env.META_PAGE_TOKEN, ig = env.IG_USER_ID;
  const user = await get(`${ig}?fields=username,followers_count,media_count`, tk);
  const media = await pages(`${ig}/media?fields=id,caption,media_type,media_product_type,timestamp,permalink,thumbnail_url,like_count,comments_count&limit=50`, tk, 1000);
  const videos = [];
  for (const m of media) {
    if (m.media_type !== 'VIDEO' && m.media_product_type !== 'REELS') continue;
    const i = await insights(m.id, ['views', 'reach', 'saved', 'shares', 'ig_reels_avg_watch_time', 'ig_reels_video_view_total_time', 'reels_skip_rate'], tk);
    videos.push({
      id: m.id, title: (m.caption || '(tanpa judul)').split('\n')[0].replace(/#[^\s#]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) || '(tanpa judul)', url: m.permalink, published: toJakartaDate(m.timestamp),
      views: num(i.views), likes: num(m.like_count), comments: num(m.comments_count), shares: num(i.shares), saves: num(i.saved),
      watchHours: i.ig_reels_video_view_total_time != null ? Math.round(i.ig_reels_video_view_total_time / 60000) / 60 : null,
      avgWatchTime: i.ig_reels_avg_watch_time != null ? r1(i.ig_reels_avg_watch_time / 1000) : null,
      skipRate: num(i.reels_skip_rate),
      thumb: /^https:\/\//.test(m.thumbnail_url || '') ? m.thumbnail_url : null
    });
  }
  let profileViews = null;
  try {
    const r = await get(`${ig}/insights?metric=profile_views&period=day&metric_type=total_value`, tk);
    profileViews = r.data?.[0]?.total_value?.value ?? null;
  } catch { /* not available */ }
  const total = (k) => videos.reduce((a, v) => a + (v[k] || 0), 0);
  const wavg = (k) => { const s = videos.filter((v) => v[k] != null && v.views); const w = s.reduce((a, v) => a + v.views, 0); return w ? r1(s.reduce((a, v) => a + v[k] * v.views, 0) / w) : null; };
  const daily = upsertSnapshotDay(prev?.daily || [], todayJakarta(), {
    followers: num(user.followers_count), views: total('views'), watchHours: total('watchHours'), likes: total('likes'), comments: total('comments'), shares: total('shares'), saves: total('saves')
  }, { skipRate: wavg('skipRate'), avgWatchTime: wavg('avgWatchTime'), profileViews });
  return { platform: 'instagram', handle: '@' + user.username, daily, videos };
}
