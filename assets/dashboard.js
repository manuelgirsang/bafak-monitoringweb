/* Dashboard (home) page */
(function () {
  'use strict';
  var B = window.BAFAK;
  var esc = B.esc, hint = B.hint;
  var root = document.getElementById('app');

  B.setupHints();
  B.load().then(function (data) {
    function render(period) {
      root.innerHTML = page(data, period);
      B.bindPeriod(render);
      tables(data, period);
    }
    render(B.getPeriod());
  }).catch(function (e) {
    root.innerHTML = '<p class="center-msg">Data belum bisa dimuat. Coba muat ulang halaman ini. (' + esc(e.message) + ')</p>';
  });

  function periodText(data, period) {
    var ends = data.shown.map(function (id) { return B.windowOf(data.platforms[id], period); });
    var start = ends.map(function (w) { return w.start; }).sort()[0];
    var end = ends.map(function (w) { return w.end; }).sort().pop();
    return { start: start, end: end };
  }

  function page(data, period) {
    var P = B.PLAT;
    if (!data.shown.length) {
      return B.header('dashboard', []) + '<main class="wrap"><p class="center-msg">Belum ada akun platform yang terhubung.</p></main>';
    }
    var pt = periodText(data, period);
    var rows = data.shown.map(function (id) {
      var d = data.platforms[id], s = B.stats(d, period), pr = B.progress(d);
      return { id: id, name: P[id].name, color: P[id].color, d: d, s: s, pr: pr };
    });

    // ---- Summary: progress ranking
    var ranked = rows.filter(function (r) { return r.pr; }).sort(function (a, b) { return b.pr.score - a.pr.score; });
    var scoreMax = Math.max(150, Math.ceil(Math.max.apply(null, ranked.map(function (r) { return r.pr.score; }).concat([0])) / 50) * 50);
    var today = ranked.length ? ranked.map(function (r) { return r.pr.date; }).sort().pop() : pt.end;
    var progressRows = ranked.map(function (r, i) {
      var pr = r.pr;
      var detail = 'View ' + B.signed(pr.viewsChange, function (n) { return B.dec(n, 0) + '%'; }) + ' · ' + P[r.id].followerWord.toLowerCase() + ' baru ' + B.signed(pr.newFollowers, B.int) +
        (B.isNum(pr.erPoints) ? ' · engagement ' + B.signed(pr.erPoints, function (n) { return B.dec(n, 1) + ' poin'; }) : '');
      return '<div class="hbar"><span class="name" style="font-weight:' + (i === 0 ? 700 : 500) + '"><span class="dot lg" style="background:' + r.color + '"></span>' + esc(r.name) + '</span>' +
        '<div style="display:flex;flex-direction:column;gap:4px;min-width:0"><div class="track tall"><div class="fill" style="width:' + Math.min(100, pr.score / scoreMax * 100).toFixed(1) + '%;background:' + r.color + '"></div><div class="base" style="left:' + (100 / scoreMax * 100).toFixed(1) + '%"></div></div><span class="detail">' + esc(detail) + '</span></div>' +
        '<span class="num big">' + pr.score + '</span></div>';
    }).join('');
    // Platforms that are connected but have fewer than 2 recorded days get a placeholder row instead of disappearing.
    progressRows += rows.filter(function (r) { return !r.pr; }).map(function (r) {
      var first = r.d.daily.length ? r.d.daily[0].date : null;
      var note = 'Data harian baru mulai dicatat' + (first ? ' ' + B.fmtDay(first) : '') + '. Skor muncul besok, dan makin akurat setelah 7 hari.';
      return '<div class="hbar"><span class="name" style="font-weight:500"><span class="dot lg" style="background:' + r.color + '"></span>' + esc(r.name) + '</span>' +
        '<div style="display:flex;flex-direction:column;gap:4px;min-width:0"><div class="track tall"></div><span class="detail">' + esc(note) + '</span></div>' +
        '<span class="num big" style="color:var(--muted, #888)">–</span></div>';
    }).join('');
    var ticks = '';
    for (var t = 0; t <= scoreMax; t += 50) ticks += '<span>' + t + '</span>';

    var summary = '<section class="card gap-lg"><div class="card-title"><h2>Summary</h2>' + hint('summary') + '</div>' +
      '<div class="stack" style="gap:4px"><div class="card-title"><h3>Peringkat kemajuan platform hari ini · ' + esc(B.fmtDay(today)) + '</h3>' + hint('progress') + '</div><span class="lead">Performa hari ini dibandingkan rata-rata 7 hari sebelumnya.</span></div>' +
      '<div class="chart-row" style="gap:12px"><div class="axis-y"><span>Platform</span></div><div class="chart-body" style="gap:14px">' + progressRows +
      '<div class="hbar"><span></span><div class="ticks top-rule">' + ticks + '</div><span></span></div>' +
      '<div class="axis-x-title">Skor Kemajuan · garis putus-putus = 100 (kondisi biasa)</div></div></div>' +
      B.analysisBox(analysis(rows, ranked, data, period)) + '</section>';

    // ---- Comparison
    var comparison = '<section class="card"><div class="card-head"><div class="card-title"><h2>Platform Comparison</h2>' + hint('comparison') + '</div><span class="note">Klik judul kolom untuk mengurutkan</span></div><div id="cmp"></div>' +
      '<p class="note">Catatan metodologi: definisi "view" berbeda di tiap platform, sehingga perbandingan antarplatform bersifat indikatif. Tanda "—" berarti platform belum menyediakan angka tersebut.</p></section>';

    // ---- Bar charts
    function bars(title, key, fmt, xTitle, defKey) {
      return '<div class="card"><div class="card-title"><h2 class="small-h2" style="font-size:16px;font-weight:600">' + esc(title) + '</h2>' + hint(defKey) + '</div>' +
        B.hbarChart({ yTitle: 'Platform', xTitle: xTitle, fmt: fmt, rows: rows.map(function (r) { return { name: r.name, color: r.color, value: r.s[key], label: fmt(r.s[key]) }; }) }) + '</div>';
    }
    var charts = '<section class="grid-3">' +
      bars('Total view per platform', 'views', B.compact, 'Total View', 'chartView') +
      bars('Total watch hour per platform', 'wh', B.int, 'Total Watch Hour', 'chartWh') +
      bars('Follower per platform', 'followers', B.compact, 'Total Follower', 'chartFollower') + '</section>';

    // ---- Growth
    var dates = [];
    var gw = function (r) { return period === 'today' ? B.windowOf(r.d, '7').cur : r.s.w.cur; };
    rows.forEach(function (r) { gw(r).forEach(function (x) { if (dates.indexOf(x.date) < 0) dates.push(x.date); }); });
    dates.sort();
    var series = rows.map(function (r) {
      var map = {}, acc = 0;
      gw(r).forEach(function (x) { acc += (x.newFollowers || 0) - (x.lostFollowers || 0); map[x.date] = acc; });
      return { name: r.name, color: r.color, values: dates.map(function (dt) { return B.isNum(map[dt]) ? map[dt] : null; }) };
    });
    var dailyTotals = dates.map(function (dt) {
      var t = 0;
      rows.forEach(function (r) { gw(r).forEach(function (x) { if (x.date === dt && B.isNum(x.views)) t += x.views; }); });
      return t;
    });
    var growth = '<section class="card"><div class="card-title"><h2>Growth</h2>' + hint('growthSec') + (period === 'today' ? '<span class="note">grafik 7 hari terakhir, agar tren terlihat</span>' : '') + '</div><div class="grid-2">' +
      '<div class="stack"><div class="card-title"><h3>Pertumbuhan follower per platform</h3>' + hint('followerGrowth') + '</div>' +
      B.lineChart({ series: series, dates: dates, yTitle: 'Follower baru (kumulatif)', fmt: function (n) { return B.signed(n, B.compact); }, label: 'Grafik garis pertumbuhan follower per platform', legend: true, zeroBase: true }) + '</div>' +
      '<div class="stack"><div class="card-title"><h3>View harian, semua platform</h3>' + hint('dailyViews') + '</div>' +
      B.dailyBars({ values: dailyTotals, dates: dates, color: '#8FA7C7', yTitle: 'View per hari', fmt: B.compact }) + '</div></div></section>';

    var top = '<section class="card"><div class="card-head"><div class="card-title"><h2>Top 10 Video</h2>' + hint('top10') + '</div><span class="note">Filter di bawah judul kolom, klik judul kolom untuk mengurutkan</span></div><div id="top"></div>' +
      '<p class="note">View, watch hour, dan engagement rate per video adalah total sejak video diunggah.</p></section>';

    var head = '<div class="page-head"><div class="titles"><h1>BaFak Monitoring Page</h1><span class="meta-line">Periode ' + esc(B.rangeText(pt.start, pt.end)) +
      (data.updated ? ' · diperbarui ' + esc(B.fmtUpdated(data.updated)) : '') + ' · tekan tombol <span class="hint static" aria-hidden="true">i</span> untuk melihat penjelasan</span></div>' + B.periodSelect(period) + '</div>';

    return B.header('dashboard', data.shown) + '<main class="wrap">' + head + B.sampleBanner(data) + summary + comparison + charts + growth + top + '</main>' + B.footer(data);
  }

  function analysis(rows, ranked, data, period) {
    var P = B.PLAT, out = [];
    if (ranked.length) {
      var lead = ranked[0];
      var best = lead.d.videos.slice().filter(function (v) { return B.daysBetween(v.published, lead.pr.date) <= 3; }).sort(function (a, b) { return b.views - a.views; })[0];
      out.push('<strong>' + esc(lead.name) + ' memimpin kemajuan hari ini (skor ' + lead.pr.score + ').</strong> View hari ini ' + (lead.pr.viewsChange >= 0 ? 'naik ' : 'turun ') + B.dec(Math.abs(lead.pr.viewsChange), 0) + '% dibanding rata-rata 7 hari sebelumnya' +
        (best ? ', dengan pendorong utama video "' + esc(best.title) + '" (' + B.compact(best.views) + ' view).' : '.'));
    }
    var byGrowth = rows.filter(function (r) { return B.isNum(r.s.growth); }).sort(function (a, b) { return b.s.growth - a.s.growth; });
    if (byGrowth.length) {
      var g = byGrowth[0];
      out.push('<strong>' + esc(g.name) + ' mencatat pertumbuhan ' + P[g.id].followerWord.toLowerCase() + ' tertinggi pada periode ini</strong>, yaitu ' + B.signed(g.s.growth, function (n) { return B.dec(n, 1) + '%'; }) + ' (' + B.signed(g.s.net, B.int) + ' bersih).');
    }
    var weak = ranked.filter(function (r) { return r.pr.score < 95; }).pop();
    if (weak) {
      var last = weak.d.videos.map(function (v) { return v.published; }).sort().pop();
      var gap = last ? B.daysBetween(last, weak.pr.date) : null;
      out.push('<strong>' + esc(weak.name) + ' berada di bawah performa normal (skor ' + weak.pr.score + ').</strong> ' +
        (gap != null && gap >= 3 ? 'Penyebab utamanya tidak ada unggahan baru dalam ' + gap + ' hari terakhir. Rekomendasi: jaga ritme minimal satu unggahan setiap dua hari.' :
          'View hari ini turun ' + B.dec(Math.abs(Math.min(0, weak.pr.viewsChange)), 0) + '% dari rata-rata 7 hari sebelumnya; perlu dipantau apakah penurunan berlanjut.'));
    } else if (ranked.length) {
      out.push('<strong>Seluruh platform berada pada atau di atas performa normal hari ini.</strong> Pertahankan ritme unggahan saat ini.');
    }
    var all = [];
    rows.forEach(function (r) { r.s.videos.forEach(function (v) { all.push({ v: v, name: r.name }); }); });
    all.sort(function (a, b) { return b.v.views - a.v.views; });
    if (all.length) out.push('<strong>Video terbaik periode ini:</strong> "' + esc(all[0].v.title) + '" di ' + esc(all[0].name) + ' dengan ' + B.compact(all[0].v.views) + ' view.');
    return out;
  }

  function tables(data, period) {
    var P = B.PLAT;
    var rows = data.shown.map(function (id) {
      var s = B.stats(data.platforms[id], period);
      return { name: P[id].name, color: P[id].color, views: s.views, wh: s.wh, followers: s.followers, growth: s.growth, er: s.er, median: s.median, posts: s.posts };
    });
    B.table(document.getElementById('cmp'), {
      rows: rows, sortKey: 'views', minWidth: 900,
      cols: [
        { key: 'name', label: 'Platform', hint: 'platform', cls: 'strong', render: function (r) { return '<span class="cell-name"><span class="dot lg" style="background:' + r.color + '"></span>' + esc(r.name) + '</span>'; }, filter: { type: 'select', options: rows.map(function (r) { return [r.name, r.name]; }) } },
        { key: 'views', label: 'View', hint: 'view', num: true, render: function (r) { return B.compact(r.views); } },
        { key: 'wh', label: 'Watch hour', hint: 'wh', num: true, render: function (r) { return B.int(r.wh); } },
        { key: 'followers', label: 'Follower', hint: 'follower', num: true, render: function (r) { return B.compact(r.followers); } },
        { key: 'growth', label: 'Pertumbuhan', hint: 'growth', num: true, render: function (r) { return '<span class="' + B.deltaClass(r.growth) + '">' + B.signed(r.growth, function (n) { return B.dec(n, 1) + '%'; }) + '</span>'; } },
        { key: 'er', label: 'Engagement rate', hint: 'er', num: true, render: function (r) { return B.pct(r.er); } },
        { key: 'median', label: 'Median view/video', hint: 'median', num: true, render: function (r) { return B.compact(r.median); } },
        { key: 'posts', label: 'Posting', hint: 'posts', num: true, render: function (r) { return B.int(r.posts); } }
      ]
    });

    var vids = [], today = '';
    data.shown.forEach(function (id) {
      var d = data.platforms[id], s = B.stats(d, period);
      if (s.w.end > today) today = s.w.end;
      s.videos.forEach(function (v) {
        vids.push({ title: v.title, url: v.url, platform: P[id].name, color: P[id].color, published: v.published, views: v.views, wh: v.watchHours, er: v.er });
      });
    });
    B.table(document.getElementById('top'), {
      rows: vids, sortKey: 'views', limit: 10, minWidth: 960, today: today,
      cols: [
        { key: 'no', label: 'No', hint: 'no', sortable: false, cls: 'mute', render: function (r, i) { return i + 1; } },
        { key: 'title', label: 'Video', hint: 'video', render: B.videoLink, filter: { type: 'search' } },
        { key: 'platform', label: 'Platform', hint: 'platform', render: function (r) { return '<span class="cell-name"><span class="dot" style="background:' + r.color + '"></span>' + esc(r.platform) + '</span>'; }, filter: { type: 'select', options: data.shown.map(function (id) { return [P[id].name, P[id].name]; }) } },
        { key: 'published', label: 'Upload date', hint: 'upload', render: function (r) { return B.fmtDate(r.published); }, filter: { type: 'date' } },
        { key: 'views', label: 'View', hint: 'view', num: true, render: function (r) { return B.compact(r.views); } },
        { key: 'wh', label: 'Watch hour', hint: 'wh', num: true, render: function (r) { return B.int(r.wh); } },
        { key: 'er', label: 'Engagement rate', hint: 'er', num: true, render: function (r) { return B.pct(r.er); } }
      ]
    });
  }
})();
