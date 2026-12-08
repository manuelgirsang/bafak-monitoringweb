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
      document.getElementById('pdf').addEventListener('click', function () { window.BAFAK_REPORT.download(data, data.shown, period, 'home'); });
      tables(data, period);
      window.BAFAK_TODAY.render(document.getElementById('today-sum'), data, data.shown, period);
      B.fillAi(data, 'home', period);
      B.countUp(root);
    }
    render(B.getPeriod());
  }).catch(function (e) {
    root.innerHTML = '<p class="center-msg">Data belum bisa dimuat. Coba muat ulang halaman ini. (' + esc(e.message) + ')</p>';
  });

  function periodText(data, period) {
    var r = B.periodRange(period);
    return { start: r.start, end: r.end };
  }

  function page(data, period) {
    var P = B.PLAT;
    if (!data.shown.length) {
      return B.header('dashboard', []) + '<main class="wrap"><p class="center-msg">Belum ada akun platform yang terhubung.</p></main>';
    }
    var pt = periodText(data, period);
    var rows = data.shown.map(function (id) {
      var d = data.platforms[id], s = B.stats(d, period), pr = B.progress(d, period);
      return { id: id, name: P[id].name, color: P[id].color, d: d, s: s, pr: pr };
    });

    // ---- Summary: progress ranking
    var ranked = rows.filter(function (r) { return r.pr && B.isNum(r.pr.score); }).sort(function (a, b) { return b.pr.score - a.pr.score; });
    var scoreMax = Math.max(150, Math.ceil(Math.max.apply(null, ranked.map(function (r) { return r.pr.score; }).concat([0])) / 50) * 50);
    var progressRows = ranked.map(function (r, i) {
      var pr = r.pr;
      var detail = 'View ' + B.signed(pr.viewsChange, function (n) { return B.dec(n, 0) + '%'; }) + ' · ' + P[r.id].followerWord.toLowerCase() + ' baru ' + B.signed(pr.newFollowers, B.int) +
        (B.isNum(pr.erPoints) ? ' · engagement ' + B.signed(pr.erPoints, function (n) { return B.dec(n, 1) + ' poin'; }) : '');
      return '<div class="hbar"><span class="name" style="font-weight:' + (i === 0 ? 700 : 500) + '"><span class="dot lg" style="background:' + r.color + '"></span>' + esc(r.name) + '</span>' +
        '<div style="display:flex;flex-direction:column;gap:4px;min-width:0"><div class="track tall"><div class="fill" style="width:' + Math.min(100, pr.score / scoreMax * 100).toFixed(1) + '%;background:' + r.color + '"></div><div class="base" style="left:' + (100 / scoreMax * 100).toFixed(1) + '%"></div></div><span class="detail">' + esc(detail) + '</span>' + B.cmpChip([{ d: r.d, m: r.s.m }]) + '</div>' +
        '<span class="num big">' + pr.score + '</span></div>';
    }).join('');
    // Connected platforms without a score for this period get a placeholder row with the reason.
    progressRows += rows.filter(function (r) { return !(r.pr && B.isNum(r.pr.score)) && !(r.pr && r.pr.gone); }).map(function (r) {
      var note = (r.pr && r.pr.reason) || 'Belum ada data untuk periode ini.';
      return '<div class="hbar"><span class="name" style="font-weight:500"><span class="dot lg" style="background:' + r.color + '"></span>' + esc(r.name) + '</span>' +
        '<div style="display:flex;flex-direction:column;gap:4px;min-width:0"><div class="track tall"></div><span class="detail">' + (r.pr && r.pr.pendPid ? B.pendingChip(r.pr.pendPid) : esc(note)) + '</span></div>' +
        '<span class="num big" style="color:var(--muted, #888)">–</span></div>';
    }).join('');
    var ticks = '';
    for (var t = 0; t <= scoreMax; t += 50) ticks += '<span>' + t + '</span>';

    // ---- KPI strip: the period at a glance, all connected platforms together
    function tot(key) { var v = rows.map(function (r) { return r.s[key]; }).filter(B.isNum); return v.length ? v.reduce(function (a, b) { return a + b; }, 0) : null; }
    function delta(cur, prev, suffixFmt) {
      var c = B.change(cur, prev);
      if (!B.isNum(c)) return '<span class="delta flat">tanpa pembanding</span>';
      return '<span class="delta ' + B.deltaClass(c) + '">' + B.signed(c, function (n) { return B.dec(n, 1) + '%'; }) + ' vs ' + esc(B.prevWord(period)) + '</span>';
    }
    var allCur = [], allCurM = [], allPrevM = [];
    rows.forEach(function (r) { allCur = allCur.concat(r.s.w.cur); if (r.s.m.cur.length && r.s.m.prev.length) { allCurM = allCurM.concat(r.s.m.cur); allPrevM = allPrevM.concat(r.s.m.prev); } });
    // Comparisons only use platforms and days that have data in both periods; the chip says what was left out and why.
    var cmpItems = rows.filter(function (r) { return B.isNum(r.s.views) || r.id === 'youtube'; }).map(function (r) { return { d: r.d, m: r.s.m }; });
    var cmpNote = B.isAll(period) ? '' : B.cmpChip(cmpItems, !allCurM.length);
    // Followers: newest known count per platform (YouTube data lags 1-2 days, so the period may not contain it yet).
    var fT = rows.map(function (r) { var d = r.d.daily.filter(function (x) { return x.date <= pt.end && B.isNum(x.followers); }); return d.length ? d[d.length - 1].followers : null; }).filter(B.isNum).reduce(function (a, b) { return a + b; }, null);
    var vT = tot('views'), vC = tot('viewsCmp'), vP = tot('viewsPrev'), nT = tot('net'), pT = tot('posts'), ppT = tot('postsPrev');
    var erT = B.erOf(allCur), erC = allCurM.length ? B.erOf(allCurM) : null, erP = allPrevM.length ? B.erOf(allPrevM) : null;
    // Sparklines: the 7 days up to the period end, all platforms together.
    var sd = B.sparkDates(period);
    function daySum(key) { return sd.map(function (dt) { var t = 0, any = false; rows.forEach(function (r) { r.d.daily.forEach(function (x) { if (x.date === dt && B.isNum(x[key])) { t += x[key]; any = true; } }); }); return any ? t : null; }); }
    var sparkV = B.spark(daySum('views'), '#3B5C8C', B.sparkLabel('view', sd));
    var sparkF = B.spark(sd.map(function (dt) {
      var t = 0, n = 0;
      rows.forEach(function (r) { var d = r.d.daily.filter(function (x) { return x.date <= dt && B.isNum(x.followers); }); if (d.length) { t += d[d.length - 1].followers; n++; } });
      return n === rows.length ? t : null;
    }), '#2F6B4F', B.sparkLabel('follower', sd));
    // Platforms whose numbers for this period will still arrive (YouTube Analytics lag), named under the totals.
    var pending = rows.filter(function (r) { return !B.isNum(r.s.views) && (r.id === 'youtube' || B.isToday(period)); });
    var pendNote = pending.map(function (r) { return B.pendingChip(r.id, 'Belum termasuk ' + r.name); }).join('');
    var kpiTiles = [
      { label: 'Total view', hint: 'view', value: B.isNum(vT) ? B.compact(vT) : '—', delta: delta(vC, vP) + pendNote + cmpNote, spark: sparkV },
      { label: 'Total follower', hint: 'follower', value: B.isNum(fT) ? B.compact(fT) : '—', spark: sparkF, delta: '<span class="delta ' + B.deltaClass(nT) + '">' + (B.isNum(nT) ? B.signed(nT, B.int) + ' bersih ' + esc(periodName(period)) : 'belum ada data') + '</span>' },
      { label: 'Engagement rate', hint: 'er', value: B.isNum(erT) ? B.pct(erT) : '—', delta: B.isNum(erC) && B.isNum(erP) ? '<span class="delta ' + B.deltaClass(erC - erP) + '">' + B.signed(erC - erP, function (n) { return B.dec(n, 1) + ' poin'; }) + ' vs ' + esc(B.prevWord(period)) + '</span>' + pendNote + cmpNote : '<span class="delta flat">tanpa pembanding</span>' + pendNote + cmpNote },
      { label: 'Video diunggah', hint: 'posts', value: B.isNum(pT) ? B.int(pT) : '—', delta: delta(pT, ppT) }
    ];
    var kpiStrip = '<div class="kpis kpis-home">' + kpiTiles.map(function (k) {
      return '<div class="kpi"><div class="lbl">' + esc(k.label) + hint(k.hint, k.label) + '</div><span class="val">' + k.value + '</span>' + k.delta + (k.spark || '') + '</div>';
    }).join('') + '</div>';

    var summary = '<section class="card gap-lg"><div class="card-title"><h2>Period Performance</h2>' + hint('periodPerf') + '</div>' + kpiStrip +
      '<div class="stack" style="gap:4px"><div class="card-title"><h3>Peringkat kemajuan platform · ' + esc(B.rangeText(pt.start, pt.end)) + '</h3>' + hint('progress') + '</div><span class="lead">' + (B.isAll(period) ? 'Rentang ini mencakup semua data sejak unggahan pertama, jadi tidak ada periode pembanding. Pilih rentang yang lebih pendek untuk melihat skor kemajuan.' : 'Performa ' + periodName(period) + ' dibandingkan ' + prevName(period) + '.') + '</span></div>' +
      '<div class="chart-row" style="gap:12px"><div class="axis-y"><span>Platform</span></div><div class="chart-body" style="gap:14px">' + progressRows +
      '<div class="hbar"><span></span><div class="ticks top-rule">' + ticks + '</div><span></span></div>' +
      '<div class="axis-x-title">Skor Kemajuan · garis putus-putus = 100 (kondisi biasa)</div></div></div>' +
      B.analysisBox(analysis(rows, ranked, data, period)) + '</section>';

    // ---- Comparison
    var comparison = '<section class="card"><div class="card-head"><div class="card-title"><h2>Platform Comparison</h2>' + hint('comparison') + '</div></div><div id="cmp"></div>' +
      '</section>';

    // ---- Bar charts
    // Followers: newest known count up to the period end (YouTube lags 1-2 days). A missing number that will still arrive gets a yellow chip.
    function lastFollowers(r) { var d = r.d.daily.filter(function (x) { return x.date <= pt.end && B.isNum(x.followers); }); return d.length ? d[d.length - 1].followers : null; }
    function isPend(r) { return B.pendingDays(r.d, pt.start, pt.end).length > 0; }
    function bars(title, key, fmt, xTitle, defKey) {
      return '<div class="card"><div class="card-title"><h2 class="small-h2" style="font-size:16px;font-weight:600">' + esc(title) + '</h2>' + hint(defKey) + '</div>' +
        B.hbarChart({ yTitle: 'Platform', xTitle: xTitle, fmt: fmt, rows: rows.map(function (r) {
          if (!B.provided(r.id, key)) return { name: r.name, color: r.color, value: null, label: '', trackHtml: B.naChip(r.id, 'Tidak disediakan ' + r.name) };
          var v = key === 'followers' ? lastFollowers(r) : r.s[key];
          return { name: r.name, color: r.color, value: v, label: fmt(v), trackHtml: !B.isNum(v) && isPend(r) ? B.pendingChip(r.id, 'Data ' + r.name + ' belum masuk') : '' };
        }) }) + '</div>';
    }
    var charts = '<section class="grid-3">' +
      bars('Total view per platform', 'views', B.compact, 'Total View', 'chartView') +
      bars('Total watch time per platform (menit)', 'wh', B.int, 'Total menit ditonton', 'chartWh') +
      bars('Follower per platform', 'followers', B.compact, 'Total Follower', 'chartFollower') + '</section>';

    // ---- Growth
    // The x axis covers every calendar day of the period, so days without data show as gaps.
    var gp = B.chartPeriod(period);
    var gr = B.periodRange(gp);
    var dates = B.datesBetween(gr.start, gr.end);
    var gw = function (r) { return B.windowOf(r.d, gp).cur; };
    var series = rows.map(function (r) {
      var map = {}, acc = 0;
      gw(r).forEach(function (x) { acc += (x.newFollowers || 0) - (x.lostFollowers || 0); map[x.date] = acc; });
      return { name: r.name, color: r.color, values: dates.map(function (dt) { return B.isNum(map[dt]) ? map[dt] : null; }) };
    });
    var dailyTotals = dates.map(function (dt) {
      var t = 0, any = false;
      rows.forEach(function (r) { gw(r).forEach(function (x) { if (x.date === dt && B.isNum(x.views)) { t += x.views; any = true; } }); });
      return any ? t : null;
    });
    var gNote = B.pendingNote(rows.map(function (r) { return { name: r.name, pid: r.id, days: B.pendingDays(r.d, gr.start, gr.end) }; }));
    var growth = '<section class="card"><div class="card-title"><h2>Growth</h2>' + hint('growthSec') + '</div><div class="grid-2">' +
      '<div class="stack"><div class="card-title"><h3>Pertumbuhan follower per platform</h3>' + hint('followerGrowth') + '</div>' + gNote +
      B.lineChart({ series: series, dates: dates, yTitle: 'Follower baru (kumulatif)', fmt: function (n) { return B.signed(n, B.compact); }, label: 'Grafik garis pertumbuhan follower per platform', legend: true, zeroBase: true }) + '</div>' +
      '<div class="stack"><div class="card-title"><h3>View harian, semua platform</h3>' + hint('dailyViews') + '</div>' + gNote +
      B.dailyBars({ values: dailyTotals, dates: dates, color: '#8FA7C7', yTitle: 'View per hari', fmt: B.compact }) + '</div></div></section>';

    var nVid = data.shown.reduce(function (a, id) { return a + B.stats(data.platforms[id], period).videos.length; }, 0);
    var top = '<section class="card"><div class="card-head"><div class="card-title"><h2>' + (nVid >= 10 ? 'Top 10 Video' : 'Top Video') + B.topNote(nVid) + '</h2>' + hint('top10') + '</div></div><div id="top"></div>' +
      '</section>';

    var head = '<div class="page-head banner"><div class="banner-top"><img class="banner-logo" src="assets/logo.jpg" alt="Logo BaFak"><div class="titles"><span class="kicker">Laporan Monitoring Media Sosial</span><h1>BaFak Monitoring Page</h1></div>' + B.liveChip(data.updated) + '</div>' + B.healthChips(data) +
      
      '<div class="head-row"><div class="head-actions">' + B.periodSelect(period) + window.BAFAK_REPORT.button() + '</div>' + B.socialLinks(data.shown) + '</div></div>';

    var heroList = [];
    data.shown.forEach(function (id) { B.stats(data.platforms[id], period).videos.forEach(function (v) { heroList.push(v); }); });
    return B.header('dashboard', data.shown) + '<main class="wrap">' + head + B.sampleBanner(data) + '<div class="duo duo-top"><section class="card gap-lg" id="today-sum"></section>' + B.heroVideo(heroList, period) + '</div>' + summary + B.aiSection() + comparison + charts + growth + top + '</main>' + B.footer(data);
  }

  /* Short Analysis follows the selected period: each figure is compared with the period just before it
     (today vs yesterday, last 7 days vs the 7 days before, a month vs the previous month, and so on). */
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var periodName = B.periodName, prevName = B.prevName;
  function joinNames(list) {
    var n = list.map(function (r) { return esc(r.name); });
    return n.length <= 1 ? n.join('') : n.length === 2 ? n.join(' dan ') : n.slice(0, -1).join(', ') + ', dan ' + n[n.length - 1];
  }
  function analysis(rows, ranked, data, period) {
    var P = B.PLAT, out = [], isAll = B.isAll(period);
    var pn = periodName(period), cmp = prevName(period);
    var pctTxt = function (n) { return B.dec(Math.abs(n), 1) + '%'; };
    var withViews = rows.filter(function (r) { return B.isNum(r.s.views); });

    // 1. Total view across platforms
    if (withViews.length) {
      var tot = withViews.reduce(function (a, r) { return a + r.s.views; }, 0);
      var comparable = withViews.filter(function (r) { return B.isNum(r.s.viewsPrev) && B.isNum(r.s.viewsCmp); });
      var line = '<strong>Total view ' + pn + ': ' + B.compact(tot) + '</strong> dari ' + joinNames(withViews) + '.';
      if (!isAll && comparable.length) {
        var c = comparable.reduce(function (a, r) { return a + r.s.viewsCmp; }, 0), cp = comparable.reduce(function (a, r) { return a + r.s.viewsPrev; }, 0);
        var ch = B.change(c, cp);
        if (B.isNum(ch)) line += ' Dibanding ' + cmp + ', view ' + (comparable.length < withViews.length ? joinNames(comparable) + ' ' : '') + (Math.abs(ch) < 0.05 ? 'tetap' : (ch > 0 ? 'naik ' : 'turun ') + pctTxt(ch)) + ' (' + B.compact(cp) + ' → ' + B.compact(c) + ').';
      }
      if (!isAll) line += ' ' + esc(B.cmpNoteText(withViews.map(function (r) { return { d: r.d, m: r.s.m }; }), !comparable.length));
      out.push(line);
    }
    // Only mention platforms whose view data will still arrive (YouTube delay; TikTok/Facebook today). Periods before recording started are left out silently.
    var noData = rows.filter(function (r) { return !B.isNum(r.s.views) && (r.id === 'youtube' || B.isToday(period)); });
    if (noData.length) {
      out.push('<strong>' + joinNames(noData) + ' belum punya data view ' + pn + '.</strong> ' +
        (B.isToday(period) && noData.some(function (r) { return r.id === 'youtube'; }) ? 'Kebijakan YouTube: data analytics hanya bisa diambil 1–2 hari setelah diunggah. ' : '') +
        (noData.some(function (r) { return r.id !== 'youtube'; }) ? 'Untuk TikTok dan Facebook, view harian dihitung dari selisih total antar hari, sehingga baru muncul sehari setelah pencatatan dimulai.' : ''));
    }

    // 2. Biggest riser and biggest drop in views vs the previous period
    if (!isAll) {
      var moves = rows.map(function (r) { return { r: r, ch: B.change(r.s.viewsCmp, r.s.viewsPrev) }; }).filter(function (m) { return B.isNum(m.ch); }).sort(function (a, b) { return b.ch - a.ch; });
      var up = moves[0];
      // With a single comparable platform the total line already says this.
      if (up && up.ch > 0 && moves.length > 1) out.push('<strong>' + esc(up.r.name) + ' tumbuh paling cepat:</strong> view naik ' + pctTxt(up.ch) + ' dibanding ' + cmp + ' (' + B.compact(up.r.s.viewsPrev) + ' → ' + B.compact(up.r.s.viewsCmp) + ').');
      var down = moves.filter(function (m) { return m.ch <= -10; }).pop();
      if (down) {
        var why = down.r.s.posts === 0 ? ' Tidak ada unggahan baru ' + pn + ', jadi rekomendasinya menjaga ritme minimal satu unggahan setiap dua hari.' : ' Perlu dipantau apakah penurunan ini berlanjut.';
        out.push('<strong>Perlu perhatian: view ' + esc(down.r.name) + ' turun ' + pctTxt(down.ch) + ' dibanding ' + cmp + '</strong> (' + B.compact(down.r.s.viewsPrev) + ' → ' + B.compact(down.r.s.viewsCmp) + ').' + why);
      } else if (moves.length) {
        out.push('<strong>Tidak ada platform yang view-nya turun tajam dibanding ' + cmp + '.</strong> Pertahankan ritme unggahan saat ini.');
      }
    }

    // 3. Follower growth
    var byNet = rows.filter(function (r) { return B.isNum(r.s.net); }).sort(function (a, b) { return b.s.net - a.s.net; });
    if (byNet.length && byNet[0].s.net <= 0) {
      out.push('<strong>Belum ada pertambahan follower bersih ' + pn + '.</strong>');
    } else if (byNet.length) {
      var g = byNet[0], fw = P[g.id].followerWord.toLowerCase();
      var gl = '<strong>' + esc(g.name) + ' mencatat pertambahan ' + fw + ' terbanyak ' + pn + '</strong>: ' + B.signed(g.s.net, B.int) + ' bersih' + (B.isNum(g.s.growth) ? ' (' + B.signed(g.s.growth, function (n) { return B.dec(n, 1) + '%'; }) + ')' : '');
      if (!isAll && B.isNum(g.s.netPrev)) gl += ', dibanding ' + B.signed(g.s.netPrev, B.int) + ' pada ' + cmp + (g.s.cmpTrimmed && g.s.netCmp !== g.s.net ? ' (pada hari yang sama-sama ada datanya, periode ini ' + B.signed(g.s.netCmp, B.int) + ')' : '');
      out.push(gl + '.');
    }

    // 4. Best video uploaded in the period
    var all = [];
    rows.forEach(function (r) { r.s.videos.forEach(function (v) { if (B.isNum(v.views)) all.push({ v: v, name: r.name }); }); });
    all.sort(function (a, b) { return b.v.views - a.v.views; });
    if (all.length) out.push('<strong>Video terbaik yang diunggah ' + pn + ':</strong> "' + esc(all[0].v.title) + '" di ' + esc(all[0].name) + ' dengan ' + B.compact(all[0].v.views) + ' view sejak diunggah.');
    else out.push('<strong>Belum ada video baru yang diunggah ' + pn + '.</strong>');
    return out;
  }

  function tables(data, period) {
    var P = B.PLAT;
    var rows = data.shown.map(function (id) {
      var s = B.stats(data.platforms[id], period), d = data.platforms[id], pr = B.periodRange(period);
      var fl = d.daily.filter(function (x) { return x.date <= pr.end && B.isNum(x.followers); });
      return { id: id, pend: B.pendingDays(d, pr.start, pr.end).length > 0, name: P[id].name, color: P[id].color, views: s.views, wh: s.wh, followers: fl.length ? fl[fl.length - 1].followers : s.followers, growth: s.growth, er: s.er, median: s.median, posts: s.posts };
    });
    B.table(document.getElementById('cmp'), {
      rows: rows, sortKey: 'views', minWidth: 900,
      cols: [
        { key: 'name', label: 'Platform', hint: 'platform', cls: 'strong', render: function (r) { return '<span class="cell-name"><span class="dot lg" style="background:' + r.color + '"></span>' + esc(r.name) + '</span>'; }, filter: { type: 'select', options: rows.map(function (r) { return [r.name, r.name]; }) } },
        { key: 'views', label: 'View', hint: 'view', num: true, render: function (r) { return B.isNum(r.views) || !r.pend ? B.compact(r.views) : B.pendingChip(r.id); } },
        { key: 'wh', label: 'Watch time (menit)', hint: 'wh', num: true, render: function (r) { return !B.provided(r.id || r.pid, 'wh') ? B.naChip(r.id || r.pid) : B.isNum(r.wh) || !r.pend ? B.int(r.wh) : B.pendingChip(r.id); } },
        { key: 'followers', label: 'Follower', hint: 'follower', num: true, render: function (r) { return B.compact(r.followers); } },
        { key: 'growth', label: 'Pertumbuhan', hint: 'growth', num: true, render: function (r) { return '<span class="' + B.deltaClass(r.growth) + '">' + B.signed(r.growth, function (n) { return B.dec(n, 1) + '%'; }) + '</span>'; } },
        { key: 'er', label: 'Engagement rate', hint: 'er', num: true, render: function (r) { return B.isNum(r.er) || !r.pend ? B.pct(r.er) : B.pendingChip(r.id); } },
        { key: 'median', label: 'Median view/video', hint: 'median', num: true, render: function (r) { return B.isNum(r.median) || !r.pend ? B.compact(r.median) : B.pendingChip(r.id); } },
        { key: 'posts', label: 'Posting', hint: 'posts', num: true, render: function (r) { return B.int(r.posts); } }
      ]
    });

    var vids = [], today = '';
    data.shown.forEach(function (id) {
      var d = data.platforms[id], s = B.stats(d, period);
      if (s.w.end > today) today = s.w.end;
      s.videos.forEach(function (v) {
        vids.push({ title: v.title, url: v.url, thumb: v.thumb, pid: id, likes: v.likes, comments: v.comments, platform: P[id].name, color: P[id].color, published: v.published, views: v.views, wh: v.watchMin, whPend: B.videoPending(id, v, 'watchMin'), er: v.er });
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
        { key: 'wh', label: 'Watch time (menit)', hint: 'wh', num: true, render: function (r) { return !B.provided(r.pid, 'wh') ? B.naChip(r.pid) : r.whPend ? B.pendingChip(r.pid) : B.int(r.wh); } },
        { key: 'er', label: 'Engagement rate', hint: 'er', num: true, render: function (r) { return B.pct(r.er); } }
      ]
    });
  }
})();
