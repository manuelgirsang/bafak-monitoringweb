// TikTok: Display API (Login Kit). Gives follower count and per-video views, likes, comments, shares.
// Secrets: TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_REFRESH_TOKEN (scopes: user.info.basic, user.info.stats, video.list)
// Watch time, full-watch rate, For You traffic and profile views need TikTok API for Business; added once that access is approved.
import { http, num, todayJakarta, toJakartaDate, upsertSnapshotDay } from './util.mjs';

export const tiktokSecrets = ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET', 'TIKTOK_REFRESH_TOKEN'];

export async function fetchTikTok(env, prev) {
  const t = await http('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_key: env.TIKTOK_CLIENT_KEY, client_secret: env.TIKTOK_CLIENT_SECRET, grant_type: 'refresh_token', refresh_token: env.TIKTOK_REFRESH_TOKEN })
  });
  if (t.refresh_token && t.refresh_token !== env.TIKTOK_REFRESH_TOKEN) {
    console.warn('TikTok returned a new refresh token. Update the TIKTOK_REFRESH_TOKEN secret before it expires (valid ~365 days).');
  }
  const auth = { Authorization: 'Bearer ' + t.access_token };

  const user = (await http('https://open.tiktokapis.com/v2/user/info/?fields=display_name,username,follower_count,likes_count,video_count', { headers: auth })).data.user;

  const videos = [];
  let cursor = null, more = true;
  while (more && videos.length < 2000) {
    const r = await http('https://open.tiktokapis.com/v2/video/list/?fields=id,title,video_description,create_time,share_url,view_count,like_count,comment_count,share_count,duration', {
      method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(cursor ? { max_count: 20, cursor } : { max_count: 20 })
    });
    (r.data.videos || []).forEach((v) => videos.push({
      id: v.id, title: (v.title || v.video_description || '(tanpa judul)').split('\n')[0].replace(/#[^\s#]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) || '(tanpa judul)', url: v.share_url,
      published: toJakartaDate(v.create_time * 1000), duration: v.duration,
      views: num(v.view_count), likes: num(v.like_count), comments: num(v.comment_count), shares: num(v.share_count), saves: null,
      watchHours: null, fullWatch: null, avgWatchTime: null
    }));
    more = r.data.has_more; cursor = r.data.cursor;
  }

  const total = (k) => videos.reduce((a, v) => a + (v[k] || 0), 0);
  const daily = upsertSnapshotDay(prev?.daily || [], todayJakarta(), {
    followers: num(user.follower_count), views: total('views'), likes: total('likes'), comments: total('comments'), shares: total('shares'), saves: null, watchHours: null
  });
  return { platform: 'tiktok', handle: '@' + (user.username || 'bafakbapakfakta'), daily, videos };
}
