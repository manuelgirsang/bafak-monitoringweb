// Generates the sample data shown while no platform account is connected.
// Usage: node scripts/make-sample.mjs [YYYY-MM-DD end date]
import { writeFileSync, mkdirSync } from 'node:fs';

const END = process.argv[2] || new Date(Date.now() + 7 * 3600e3 - 86400e3).toISOString().slice(0, 10);
const DAYS = 120;
let seed = 20261203;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const jitter = (n, p = 0.2) => n * (1 - p + rnd() * 2 * p);
const r1 = (n) => Math.round(n * 10) / 10;

function dateAdd(s, d) { const t = new Date(s + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); }

const TOPICS = ['Kenapa langit berwarna biru?', 'Hewan paling kuat di dunia', 'Fakta otak manusia', 'Asal usul kata "bapak"', 'Mitos minum air es',
  'Rahasia mie instan', 'Fakta tentang kucing', 'Kenapa kita menguap?', 'Fakta sejarah Jakarta', 'Fakta unik tentang tidur', 'Kenapa laut asin?',
  'Asal mula nasi goreng', 'Fakta gunung tertinggi', 'Kenapa bawang bikin nangis?', 'Fakta tentang petir', 'Mitos kerokan', 'Kenapa kopi bikin melek?',
  'Fakta unik Indonesia', 'Kenapa gajah takut tikus?', 'Fakta tentang bulan', 'Sejarah sambal', 'Kenapa kuku tumbuh?', 'Fakta tentang hujan',
  'Kenapa jari keriput di air?', 'Asal usul batik', 'Fakta tentang semut', 'Kenapa kita bermimpi?', 'Fakta tentang durian', 'Mitos makan malam bikin gemuk',
  'Fakta tentang komodo', 'Kenapa es mengapung?', 'Fakta tentang pelangi'];

function make(p) {
  const daily = [];
  const videos = [];
  let followers = p.followers0;
  let vid = 0;
  for (let i = 0; i < DAYS; i++) {
    const date = dateAdd(END, i - DAYS + 1);
    const trend = 1 + (i / DAYS) * p.trend;
    const weekend = [0, 6].includes(new Date(date + 'T00:00:00Z').getUTCDay()) ? 1.15 : 1;
    let views = jitter(p.views * trend * weekend, 0.25);
    const quiet = p.quietLast && i >= DAYS - p.quietLast;
    if (quiet) views *= 0.8;
    if (i === DAYS - 1) views *= p.todayBoost;
    views = Math.round(views);
    const newF = Math.round(jitter(views * p.followRate * (i === DAYS - 1 ? p.todayFollow : 1), 0.3));
    const lostF = Math.round(newF * jitter(p.lostRate, 0.3));
    followers += newF - lostF;
    const er = jitter(p.er, 0.12) * (i === DAYS - 1 ? p.todayEr : 1);
    const inter = views * er / 100;
    const row = {
      date, views, watchHours: p.whPerView == null ? null : Math.round(views * p.whPerView),
      newFollowers: newF, lostFollowers: lostF, followers,
      likes: Math.round(inter * 0.72), comments: Math.round(inter * 0.08), shares: Math.round(inter * 0.11), saves: p.saves ? Math.round(inter * 0.09) : null
    };
    p.extra(row, i);
    daily.push(row);
    if (!quiet && rnd() < p.postRate) {
      const t = TOPICS[(vid * 7 + p.offset) % TOPICS.length];
      const age = DAYS - i;
      const vv = Math.round(jitter(p.vidViews, 0.6) * Math.min(1, 0.35 + age / 6));
      const vi = vv * jitter(p.er, 0.2) / 100;
      const v = {
        id: p.id + '-' + (++vid), title: 'Contoh: ' + t, url: null, published: date,
        views: vv, watchHours: p.whPerView == null ? null : Math.round(vv * p.whPerView * jitter(1, 0.3)),
        likes: Math.round(vi * 0.72), comments: Math.round(vi * 0.08), shares: Math.round(vi * 0.11), saves: p.saves ? Math.round(vi * 0.09) : null
      };
      p.video(v);
      videos.push(v);
    }
  }
  return { platform: p.id, handle: p.handle, sample: true, updated: END + 'T10:30:00Z', daily, videos };
}

const sets = [
  { id: 'tiktok', handle: '@bafakbapakfakta', followers0: 38500, views: 36000, trend: 0.25, followRate: 0.0042, lostRate: 0.12, er: 7.9, saves: true, whPerView: 0.0055,
    postRate: 0.8, vidViews: 55000, offset: 0, todayBoost: 1.38, todayFollow: 1.6, todayEr: 1.1,
    extra: (r) => Object.assign(r, { fullWatchPct: r1(jitter(34, 0.1)), avgWatchTime: r1(jitter(19.5, 0.1)), fypPct: r1(jitter(78, 0.06)), profileViews: Math.round(r.views * jitter(0.018, 0.2)), newViewersPct: r1(jitter(71, 0.06)) }),
    video: (v) => Object.assign(v, { fullWatch: r1(jitter(34, 0.3)), avgWatchTime: r1(jitter(19, 0.25)) }) },
  { id: 'facebook', handle: 'Halaman BaFak', followers0: 8800, views: 7600, trend: 0.05, followRate: 0.0012, lostRate: 0.2, er: 3.6, saves: false, whPerView: 0.0045,
    postRate: 0.55, vidViews: 9000, offset: 11, todayBoost: 0.85, todayFollow: 0.6, todayEr: 0.92, quietLast: 3,
    extra: (r) => Object.assign(r, { avgWatchTime: r1(jitter(14, 0.12)), followsReels: Math.round(r.newFollowers * jitter(0.55, 0.2)) }),
    video: (v) => Object.assign(v, { kind: rnd() < 0.7 ? 'Reels' : 'Video', avgWatchTime: r1(jitter(14, 0.3)), follows: Math.round(v.views * jitter(0.001, 0.4)) }) },
  { id: 'youtube', handle: '@BaFakBapakFakta', followers0: 11300, views: 11000, trend: 0.15, followRate: 0.0032, lostRate: 0.16, er: 5.2, saves: false, whPerView: 0.018,
    postRate: 0.42, vidViews: 30000, offset: 5, todayBoost: 1.15, todayFollow: 1.12, todayEr: 1.02,
    extra: (r) => Object.assign(r, { engagedPct: r1(jitter(71, 0.05)), avgPct: r1(jitter(78, 0.06)), shortsFeedViews: Math.round(r.views * jitter(0.64, 0.06)) }),
    video: (v) => { const shorts = rnd() < 0.75; Object.assign(v, { kind: shorts ? 'Shorts' : 'Video', avgPct: r1(jitter(shorts ? 82 : 48, 0.15)), subsGained: Math.round(v.views * jitter(0.0032, 0.4)) }); if (!shorts) v.watchHours = Math.round(v.watchHours * 3); } }
];

mkdirSync('data/sample', { recursive: true });
for (const p of sets) {
  writeFileSync(`data/sample/${p.id}.json`, JSON.stringify(make(p)));
  console.log('wrote data/sample/' + p.id + '.json');
}
