/* Platform module page (TikTok, Facebook, YouTube, Instagram). The platform id comes from <body data-platform>. */
(function () {
  'use strict';
  var B = window.BAFAK;
  var esc = B.esc, hint = B.hint;
  var root = document.getElementById('app');
  var id = document.body.getAttribute('data-platform');
  var P = B.PLAT[id];

  function pctPoints(n) { return B.signed(n, function (x) { return B.dec(x, 1) + ' poin'; }); }
  function secs(n) { return B.isNum(n) ? B.dec(n, 1) + ' dtk' : '—'; }
  var FMT = {
    pct: { v: function (n) { return B.pct(n); }, d: function (c, p) { return pctPoints(c - p); } },
    num1: { v: function (n) { return B.dec(n, 1); }, d: function (c, p) { return B.signed(c - p, function (x) { return B.dec(x, 1); }); } },
    int: { v: B.int, d: function (c, p) { return B.signed(B.change(c, p), function (x) { return B.dec(x, 1) + '%'; }); } },
    sec: { v: secs, d: function (c, p) { return B.signed(c - p, function (x) { return B.dec(x, 1) + ' dtk'; }); } },
    ratio: { v: function (n) { return B.isNum(n) ? Math.round(n) + '% : ' + (100 - Math.round(n)) + '%' : '—'; }, d: function (c, p) { return pctPoints(c - p); } }
  };

  /* Per-platform module layout. Indicator values come from data.indicators[period][key] = {value, prev}. */
  var CONFIG = {
    youtube: {
      summaryHint: 'ytSummary', viewHint: 'ytView', followerHint: 'subs', growthHint: 'ytGrowth', allHint: 'ytAll', titleHint: 'ytJudul', perVideoHint: 'ytPerVideo',
      kpiExtra: { key: 'avgPct', label: 'Rata-rata % ditonton', hint: 'avgPct', fmt: 'pct' },
      section: { title: 'YouTube Shorts Performance', hint: 'shortsSec', rows: [
        { key: 'swipeWatched', label: 'Ditonton vs di-swipe', hint: 'swipe', fmt: 'ratio', note: 'Estimasi. Angka resmi hanya tersedia di YouTube Studio.' },
        { key: 'avgPct', label: 'Rata-rata % ditonton', hint: 'avgPct', fmt: 'pct', note: 'Dapat melebihi 100% bila penonton menonton ulang.' },
        { key: 'shortsFeed', label: 'Traffic dari Shorts feed', hint: 'feed', fmt: 'pct', note: 'Porsi view dari feed Shorts.' },
        { key: 'subsPerK', label: 'Subscriber per 1.000 view', hint: 'spk', fmt: 'num1', note: 'Subscriber didapat ÷ view × 1.000.' },
        { key: 'sharesPerK', label: 'Share per 1.000 view', hint: 'shareK', fmt: 'num1', note: 'Share ÷ view × 1.000.' }
      ] },
      perVideo: [
        { key: 'views', title: 'View per video', hint: 'viewPer', yTitle: 'View', fmt: B.compact },
        { key: 'watchMin', title: 'Watch time per video (menit)', hint: 'whPer', yTitle: 'Menit ditonton', fmt: B.int },
        { key: 'subsGained', title: 'Subscriber didapat per video', hint: 'subPer', yTitle: 'Subscriber baru', fmt: function (n) { return B.signed(n, B.int); } }
      ],
      kinds: [['Shorts', 'Shorts'], ['Video', 'Video']], kindHint: 'jenis',
      cols: [
        { key: 'avgPct', label: 'Avg % ditonton', hint: 'avgPct', render: function (v) { return B.pct(v.avgPct, 0); } },
        { key: 'watchMin', label: 'Watch time (menit)', hint: 'wh', render: function (v) { return B.int(v.watchMin); } },
        { key: 'spk', label: 'Subs / 1.000 view', hint: 'spk', render: function (v) { return B.dec(v.spk, 1); } }
      ],
      extra: function (v) { v.spk = v.views && B.isNum(v.subsGained) ? v.subsGained / v.views * 1000 : null; }
    },
    tiktok: {
      kpiExtra: { key: 'fullWatch', label: '% ditonton sampai habis', hint: 'tt_fullWatch', fmt: 'pct' },
      section: { title: 'TikTok Performance', hint: 'ttSec', rows: [
        { key: 'fullWatch', label: '% ditonton sampai habis', hint: 'tt_fullWatch', fmt: 'pct', note: 'Rata-rata dari seluruh video pada periode ini.' },
        { key: 'avgWatchTime', label: 'Rata-rata waktu tonton', hint: 'tt_avgTime', fmt: 'sec', note: 'Dibandingkan dengan durasi video.' },
        { key: 'fyp', label: 'Traffic dari For You', hint: 'tt_fyp', fmt: 'pct', note: 'Porsi view dari halaman For You.' },
        { key: 'shareSavePerK', label: 'Share + Save per 1.000 view', hint: 'tt_shareSaveK', fmt: 'num1', note: '(Share + Save) ÷ view × 1.000.' },
        { key: 'profileViews', label: 'Kunjungan profil', hint: 'tt_profileViews', fmt: 'int', note: 'Jumlah dalam periode ini.' },
        { key: 'newViewers', label: 'Penonton baru', hint: 'tt_newViewers', fmt: 'pct', note: 'Sisanya adalah penonton yang kembali.' }
      ] },
      perVideo: [
        { key: 'views', title: 'View per video', hint: 'viewPer', yTitle: 'View', fmt: B.compact },
        { key: 'watchMin', title: 'Watch time per video (menit)', hint: 'tt_whPer', yTitle: 'Menit ditonton', fmt: B.int },
        { key: 'shareSave', title: 'Share + Save per video', hint: 'tt_shareSavePer', yTitle: 'Share + Save', fmt: B.compact }
      ],
      cols: [
        { key: 'fullWatch', label: '% ditonton habis', hint: 'tt_fullWatch', render: function (v) { return B.pct(v.fullWatch, 0); } },
        { key: 'avgWatchTime', label: 'Avg waktu tonton', hint: 'tt_avgTime', render: function (v) { return secs(v.avgWatchTime); } },
        { key: 'shares', label: 'Share', hint: 'share', render: function (v) { return B.compact(v.shares); } },
        { key: 'saves', label: 'Save', hint: 'tt_save', render: function (v) { return B.compact(v.saves); } }
      ],
      extra: function (v) { v.shareSave = (v.shares || 0) + (v.saves || 0); }
    },
    facebook: {
      viewHint: 'fbView',
      kpiExtra: { key: 'avgWatchTime', label: 'Rata-rata waktu tonton', hint: 'avgTime', fmt: 'sec' },
      section: { title: 'Video & Reels Performance', hint: 'fbSec', rows: [
        { key: 'views3s', label: 'View (3 detik)', hint: 'fbView', fmt: 'int', note: 'Untuk Reels dihitung setiap kali mulai diputar.' },
        { key: 'avgWatchTime', label: 'Rata-rata waktu tonton', hint: 'avgTime', fmt: 'sec', note: 'Rata-rata dari seluruh video dan Reels.' },
        { key: 'sharesPerK', label: 'Share per 1.000 view', hint: 'shareK', fmt: 'num1', note: 'Untuk Reels, share digabung dengan komentar oleh Facebook.' },
        { key: 'followsReels', label: 'Follow dari Reels', hint: 'followsReels', fmt: 'int', note: 'Jumlah dalam periode ini.' },
        { key: 'nonFollower', label: 'Reach ke non-follower', hint: 'nonFollower', na: true, note: 'Tidak tersedia via API Facebook.' }
      ] },
      perVideo: [
        { key: 'views', title: 'View per video', hint: 'viewPer', yTitle: 'View', fmt: B.compact },
        { key: 'watchMin', title: 'Watch time per video (menit)', hint: 'whPer', yTitle: 'Menit ditonton', fmt: B.int },
        { key: 'follows', title: 'Follow per video', hint: 'followsPer', yTitle: 'Follow baru', fmt: function (n) { return B.signed(n, B.int); } }
      ],
      kinds: [['Reels', 'Reels'], ['Video', 'Video']], kindHint: 'fbJenis',
      cols: [
        { key: 'avgWatchTime', label: 'Avg waktu tonton', hint: 'avgTime', render: function (v) { return secs(v.avgWatchTime); } },
        { key: 'watchMin', label: 'Watch time (menit)', hint: 'wh', render: function (v) { return B.int(v.watchMin); } },
        { key: 'shares', label: 'Share', hint: 'share', render: function (v) { return B.compact(v.shares); } }
      ]
    },
    instagram: {
      kpiExtra: { key: 'skipRate', label: 'Skip rate', hint: 'skipRate', fmt: 'pct', lowerBetter: true },
      section: { title: 'Reels Performance', hint: 'igSec', rows: [
        { key: 'skipRate', label: 'Skip rate', hint: 'skipRate', fmt: 'pct', lowerBetter: true, note: 'Semakin rendah semakin baik.' },
        { key: 'avgWatchTime', label: 'Rata-rata waktu tonton', hint: 'avgTime', fmt: 'sec', note: 'Rata-rata dari seluruh Reels.' },
        { key: 'shareSavePerK', label: 'Share + Save per 1.000 view', hint: 'shareSaveK', fmt: 'num1', note: '(Share + Save) ÷ view × 1.000.' },
        { key: 'profileToFollow', label: 'Kunjungan profil → follow', hint: 'profileVisits', fmt: 'pct', note: 'Follower baru ÷ kunjungan profil.' },
        { key: 'nonFollower', label: 'Reach ke non-follower', hint: 'nonFollower', na: true, note: 'Tidak tersedia via API Instagram.' },
        { key: 'replays', label: 'Replay', hint: 'replays', na: true, note: 'Dihapus dari API Instagram sejak April 2025.' }
      ] },
      perVideo: [
        { key: 'views', title: 'View per video', hint: 'viewPer', yTitle: 'View', fmt: B.compact },
        { key: 'watchMin', title: 'Watch time per video (menit)', hint: 'whPer', yTitle: 'Menit ditonton', fmt: B.int },
        { key: 'shareSave', title: 'Share + Save per video', hint: 'shareSavePer', yTitle: 'Share + Save', fmt: B.compact }
      ],
      cols: [
        { key: 'skipRate', label: 'Skip rate', hint: 'skipRate', render: function (v) { return B.pct(v.skipRate, 0); } },
        { key: 'avgWatchTime', label: 'Avg waktu tonton', hint: 'avgTime', render: function (v) { return secs(v.avgWatchTime); } },
        { key: 'shares', label: 'Share', hint: 'sends', render: function (v) { return B.compact(v.shares); } },
        { key: 'saves', label: 'Save', hint: 'save', render: function (v) { return B.compact(v.saves); } }
      ],
      extra: function (v) { v.shareSave = (v.shares || 0) + (v.saves || 0); }
    }
  };
  var C = CONFIG[id];

  B.setupHints();
  B.load().then(function (data) {
    var d = data.platforms[id];
    if (!d) {
      root.innerHTML = B.header(id, data.shown) + '<main class="wrap"><p class="center-msg">Akun ' + esc(P.name) + ' belum terhubung, jadi modul ini disembunyikan. <a href="index.html">Kembali ke Homepage</a></p></main>';
      return;
    }
    (d.videos || []).forEach(function (v) { if (C.extra) C.extra(v); });
    function render(period) {
      root.innerHTML = page(data, d, period);
      B.bindPeriod(render);
      var pdf = document.getElementById('pdf');
      if (pdf) pdf.addEventListener('click', function () { window.BAFAK_REPORT.download(data, [id], period, 'platform'); });
      allTable(d, period);
      window.BAFAK_TODAY.render(document.getElementById('today-sum'), data, [id], period);
      var rs = document.getElementById('ret-video');
      if (rs) rs.addEventListener('change', function () { var v = d.videos.filter(function (x) { return x.id === rs.value; })[0]; if (v) { document.getElementById('ret-body').innerHTML = retBody(v); fillRetAi(); } });
      fillRetAi();
      B.fillAi(data, id, period);
      B.countUp(root);
    }
    render(B.getPeriod());
  }).catch(function (e) {
    root.innerHTML = '<p class="center-msg">Data belum bisa dimuat. Coba muat ulang halaman ini. (' + esc(e.message) + ')</p>';
  });

  /* How each indicator is computed from the daily series (fields written by scripts/fetch.mjs). */
  var SPEC = {
    swipeWatched: { wavg: 'engagedPct' },
    avgPct: { wavg: 'avgPct' },
    shortsFeed: { ratio: ['shortsFeedViews'], mult: 100 },
    subsPerK: { ratio: ['newFollowers'], mult: 1000 },
    sharesPerK: { ratio: ['shares'], mult: 1000 },
    fullWatch: { wavg: 'fullWatchPct' },
    avgWatchTime: { wavg: 'avgWatchTime' },
    fyp: { wavg: 'fypPct' },
    shareSavePerK: { ratio: ['shares', 'saves'], mult: 1000 },
    profileViews: { sum: 'profileViews' },
    newViewers: { wavg: 'newViewersPct' },
    views3s: { sum: 'views' },
    followsReels: { sum: 'followsReels' },
    skipRate: { wavg: 'skipRate' },
    profileToFollow: { ratio: ['newFollowers'], den: 'profileViews', mult: 100 }
  };
  function calc(rows, sp) {
    if (!rows.length) return null;
    if (sp.sum) return B.sum(rows, sp.sum);
    if (sp.wavg) {
      var num = 0, den = 0;
      rows.forEach(function (r) { if (B.isNum(r[sp.wavg])) { var wt = r.views || 0; num += r[sp.wavg] * wt; den += wt; } });
      return den ? num / den : null;
    }
    var dn = B.sum(rows, sp.den || 'views');
    if (!dn) return null;
    var nm = 0, any = false;
    sp.ratio.forEach(function (f) { var v = B.sum(rows, f); if (B.isNum(v)) { nm += v; any = true; } });
    return any ? nm / dn * sp.mult : null;
  }
  function ind(d, period, key) {
    var sp = SPEC[key];
    if (!sp) return {};
    var w = B.windowOf(d, period), m = B.matched(d, period), both = m.cur.length && m.prev.length;
    // cmp/prev: this period and the previous one over the days that have data in both (fair comparison).
    return { value: calc(w.cur, sp), cmp: both ? calc(m.cur, sp) : null, prev: both ? calc(m.prev, sp) : null };
  }
  function deltaSpan(cur, prev, fmt, lowerBetter, suffix) {
    if (!B.isNum(cur) || !B.isNum(prev)) return '';
    var diff = cur - prev;
    var cls = B.deltaClass(lowerBetter ? -diff : diff);
    return '<span class="delta ' + cls + '">' + fmt(cur, prev) + (suffix ? ' ' + suffix : '') + '</span>';
  }

  function page(data, d, period) {
    curD = d;
    var s = B.stats(d, period);
    var w = s.w;
    var fw = P.followerWord;
    var isAll = B.isAll(period);
    var vsTxt = isAll ? '' : 'vs ' + B.prevWord(period);
    function chg(c, p) { return B.signed(B.change(c, p), function (x) { return B.dec(x, 1) + '%'; }); }

    var pr = B.periodRange(period), pend = B.pendingDays(d, pr.start, pr.end).length > 0;
    var fl = d.daily.filter(function (x) { return x.date <= pr.end && B.isNum(x.followers); });
    if (!B.isNum(s.followers) && fl.length) s.followers = fl[fl.length - 1].followers; // newest known count (YouTube lags 1-2 days)
    var kx = ind(d, period, C.kpiExtra.key);
    // Days missing on one side are left out of every "vs" figure; this chip (with its (i)) says which and why.
    var cmpChip = isAll || (!B.isNum(s.views) && id !== 'youtube') ? '' : B.cmpChip([{ d: d, m: s.m }], !(s.m.cur.length && s.m.prev.length));
    var cmpNoteTxt = isAll || (!B.isNum(s.views) && id !== 'youtube') ? '' : B.cmpNoteText([{ d: d, m: s.m }], !(s.m.cur.length && s.m.prev.length));
    var kpis0 = [
      { label: 'Total view', hint: C.viewHint || 'ytView', value: B.compact(s.views), delta: deltaSpan(s.viewsCmp, s.viewsPrev, chg, false, vsTxt) + cmpChip },
      { label: 'Watch time (menit)', hint: id === 'tiktok' ? 'tt_wh' : 'wh', value: B.int(s.wh), delta: deltaSpan(s.whCmp, s.whPrev, chg) + cmpChip },
      { label: fw, hint: C.followerHint || 'follower', value: B.compact(s.followers), delta: B.isNum(s.net) || !pend ? '<span class="delta ' + B.deltaClass(s.net) + '">' + B.signed(s.net, B.int) + ' bersih</span>' : B.pendingChip(id, 'Pertumbuhan belum masuk') },
      { label: C.kpiExtra.label, hint: C.kpiExtra.hint, value: FMT[C.kpiExtra.fmt].v(kx.value), delta: deltaSpan(kx.cmp, kx.prev, FMT[C.kpiExtra.fmt].d, C.kpiExtra.lowerBetter) + cmpChip },
      { label: 'Engagement rate', hint: 'er', value: B.pct(s.er), delta: deltaSpan(s.erCmp, s.erPrev, FMT.pct.d) + cmpChip },
      { label: 'Median view/video', hint: 'median', value: B.compact(s.median), delta: deltaSpan(s.median, s.medianPrev, chg) }
    ];
    var sd = B.sparkDates(period);
    function dayVals(key) { return sd.map(function (dt) { var x = d.daily.filter(function (r) { return r.date === dt; })[0]; return x && B.isNum(x[key]) ? x[key] : null; }); }
    kpis0[0].spark = B.spark(dayVals('views'), shade(P.color), B.sparkLabel('view', sd));
    kpis0[2].spark = B.spark(dayVals('followers'), shade(P.color), B.sparkLabel(fw.toLowerCase(), sd));
    if (!C.viewHint) kpis0[0].hint = id === 'youtube' ? 'ytView' : 'view';
    var kpis = kpis0.filter(function (k, i) { return !(i === 1 && !dataHas(d, 'watchHours')) && !(i === 3 && !indHas(d, C.kpiExtra.key)); });
    var kpiHtml = '<div class="kpis">' + kpis.map(function (k) {
      var miss = pend && (k.value === '—' || k.value === '' || k.value == null);
      return '<div class="kpi"><div class="lbl">' + esc(k.label) + hint(k.hint, k.label) + '</div><span class="val">' + k.value + '</span>' + k.delta + (miss ? B.pendingChip(id) : '') + (k.spark || '') + '</div>';
    }).join('') + '</div>';

    var summary = '<section class="card gap-lg"><div class="card-title"><h2>Period Performance</h2>' + hint('periodPerf') + '</div>' + kpiHtml + B.analysisBox(analysis(d, s, period)) + '</section>';

    // Indicator table
    var indRows = C.section.rows.filter(function (r) { return !r.na && indHas(d, r.key); }).map(function (r) {
      var x = ind(d, period, r.key);
      var val = r.na ? '<span class="mute" style="font-size:14px;font-weight:400">Tidak tersedia</span>' : !B.isNum(x.value) && pend ? B.pendingChip(id) : FMT[r.fmt].v(x.value);
      var dl = r.na ? '—' : deltaSpan(x.cmp, x.prev, FMT[r.fmt].d, r.lowerBetter) || '—';
      return '<tr><td class="strong"><div class="th" style="display:flex;align-items:center;gap:6px"><span>' + esc(r.label) + '</span>' + hint(r.hint, r.label) + '</div></td><td class="big">' + val + '</td><td class="num">' + dl + '</td><td class="small">' + esc(r.note) + '</td></tr>';
    }).join('');
    var heads = [['Indikator', 'indikator', false], ['Nilai', 'nilai', true], ['vs ' + B.prevWord(period), 'vs', true], ['Catatan', 'catatan', false]].map(function (h) {
      return '<th class="' + (h[2] ? 'num' : '') + '"><div class="th"><span class="plain">' + h[0] + '</span>' + hint(h[1], h[0]) + '</div></th>';
    }).join('');
    var section = '<section class="card"><div class="card-title"><h2>' + esc(C.section.title) + '</h2>' + hint(C.section.hint) + '</div>' + (cmpNoteTxt ? '<div class="pending-note"><span class="kpi-pending">' + esc(cmpNoteTxt) + '</span></div>' : '') + '<div class="table-scroll"><table class="data" style="min-width:760px"><thead><tr>' + heads + '</tr></thead><tbody>' + indRows + '</tbody></table></div></section>';

    // Per Video + Audience Retention: one card, one video picker (all videos, newest first; default = newest upload).
    var vids = d.videos.slice().sort(function (a, b) { return a.published < b.published ? 1 : a.published > b.published ? -1 : b.views - a.views; });
    var pick = vids[0];
    var perVideo = '<section class="card" style="gap:16px"><div class="card-head"><div class="card-title"><h2>Video Insight</h2>' + hint(C.perVideoHint || 'perVideoSec') + '</div>' +
      (vids.length ? '<label class="ret-pick"><select id="ret-video" aria-label="Pilih video">' + vids.map(function (v) { return '<option value="' + esc(v.id) + '"' + (v === pick ? ' selected' : '') + '>' + esc(B.fmtDate(v.published)) + ' · ' + esc(B.shortTitle(v.title)) + ' (' + B.compact(v.views) + ' view)</option>'; }).join('') + '</select></label>' : '') + '</div>' +
      (vids.length ? '<div id="ret-body">' + retBody(pick) + '</div>' : '<p class="empty">Belum ada video.</p>') + '</section>';
    var retention = '';

    // Growth
    var gcur = B.isDay(period) ? B.windowOf(d, B.chartPeriod(period)).cur : w.cur;
    var series = [{ name: fw, color: shade(P.color), values: gcur.map(function (x) { return x.followers; }) }];
    var growth = '<section class="card" style="gap:12px"><div class="card-title"><h2>Growth</h2>' + hint(C.growthHint || 'modGrowth') + '</div>' + (gcur.length ? B.pendingNote([{ pid: id, name: P.name, days: B.pendingDays(d, gcur[0].date, B.periodRange(B.isDay(period) ? B.chartPeriod(period) : period).end) }]) : '') +
      '<span class="lead">' + (B.isNum(s.newFollowers) ? B.signed(s.newFollowers, B.int) + ' ' + fw.toLowerCase() + ' baru, ' : '') + (B.isNum(s.lostFollowers) ? '−' + B.int(s.lostFollowers) + ' berhenti mengikuti, ' : '') + (B.isNum(s.net) || !pend ? 'pertumbuhan bersih ' + B.signed(s.net, B.int) + (B.isToday(period) ? ' hari ini.' : B.isDay(period) ? ' pada tanggal ini.' : ' pada periode ini.') : 'Pertumbuhan ' + fw.toLowerCase() + ' untuk periode ini belum masuk.') + '</span>' +
      B.lineChart({ series: series, dates: gcur.map(function (x) { return x.date; }), yTitle: 'Jumlah ' + fw.toLowerCase(), fmt: B.compact, label: 'Grafik garis jumlah ' + fw.toLowerCase() + ' ' + P.name + ' per hari', height: 180 }) + '</section>';

    var all = '<section class="card"><div class="card-head"><div class="card-title"><h2>All Videos</h2>' + hint(C.allHint || 'allSec') + '</div></div><div id="all"></div>' +
      '</section>';

    var head = '<div class="page-head banner" style="--pc:' + esc(P.color) + '"><div class="banner-top"><span class="banner-logo plat" style="background:' + esc(P.linkBg || P.color) + '">' + B.platIcon(id) + '</span><div class="titles"><span class="crumb"><a href="index.html">Homepage</a> / ' + esc(P.name) + '</span><span class="kicker">Laporan Platform ' + esc(P.name) + '</span><h1>' + esc(P.name) + ' · ' + esc(d.handle || P.handle) + '</h1></div>' + B.liveChip(data.updated) + (id === 'youtube' ? '<span class="live-chip warn">Data YouTube tertunda 1–2 hari' + B.hint('ytDelay') + '</span>' : '') + '</div>' + B.healthChips(data, [id]) +
      
      '<div class="head-row"><div class="head-actions">' + B.periodSelect(period) + window.BAFAK_REPORT.button() + '</div>' + B.socialLinks([id]) + '</div></div>';

    return B.header(id, data.shown) + '<main class="wrap">' + head + B.sampleBanner(data) + '<div class="duo duo-top"><section class="card gap-lg" id="today-sum"></section>' + B.heroVideo(s.videos, period) + '</div>' + summary + B.aiSection() + '<div class="duo duo-even">' + section + growth + '</div>' + perVideo + retention + all + '</main>' + B.footer(data);
  }

  var curD = null;
  /* Data the platform's API access never provides is hidden instead of showing "—" (values that will
     fill in later keep their "—"). TikTok: Sandbox access; Instagram/Facebook: not in the Graph API. */
  function dataHas(d, key) { return B.provided(id, key); }
  function indHas(d, key) { return dataHas(d, key); }
  function rankOf(v, key) {
    var arr = curD.videos.filter(function (x) { return B.isNum(x[key]); }).sort(function (a, b) { return b[key] - a[key]; });
    var i = arr.indexOf(v);
    return i < 0 ? '' : 'Peringkat ' + (i + 1) + ' dari ' + arr.length + ' video';
  }
  function retBody(v) {
    var tiles = C.perVideo.filter(function (c) { return dataHas(curD, c.key === 'watchMin' ? 'watchHours' : c.key); }).map(function (c) {
      return '<div class="pv-tile"><span class="lbl">' + esc(c.title.replace(/ per video/i, '')) + hint(c.hint, c.title) + '</span><b>' + (B.videoPending(id, v, c.key) ? B.pendingChip(id) : B.isNum(v[c.key]) ? c.fmt(v[c.key]) : '—') + '</b><span class="sub">' + esc(B.isNum(v[c.key]) ? rankOf(v, c.key) : '') + '</span></div>';
    });
    var dur = B.isNum(v.avgDur) ? v.avgDur : v.avgWatchTime;
    if (!B.isNum(dur) && B.videoPending(id, v, 'avgDur') && dataHas(curD, 'avgDur')) tiles.push('<div class="pv-tile"><span class="lbl">Durasi tonton rata-rata' + hint(id === 'facebook' ? 'fbAvgDur' : 'avgDur') + '</span><b>' + B.pendingChip(id) + '</b></div>');
    if (B.isNum(dur)) tiles.push('<div class="pv-tile"><span class="lbl">Durasi tonton rata-rata' + hint(id === 'facebook' ? 'fbAvgDur' : 'avgDur') + '</span><b>' + B.fmtDur(dur) + '</b><span class="sub">' + (B.isNum(v.duration) ? 'dari ' + B.fmtDur(v.duration) + ' panjang video' : '') + '</span></div>');
    if (B.isNum(v.avgPct)) tiles.push('<div class="pv-tile"><span class="lbl">Rata-rata % ditonton' + hint('avgPct') + '</span><b>' + B.pct(v.avgPct, 1) + '</b><span class="sub">' + esc(rankOf(v, 'avgPct')) + '</span></div>');
    var has = v.retention && v.retention.length;
    var retAny = dataHas(curD, 'retention');
    var none = id === 'tiktok' || id === 'instagram' ? 'Grafik retensi tidak disediakan oleh akses ' + P.name + ' yang kita pakai sekarang.' :
      'Data retensi untuk video ini belum masuk. ' + (id === 'youtube' ? 'Kebijakan YouTube: data retensi baru tersedia 1–3 hari setelah video diunggah atau setelah view-nya cukup banyak.' : 'Kebijakan Facebook: data retensi baru dihitung 1–2 hari setelah video diunggah atau setelah view-nya cukup banyak.');
    return '<div class="pv-head">' + B.videoLink(v) + '<span class="sub">Diunggah ' + esc(B.fmtDay(v.published)) + '</span></div>' +
      '<div class="pv-tiles">' + tiles.join('') + '</div>' +
      (retAny ? '<div class="ret-chart"><div class="card-title" style="margin-top:8px"><h3>Audience Retention</h3>' + hint(id === 'youtube' ? 'ytRetention' : id === 'facebook' ? 'fbRetention' : 'retNone') + '</div>' +
      (has ? B.retentionChart({ points: v.retention, duration: v.duration, color: P.color, label: 'Grafik audience retention untuk video ' + v.title }) : '<p class="pending" role="status"><span class="pending-ic" aria-hidden="true">!</span>' + esc(none) + '</p>') + '</div>' : '') +
      '<div class="ret-ai" id="ret-ai" data-key="' + esc(id + ':' + v.id) + '"></div>';
  }
  /* AI Insight per video for retention: data/ai/retention.json = { videos: { "<platform>:<id>": { generatedAt, analisa, saran, ide } } } */
  function fillRetAi() {
    var box = document.getElementById('ret-ai');
    if (!box) return;
    var key = box.getAttribute('data-key');
    B.aiGet('retention.json').then(function (all) {
      if (!box.isConnected || box.getAttribute('data-key') !== key) return;
      var a = all && all.videos && all.videos[key];
      box.innerHTML = '<div class="card-title"><h3>AI Insight</h3>' + hint('retAi') + '</div>' + (a && (a.analisa || a.saran || a.ide) ?
        '<div class="ai-grid">' + B.aiList('Analisa', a.analisa) + B.aiList('Saran', a.saran) + B.aiList('Rekomendasi Konten', a.ide) + '</div>' :
        '<p class="ai-note">Belum ada analisa AI untuk video ini. Video baru dianalisa pada jadwal AI Insight berikutnya (08.45, 13.45, 18.45, dan 23.45 WIB).</p>');
    });
  }

  function shade(hex) {
    var n = parseInt(hex.slice(1), 16), f = 0.85;
    var r = Math.round((n >> 16) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function analysis(d, s, period) {
    var out = [];
    var ch = B.change(s.viewsCmp, s.viewsPrev);
    var why = B.isAll(period) ? '' : B.cmpNoteText([{ d: d, m: s.m }], !B.isNum(ch));
    if (B.isNum(ch)) {
      out.push('<strong>View ' + (ch >= 0 ? 'naik ' : 'turun ') + B.dec(Math.abs(ch), 1) + '% dibanding ' + B.prevWord(period) + '</strong> (' + B.compact(s.viewsPrev) + ' → ' + B.compact(s.viewsCmp) + '). Total periode ini ' + B.compact(s.views) + ' view' + (B.isNum(s.wh) ? ' dengan ' + B.int(s.wh) + ' menit tonton.' : '.') + (why ? ' ' + esc(why) : ''));
    } else {
      var prA = B.periodRange(period);
      if (!B.isNum(s.views) && B.pendingDays(d, prA.start, prA.end).length) out.push('<strong>View ' + esc(P.name) + ' untuk periode ini belum masuk.</strong> ' + (id === 'youtube' ? 'Kebijakan YouTube: data analytics hanya bisa diambil 1–2 hari setelah diunggah.' : ''));
      else if (B.isNum(s.views)) out.push('<strong>Total ' + B.compact(s.views) + ' view</strong> pada periode ini' + (B.isNum(s.wh) ? ', dengan ' + B.int(s.wh) + ' menit tonton.' : '.') + (why ? ' ' + esc(why) : ''));
    }
    var best = s.videos.slice().sort(function (a, b) { return b.views - a.views; })[0];
    if (best) {
      var times = s.median ? best.views / s.median : null;
      out.push('<strong>Video terbaik:</strong> "' + esc(best.title) + '" meraih ' + B.compact(best.views) + ' view sejak diunggah' + (B.isNum(times) && times >= 1.5 ? ', ' + B.dec(times, 1) + ' kali median video ' + P.name + ' pada periode ini.' : '.'));
    }
    var i = function (k) { return ind(d, period, k); };
    if (id === 'youtube') {
      var f = i('shortsFeed'), sp = i('subsPerK');
      if (B.isNum(f.value)) out.push('<strong>' + (f.value >= 50 ? 'Shorts menjadi mesin pertumbuhan channel.' : 'Sebagian besar view datang dari luar feed Shorts.') + '</strong> ' + B.pct(f.value, 0) + ' view berasal dari feed Shorts' + (B.isNum(sp.value) ? ', dengan ' + B.dec(sp.value, 1) + ' subscriber per 1.000 view' + (B.isNum(sp.prev) ? (sp.cmp >= sp.prev ? ' (lebih baik dari periode lalu).' : ' (lebih rendah dari periode lalu).') : '.') : '.'));
    } else if (id === 'tiktok') {
      var y = i('fyp'), fwt = i('fullWatch');
      if (B.isNum(y.value)) out.push('<strong>' + B.pct(y.value, 0) + ' view berasal dari halaman For You</strong>, artinya konten banyak direkomendasikan ke penonton baru' + (B.isNum(fwt.value) ? '; ' + B.pct(fwt.value, 0) + ' penonton menonton sampai habis.' : '.'));
    } else if (id === 'facebook') {
      var t = i('avgWatchTime'), fr = i('followsReels');
      if (B.isNum(t.value)) out.push('<strong>Rata-rata waktu tonton ' + B.dec(t.value, 1) + ' detik.</strong>' + (B.isNum(fr.value) ? ' Reels menghasilkan ' + B.int(fr.value) + ' follow baru pada periode ini.' : ''));
    } else if (id === 'instagram') {
      var sk = i('skipRate');
      if (B.isNum(sk.value)) out.push('<strong>Skip rate ' + B.pct(sk.value, 0) + '.</strong> ' + (sk.value <= 50 ? 'Pembuka Reels cukup kuat menahan penonton.' : 'Lebih dari separuh penonton menggeser di 3 detik pertama; pembuka video perlu diperkuat.'));
    }
    var last = d.videos.map(function (v) { return v.published; }).sort().pop();
    if (last) {
      var gap = B.daysBetween(last, s.w.end);
      out.push(gap >= 3 ? '<strong>Perlu perhatian:</strong> belum ada unggahan baru dalam ' + gap + ' hari terakhir. Rekomendasi: jaga ritme minimal satu unggahan setiap dua hari.' : (s.posts ? '<strong>Ritme unggahan terjaga:</strong> ' + B.int(s.posts) + ' unggahan pada periode ini, terakhir ' + B.fmtDate(last) + '.' : '<strong>Belum ada unggahan baru pada periode ini.</strong> Unggahan terakhir ' + B.fmtDate(last) + '.'));
    }
    return out;
  }

  function allTable(d, period) {
    var s = B.stats(d, period);
    var cols = [{ key: 'title', label: 'Judul', hint: C.titleHint || 'judul', render: B.videoLink, filter: { type: 'search' } }];
    if (C.kinds) cols.push({ key: 'kind', label: 'Jenis', hint: C.kindHint, cls: 'mute', filter: { type: 'select', options: C.kinds } });
    cols.push({ key: 'published', label: 'Upload date', hint: 'upload', render: function (v) { return B.fmtDate(v.published); }, filter: { type: 'date' } });
    cols.push({ key: 'views', label: 'View', hint: 'view', num: true, render: function (v) { return B.compact(v.views); } });
    C.cols.filter(function (c) { return dataHas(d, c.key === 'watchMin' ? 'watchHours' : c.key); }).forEach(function (c) { cols.push({ key: c.key, label: c.label, hint: c.hint, num: true, render: function (v, i) { return B.videoPending(id, v, c.key) ? B.pendingChip(id) : c.render(v, i); } }); });
    cols.push({ key: 'er', label: 'Engagement rate', hint: 'er', num: true, render: function (v) { return B.pct(v.er); } });
    B.table(document.getElementById('all'), { rows: s.videos, sortKey: 'views', cols: cols, minWidth: 1060, today: s.w.end });
  }
})();
