/* Summary: what happened on the day(s) chosen in the period filter at the top of the page (default: today).
   Per-video numbers come from the intraday snapshots in data/snap/YYYY-MM-DD.json (written every 30 minutes by
   scripts/lib/snap.mjs, from 9 Dec 2026). Days without snapshots fall back to the platform's daily totals.
   For a single day, a date can be picked and "Compare" pressed: today is compared up to the same time of day,
   a past day is compared day against day.
   window.BAFAK_TODAY.render(el, data, pids, period) fills the Summary card. */
(function () {
  'use strict';
  var B = window.BAFAK;
  var esc = B.esc, hint = B.hint;
  var cache = {};
  var cmpDate = ''; // chosen comparison date, kept while the page re-renders

  function getDay(date) {
    if (!cache[date]) cache[date] = fetch('data/snap/' + date + '.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return cache[date];
  }
  function getIndex() {
    if (!cache.index) cache.index = fetch('data/snap/index.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { days: [] }; }).catch(function () { return { days: [] }; });
    return cache.index;
  }
  function dot(t) { return t.replace(':', '.'); }
  function dayName(date) { return B.fmtDay(date).replace(/ \d{4}$/, ''); }
  function names(pids) {
    var n = pids.map(function (id) { return B.PLAT[id].name; });
    return n.length <= 2 ? n.join(' dan ') : n.slice(0, -1).join(', ') + ', dan ' + n[n.length - 1];
  }

  /* Index of the last snapshot taken at or before time hh:mm (null = the last one of the day). */
  function cutIndex(day, upto) {
    if (!upto) return day.t.length - 1;
    var k = -1;
    day.t.forEach(function (t, i) { if (t <= upto) k = i; });
    return k;
  }
  /* Value of a change-only series at snapshot index k. */
  function at(series, k) {
    var v = null;
    (series || []).forEach(function (r) { if (r[0] <= k) v = r; });
    return v;
  }

  function empty() { return { inc: {}, views: 0, eng: 0, followers: null, videos: {}, perVideo: false, since: null, upto: null, pend: {}, before: {} }; }
  function addFollowers(o, n) { if (B.isNum(n)) o.followers = (o.followers || 0) + n; }

  /* One day: per-video gains from the snapshot file when there is one, otherwise the platform's daily totals. */
  function dayNumbers(data, pids, date, day, upto) {
    var o = empty();
    var k = day && day.t.length ? cutIndex(day, upto) : -1;
    if (day && k >= 0) {
      o.perVideo = true;
      o.upto = day.t[k];
      if (day.t[0] !== '00:00') o.since = day.t[0];
      pids.forEach(function (pid) {
        var vs = (day.v || {})[pid] || {}, pub = (day.pub || {})[pid] || {};
        if (Object.keys(vs).length) o.inc[pid] = true;
        Object.keys(vs).forEach(function (id) {
          var end = at(vs[id], k);
          if (!end) return;
          var base = at(vs[id], 0);
          // A video first seen during the day: uploaded that day (starts from 0) or tracking started then.
          if (!base) base = pub[id] === day.date ? [0, 0, 0, 0, 0] : vs[id][0];
          var g = [1, 2, 3, 4].map(function (i) { return B.isNum(end[i]) && B.isNum(base[i]) ? Math.max(0, end[i] - base[i]) : null; });
          o.videos[pid + ':' + id] = { pid: pid, id: id, views: g[0], likes: g[1], comments: g[2], shares: g[3] };
          if (B.isNum(g[0])) o.views += g[0];
          o.eng += (g[1] || 0) + (g[2] || 0) + (g[3] || 0);
        });
        var fs = (day.f || {})[pid], f0 = at(fs, 0), f1 = at(fs, k);
        if (f0 && f1) addFollowers(o, f1[1] - f0[1]);
      });
      return o;
    }
    pids.forEach(function (pid) {
      var d = data.platforms[pid], row = (d.daily || []).filter(function (x) { return x.date === date; })[0];
      if (row && B.isNum(row.views)) {
        o.inc[pid] = true;
        o.views += row.views;
        o.eng += (row.likes || 0) + (row.comments || 0) + (row.shares || 0) + (row.saves || 0);
        if (B.isNum(row.newFollowers)) addFollowers(o, (row.newFollowers || 0) - (row.lostFollowers || 0));
        return;
      }
      var first = ((d.daily || []).filter(function (x) { return B.isNum(x.views); })[0] || {}).date;
      if (pid === 'youtube' || date === B.CAL.today) o.pend[pid] = (o.pend[pid] || []).concat(date);
      else if (first && date < first) o.before[pid] = first;
    });
    return o;
  }
  function merge(list) {
    var o = empty();
    list.forEach(function (x) {
      o.views += x.views; o.eng += x.eng; addFollowers(o, x.followers);
      Object.keys(x.inc).forEach(function (p) { o.inc[p] = true; });
      if (x.perVideo) {
        o.perVideo = true;
        Object.keys(x.videos).forEach(function (key) {
          var a = o.videos[key], b = x.videos[key];
          if (!a) { o.videos[key] = Object.assign({}, b); return; }
          ['views', 'likes', 'comments', 'shares'].forEach(function (f) { if (B.isNum(b[f])) a[f] = (a[f] || 0) + b[f]; });
        });
      }
      if (x.since && !o.since) o.since = x.since;
      if (x.upto) o.upto = x.upto;
      Object.keys(x.pend).forEach(function (p) { o.pend[p] = (o.pend[p] || []).concat(x.pend[p]); });
      Object.keys(x.before).forEach(function (p) { o.before[p] = x.before[p]; });
    });
    o.er = o.views ? o.eng / o.views * 100 : null;
    return o;
  }
  /* Numbers for a list of dates. upto: cut today at this time (compare "up to the same time"). */
  function numbersFor(data, pids, dates, upto) {
    return Promise.all(dates.map(getDay)).then(function (days) {
      var list = days.map(function (day, i) { return dayNumbers(data, pids, dates[i], day, upto); });
      var m = merge(list);
      m.multi = dates.length > 1;
      m.noVideoDays = dates.filter(function (dt, i) { return !list[i].perVideo; });
      return m;
    });
  }

  function uploads(data, pids, a, b) {
    var n = 0;
    pids.forEach(function (pid) { (data.platforms[pid].videos || []).forEach(function (v) { if (v.published >= a && v.published <= b) n++; }); });
    return n;
  }
  function pctChange(c, p) { return B.isNum(c) && B.isNum(p) && p > 0 ? (c - p) / p * 100 : null; }
  function deltaPct(c, p, word) {
    var ch = pctChange(c, p);
    if (!B.isNum(ch)) return B.isNum(p) && p === 0 && c > 0 ? '<span class="delta up">naik dari 0 ' + esc(word) + '</span>' : '<span class="delta flat">sama ' + esc(word) + '</span>';
    return '<span class="delta ' + B.deltaClass(ch) + '">' + B.signed(ch, function (n) { return B.dec(n, 1) + '%'; }) + ' ' + esc(word) + '</span>';
  }
  function shortRange(dates) { var a = dates[0], b = dates[dates.length - 1]; return a === b ? B.fmtDate(a) : B.rangeText(a, b); }
  /* Yellow notes for platforms missing from the totals, with the source's reason (project rule). */
  function missingNotes(n) {
    var out = [];
    Object.keys(n.pend).forEach(function (p) {
      out.push(B.pendingChip(p, 'Belum termasuk ' + B.PLAT[p].name + ' (' + shortRange(n.pend[p]) + ')'));
    });
    Object.keys(n.before).forEach(function (p) {
      out.push('<span class="kpi-pending na">Belum termasuk ' + esc(B.PLAT[p].name) + ': ' + (p === 'tiktok' ? 'TikTok tidak menyediakan riwayat harian' : p === 'facebook' ? 'aturan Facebook, tidak ada riwayat harian' : 'tidak ada riwayat harian') + ', data baru tercatat sejak ' + esc(B.fmtDate(n.before[p])) + '</span>');
    });
    return out.join('');
  }

  function render(el, data, pids, period) {
    if (!el) return;
    var today = B.CAL.today, r = B.periodRange(period);
    var end = r.end > today ? today : r.end;
    var dates = B.datesBetween(r.start, end).slice(-62);
    var single = dates.length === 1, isToday = single && dates[0] === today;
    if (!single) cmpDate = '';
    if (data.sample) { el.innerHTML = head(dates, isToday, null, single) + '<p class="empty">Summary muncul setelah akun platform terhubung.</p>'; return; }
    getIndex().then(function (idx) {
      var have = {};
      (idx.days || []).forEach(function (d) { have[d] = true; });
      // Only ask for snapshot files that exist (avoids a request per day for long ranges).
      dates.forEach(function (d) { if (!have[d]) cache[d] = Promise.resolve(null); });
      return numbersFor(data, pids, dates, null).then(function (n) {
        var upto = isToday && n.upto ? n.upto : null;
        if (!cmpDate) return [n, null, upto];
        if (!have[cmpDate]) cache[cmpDate] = Promise.resolve(null);
        return numbersFor(data, pids, [cmpDate], upto).then(function (c) { return [n, c, upto]; });
      }).then(function (res) {
        var n = res[0], c = res[1], upto = res[2];
        // Today (still running) against a day without 30-minute data would compare part of a day with a full day.
        if (c && upto && !c.perVideo) { c = null; n.cmpBlocked = true; }
        el.innerHTML = head(dates, isToday, n, single) + body(data, pids, dates, isToday, n, c, upto, (idx.days || [])[0]);
        table(el.querySelector('#today-videos'), data, pids, n, c, isToday, (idx.days || [])[0]);
        bind(el, data, pids, period);
        B.countUp(el);
      });
    });
  }

  function head(dates, isToday, n, single) {
    var a = dates[0], b = dates[dates.length - 1];
    var when = isToday ? 'Hari ini, ' + B.fmtDay(a) : single ? B.fmtDay(a) : B.rangeText(a, b);
    var extra = isToday && n && n.upto ? ' · data s.d. ' + dot(n.upto) + ' WIB' + (n.since ? ' · dicatat sejak ' + dot(n.since) + ' WIB' : '') : '';
    var form = single ? '<form class="today-cmp" id="today-cmp"><label for="today-date">Bandingkan dengan</label><input type="date" id="today-date" max="' + B.addDays(B.CAL.today, -1) + '" value="' + esc(cmpDate) + '">' +
      '<button type="submit" class="btn-cmp">Compare</button>' + (cmpDate ? '<button type="button" class="btn-reset" id="today-reset">Reset</button>' : '') + hint('todayCompare') + '</form>' : '';
    return '<div class="card-title"><h2>Summary</h2>' + hint('today') + '</div>' +
      '<div class="today-bar"><span class="today-when"><strong>' + esc(when) + '</strong>' + extra + '</span>' + form + '</div>';
  }

  function body(data, pids, dates, isToday, n, c, upto, firstSnap) {
    var a = dates[0], b = dates[dates.length - 1];
    var word = c ? 'vs ' + dayName(cmpDate) + (upto ? ' s.d. ' + dot(upto) : '') : '';
    var note = '';
    if (n.cmpBlocked) {
      note = '<div class="pending-note"><span class="kpi-pending">Belum bisa dibandingkan dengan ' + esc(B.fmtDate(cmpDate)) + ' sampai jam yang sama: data per 30 menit baru dicatat sejak ' + esc(B.fmtDate(firstSnap || B.CAL.today)) + '. Hari ini masih berjalan, jadi tidak adil dibanding sehari penuh.</span></div>';
    } else if (c && c.since) {
      note = '<div class="pending-note"><span class="kpi-pending">' + esc(B.fmtDate(cmpDate)) + ' dihitung sejak ' + dot(c.since) + ' WIB, karena pencatatan per 30 menit baru dimulai pada jam itu.</span></div>';
    }
    var upT = uploads(data, pids, a, b), upC = c ? uploads(data, pids, cmpDate, cmpDate) : null;
    var lbl = isToday ? ' hari ini' : '';
    var miss = missingNotes(n);
    var tiles = [
      { label: 'View' + lbl, hint: 'todayView', value: Object.keys(n.inc).length ? B.compact(n.views) : '—', delta: (c ? deltaPct(n.views, c.views, word) : '') + miss },
      { label: 'Follower baru', hint: 'todayFollower', value: B.isNum(n.followers) ? B.signed(n.followers, B.int) : '—', delta: c && B.isNum(c.followers) && B.isNum(n.followers) ? '<span class="delta ' + B.deltaClass(n.followers - c.followers) + '">' + (n.followers === c.followers ? 'sama dengan ' : B.signed(c.followers, B.int) + ' pada ') + esc(word.replace(/^vs /, '')) + '</span>' : '' },
      { label: 'Engagement rate', hint: 'todayEr', value: B.pct(n.er), delta: (c && B.isNum(n.er) && B.isNum(c.er) ? '<span class="delta ' + B.deltaClass(n.er - c.er) + '">' + B.signed(n.er - c.er, function (x) { return B.dec(x, 1) + ' poin'; }) + ' ' + esc(word) + '</span>' : '') + miss },
      { label: 'Video diunggah' + lbl, hint: 'todayPosts', value: B.int(upT), delta: c ? '<span class="delta flat">' + esc(dayName(cmpDate)) + ': ' + B.int(upC) + ' video</span>' : '' }
    ];
    var kpis = '<div class="kpis kpis-home">' + tiles.map(function (t) {
      return '<div class="kpi"><div class="lbl">' + esc(t.label) + hint(t.hint, t.label) + '</div><span class="val">' + t.value + '</span>' + t.delta + '</div>';
    }).join('') + '</div>';
    var when = isToday ? 'sejak 00.00 WIB' : 'pada ' + (a === b ? B.fmtDate(a) : B.rangeText(a, b));
    var lead = 'Tambahan view, like, dan komentar tiap video ' + when + (c ? ', dibanding tambahan pada ' + dayName(cmpDate) + (upto && c.perVideo ? ' sampai jam yang sama' : '') : '') + '.';
    if (n.perVideo && n.noVideoDays.length) lead += ' Angka per video untuk ' + shortRange(n.noVideoDays) + ' tidak ada karena pencatatan per video baru dimulai ' + B.fmtDate(firstSnap || B.CAL.today) + '.';
    var list = '<div class="stack" style="gap:8px"><div class="card-title"><h3>Update video' + (isToday ? ' hari ini' : '') + '</h3>' + hint('todayVideos') + '</div>' +
      (n.perVideo ? '<span class="lead">' + esc(lead) + '</span>' : '') + '<div id="today-videos"></div></div>';
    return note + kpis + list + B.analysisBox(analysis(data, pids, dates, isToday, n, c, upT, upto, word));
  }

  function rowsOf(data, pids, n, c) {
    var out = [];
    Object.keys(n.videos).forEach(function (key) {
      var x = n.videos[key], d = data.platforms[x.pid];
      var v = (d.videos || []).filter(function (y) { return String(y.id) === String(x.id); })[0];
      if (!v || !x.views) return; // only videos that moved
      var p = c && c.perVideo ? c.videos[key] : null;
      out.push({ pid: x.pid, id: x.id, title: v.title, url: v.url, thumb: v.thumb, published: v.published, platform: B.PLAT[x.pid].name, color: B.PLAT[x.pid].color,
        dv: x.views, dl: x.likes, dc: x.comments, total: v.views, vs: p ? pctChange(x.views, p.views) : null, vsNew: c && c.perVideo && !p, vsZero: p && p.views === 0 });
    });
    return out;
  }
  function plus(x) { return B.isNum(x) ? '+' + B.int(x) : ''; }

  function table(el, data, pids, n, c, isToday, firstSnap) {
    if (!el) return;
    if (!n.perVideo) { el.innerHTML = '<p class="empty">Angka per video untuk ' + (isToday || !n.multi ? 'tanggal' : 'periode') + ' ini tidak ada: pencatatan per video baru dimulai ' + esc(B.fmtDate(firstSnap || B.CAL.today)) + '. Angka di atas memakai total harian tiap platform.</p>'; return; }
    var rows = rowsOf(data, pids, n, c);
    if (!rows.length) { el.innerHTML = '<p class="empty">Belum ada video yang bertambah view-nya' + (isToday ? ' hari ini' : ' pada periode ini') + '.</p>'; return; }
    var cmpCol = c && c.perVideo;
    var cols = [
      { key: 'title', label: 'Video', hint: 'video', render: function (r) { return B.videoLink(r) + '<div class="sub-date">Diunggah ' + esc(B.fmtDate(r.published)) + '</div>'; }, filter: { type: 'search' } }
    ];
    if (pids.length > 1) cols.push({ key: 'platform', label: 'Platform', hint: 'platform', render: function (r) { return '<span class="cell-name"><span class="dot" style="background:' + r.color + '"></span>' + esc(r.platform) + '</span>'; }, filter: { type: 'select', options: pids.map(function (id) { return [B.PLAT[id].name, B.PLAT[id].name]; }) } });
    cols.push({ key: 'published', label: 'Upload date', hint: 'upload', cls: 'hide-m', render: function (r) { return esc(B.fmtDate(r.published)); }, filter: { type: 'date' } });
    cols.push({ key: 'dv', label: isToday ? '+View hari ini' : '+View', hint: 'todayVideoView', num: true, cls: 'big', ml: 'view', render: function (r) { return plus(r.dv); } });
    cols.push({ key: 'dl', label: '+Like', hint: 'todayVideoLike', num: true, ml: 'like', render: function (r) { return plus(r.dl); } });
    cols.push({ key: 'dc', label: '+Komentar', hint: 'todayVideoComment', num: true, ml: 'komentar', render: function (r) { return plus(r.dc); } });
    if (cmpCol) cols.push({ key: 'vs', label: 'vs ' + B.fmtDate(cmpDate, false), hint: 'todayVideoVs', num: true, ml: 'vs ' + B.fmtDate(cmpDate, false), render: function (r) {
      if (r.vsNew) return '<span class="mute">video baru</span>';
      if (r.vsZero) return '<span class="up">naik dari 0</span>';
      return B.isNum(r.vs) ? '<span class="' + B.deltaClass(r.vs) + '">' + B.signed(r.vs, function (x) { return B.dec(x, 0) + '%'; }) + '</span>' : '';
    } });
    cols.push({ key: 'total', label: 'Total view', hint: 'todayVideoTotal', num: true, cls: 'num mute', ml: 'total view', render: function (r) { return B.compact(r.total); } });
    // Top 10 first; the button below shows every video that moved.
    var holder = document.createElement('div'), more = document.createElement('div');
    el.innerHTML = '';
    el.appendChild(holder); el.appendChild(more);
    function draw(all) {
      var fresh = document.createElement('div'); // new element each time: the table binds its own listeners
      el.replaceChild(fresh, holder); holder = fresh;
      B.table(holder, { rows: rows, sortKey: 'dv', minWidth: 860, today: B.CAL.today, cols: cols, limit: all ? 0 : 10 });
      more.innerHTML = rows.length > 10 ? '<button type="button" class="btn-reset" style="margin-top:8px">' + (all ? 'Tampilkan 10 teratas saja' : 'Tampilkan semua (' + B.int(rows.length) + ' video)') + '</button>' : '';
      var btn = more.querySelector('button');
      if (btn) btn.addEventListener('click', function () { draw(!all); });
    }
    draw(false);
  }

  function analysis(data, pids, dates, isToday, n, c, upT, upto, word) {
    var out = [], a = dates[0], b = dates[dates.length - 1];
    var pn = isToday ? 'hari ini' : a === b ? 'pada ' + B.fmtDate(a) : 'pada ' + B.rangeText(a, b);
    var inc = pids.filter(function (p) { return n.inc[p]; });
    if (!inc.length) { out.push('<strong>View ' + pn + ' belum masuk.</strong>' + (n.pend.youtube ? ' Kebijakan YouTube: data analytics hanya bisa diambil 1–2 hari setelahnya.' : '')); }
    var line = '<strong>View ' + pn + ' ' + B.compact(n.views) + '</strong> dari ' + esc(names(inc)) + (upto ? ' (s.d. ' + dot(upto) + ' WIB)' : '');
    if (c) {
      var ch = pctChange(n.views, c.views);
      if (B.isNum(ch)) line += ', ' + (Math.abs(ch) < 0.05 ? 'sama dengan' : (ch > 0 ? 'naik ' : 'turun ') + B.dec(Math.abs(ch), 1) + '% dibanding') + ' ' + esc(word.replace(/^vs /, '')) + ' (' + B.compact(c.views) + ')';
    }
    if (inc.length) out.push(line + '.');
    var rows = rowsOf(data, pids, n, c).sort(function (x, y) { return y.dv - x.dv; });
    if (rows[0]) out.push('<strong>"' + esc(B.shortTitle(rows[0].title, 60)) + '" paling banyak naik</strong>: +' + B.int(rows[0].dv) + ' view di ' + esc(rows[0].platform) + ' ' + (isToday ? 'sejak 00.00 WIB' : pn) + '.');
    if (B.isNum(n.followers)) out.push(n.followers > 0 ? '<strong>' + B.signed(n.followers, B.int) + ' follower bersih ' + pn + '.</strong>' : '<strong>Belum ada tambahan follower bersih ' + pn + '.</strong>');
    out.push(upT ? '<strong>' + B.int(upT) + ' video baru diunggah ' + pn + '.</strong>' : '<strong>Tidak ada video baru ' + pn + '.</strong>');
    return out;
  }

  function bind(el, data, pids, period) {
    var f = el.querySelector('#today-cmp');
    if (f) f.addEventListener('submit', function (e) {
      e.preventDefault();
      cmpDate = el.querySelector('#today-date').value || '';
      render(el, data, pids, period);
    });
    var r = el.querySelector('#today-reset');
    if (r) r.addEventListener('click', function () { cmpDate = ''; render(el, data, pids, period); });
  }

  window.BAFAK_TODAY = { render: render };
})();
