// YouTube: Data API v3 (videos, subscriber count) + YouTube Analytics API (daily series, watch time, retention).
// Secrets: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN (scopes: youtube.readonly, yt-analytics.readonly)
import { http, num, r1, todayJakarta, dateAdd } from './util.mjs';

export const youtubeSecrets = ['YT_CLIENT_ID', 'YT_CLIENT_SECRET', 'YT_REFRESH_TOKEN'];

async function token(env) {
  const body = new URLSearchParams({ client_id: env.YT_CLIENT_ID, client_secret: env.YT_CLIENT_SECRET, refresh_token: env.YT_REFRESH_TOKEN, grant_type: 'refresh_token' });
  const t = await http('https://oauth2.googleapis.com/token', { method: 'POST', body });
  return t.access_token;
}

function iso8601secs(d) {
  const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || '');
  return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : null;
}

async function report(auth, params) {
  const q = new URLSearchParams({ ids: 'channel==MINE', ...params });
  const r = await http('https://youtubeanalytics.googleapis.com/v2/reports?' + q, { headers: auth });
  const cols = r.columnHeaders.map((c) => c.name);
  return (r.rows || []).map((row) => Object.fromEntries(row.map((v, i) => [cols[i], v])));
}

export async function fetchYouTube(env, prev) {
  const auth = { Authorization: 'Bearer ' + (await token(env)) };
  const api = (p) => http('https://www.googleapis.com/youtube/v3/' + p, { headers: auth });

  const ch = (await api('channels?part=snippet,statistics,contentDetails&mine=true')).items[0];
  const subscribers = num(ch.statistics.subscriberCount);
  const uploads = ch.contentDetails.relatedPlaylists.uploads;
  const created = (ch.snippet.publishedAt || '2015-01-01').slice(0, 10);

  // All uploaded videos
  const ids = [];
  let page = '';
  do {
    const r = await api(`playlistItems?part=contentDetails&maxResults=50&playlistId=${uploads}${page ? '&pageToken=' + page : ''}`);
    r.items.forEach((i) => ids.push(i.contentDetails.videoId));
    page = r.nextPageToken;
  } while (page && ids.length < 2000);
  const videos = [];
  for (let i = 0; i < ids.length; i += 50) {
    const r = await api('videos?part=snippet,statistics,contentDetails,status&id=' + ids.slice(i, i + 50).join(','));
    r.items.forEach((v) => {
      // Only public videos count; private, unlisted and scheduled uploads are left out.
      if (v.status && v.status.privacyStatus !== 'public') return;
      const secs = iso8601secs(v.contentDetails.duration);
      videos.push({
        id: v.id, title: v.snippet.title.replace(/#[^\s#]+/g, '').replace(/\s+/g, ' ').trim() || v.snippet.title, url: 'https://www.youtube.com/watch?v=' + v.id,
        published: new Date(new Date(v.snippet.publishedAt).getTime() + 7 * 3600e3).toISOString().slice(0, 10),
        // Shorts are vertical videos up to 3 minutes; the API has no Shorts flag, so duration is used as the signal.
        kind: secs != null && secs <= 180 ? 'Shorts' : 'Video', duration: secs,
        views: num(v.statistics.viewCount), likes: num(v.statistics.likeCount), comments: num(v.statistics.commentCount), shares: null, saves: null,
        watchHours: null, avgPct: null, subsGained: null
      });
    });
  }

  const end = todayJakarta();
  // Lifetime per-video analytics (watch time, retention, subscribers gained, shares)
  try {
    const rows = await report(auth, { startDate: created, endDate: end, dimensions: 'video', metrics: 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,shares', sort: '-views', maxResults: '200' });
    const byId = Object.fromEntries(rows.map((r) => [r.video, r]));
    videos.forEach((v) => {
      const a = byId[v.id];
      if (!a) return;
      v.watchHours = a.estimatedMinutesWatched / 60; // kept to the minute; the site shows minutes
      v.avgPct = r1(a.averageViewPercentage);
      v.avgDur = a.averageViewDuration; // seconds
      v.subsGained = a.subscribersGained;
      v.shares = a.shares;
    });
  } catch (e) { console.warn('youtube per-video analytics:', e.message); }

  // Audience retention curve (lifetime) for every video with views (up to 200): share of viewers still watching at
  // each 1% of the video. Values above 1 mean parts were rewatched. One request per video (API rule).
  const ranked = videos.filter((v) => v.views > 0).sort((a, b) => b.views - a.views).slice(0, 200);
  for (const v of ranked) {
    try {
      const rows = await report(auth, { startDate: v.published < created ? created : dateAdd(v.published, -1), endDate: end, dimensions: 'elapsedVideoTimeRatio', metrics: 'audienceWatchRatio', filters: 'video==' + v.id, sort: 'elapsedVideoTimeRatio' });
      if (rows.length > 5) v.retention = rows.map((r) => [Math.round(r.elapsedVideoTimeRatio * 100) / 100, Math.round(r.audienceWatchRatio * 1000) / 1000]);
    } catch (e) { console.warn('youtube retention ' + v.id + ':', e.message); break; }
  }

  // Daily series for the last 365 days
  const start = dateAdd(end, -365);
  let days;
  try {
    days = await report(auth, { startDate: start, endDate: end, dimensions: 'day', metrics: 'views,engagedViews,estimatedMinutesWatched,averageViewPercentage,subscribersGained,subscribersLost,likes,comments,shares', sort: 'day' });
  } catch (e) {
    console.warn('youtube daily (with engagedViews) failed, retrying without:', e.message);
    days = await report(auth, { startDate: start, endDate: end, dimensions: 'day', metrics: 'views,estimatedMinutesWatched,averageViewPercentage,subscribersGained,subscribersLost,likes,comments,shares', sort: 'day' });
  }
  let feed = {};
  try {
    const rows = await report(auth, { startDate: start, endDate: end, dimensions: 'day,insightTrafficSourceType', metrics: 'views' });
    rows.filter((r) => r.insightTrafficSourceType === 'SHORTS').forEach((r) => { feed[r.day] = r.views; });
    rows.forEach((r) => { if (r.views && feed[r.day] == null) feed[r.day] = 0; });
  } catch (e) { console.warn('youtube shorts feed:', e.message); }

  // Rebuild follower count per day backwards from today's subscriber count.
  const daily = days.map((d) => ({
    date: d.day, views: d.views, watchHours: d.estimatedMinutesWatched / 60,
    newFollowers: d.subscribersGained, lostFollowers: d.subscribersLost,
    likes: d.likes, comments: d.comments, shares: d.shares, saves: null,
    avgPct: r1(d.averageViewPercentage),
    engagedPct: d.engagedViews != null && d.views ? r1(d.engagedViews / d.views * 100) : null,
    shortsFeedViews: feed[d.day] ?? null
  }));
  let f = subscribers;
  for (let i = daily.length - 1; i >= 0; i--) { daily[i].followers = f; f -= (daily[i].newFollowers || 0) - (daily[i].lostFollowers || 0); }
  // Analytics data lags 1-3 days; drop trailing days that have no data yet.
  while (daily.length && !daily[daily.length - 1].views) daily.pop();
  // Skip the empty days before the channel's first view so 'Semua waktu' starts at the real beginning.
  while (daily.length > 1 && !daily[0].views && !daily[0].newFollowers) daily.shift();

  return { platform: 'youtube', handle: ch.snippet.customUrl || ch.snippet.title, daily, videos, liveFollowers: subscribers };
}
