/* Summary "hari ini": what happened today, from the intraday snapshots in data/snap/YYYY-MM-DD.json
   (written every 30 minutes by scripts/lib/snap.mjs). By default it shows today only. With a date picked and
   "Compare" pressed, every number is compared with that date up to the same time of day.
   window.BAFAK_TODAY.render(el, data, pids) fills the Summary card. */
(function () {
  'use strict';
  var B = window.BAFAK;
  var esc = B.esc, hint = B.hint;
  var cache = {};
  var cmpDate = ''; // chosen comparison date, kept while the page re-renders for another period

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

  /* Index of the last snapshot taken at or before time hh:mm (null = the last one of the day). */
  function cutIndex(day, upto) {
    if (!upto) return day.t.length - 1;
    var k = -1;
    day.t.forEach(function (t, i) { if (t <= upto) k = i; });
    return k;
  }
  /* Value of a change-only series at snapshot index k: [views, likes, comments, shares] or followers. */
  function at(series, k) {
    var v = null;
    (series || []).forEach(function (r) { if (r[0] <= k) v = r; });
    return v;
  }
  /* Gains from 00.00 (first snapshot of the day) up to snapshot k, per video and per platform. */
  function gains(day, pids, k) {
    var out = { videos: {}, views: 0, likes: 0, eng: 0, followers: null, any: false };
    if (!day || k < 0) return out;
    pids.forEach(function (pid) {
      var vs = (day.v || {})[pid] || {}, pub = (day.pub || {})[pid] || {};
      Object.keys(vs).forEach(function (id) {
        var end = at(vs[id], k);
        if (!end) return;
        var base = at(vs[id], 0);
        // A video first seen during the day: it was uploaded that day (starts from 0) or tracking started then.
        if (!base) base = pub[id] === day.date ? [0, 0, 0, 0, 0] : vs[id][0];
        var g = [1, 2, 3, 4].map(function (i) { return B.isNum(end[i]) && B.isNum(base[i]) ? Math.max(0, end[i] - base[i]) : null; });
        out.videos[pid + ':' + id] = { pid: pid, id: id, views: g[0], likes: g[1], comments: g[2], shares: g[3] };
        if (B.isNum(g[0])) { out.views += g[0]; out.any = true; }
        out.eng += (g[1] || 0) + (g[2] || 0) + (g[3] || 0);
      });
      var fs = (day.f || {})[pid];
      var f0 = at(fs, 0), f1 = at(fs, k);
      if (f0 && f1) out.followers = (out.followers || 0) + f1[1] - f0[1];
    });
    out.er = out.views ? out.eng / out.views * 100 : null;
    return out;
  }
  function uploads(data, pids, date) {
    var n = 0;
    pids.forEach(function (pid) { (data.platforms[pid].videos || []).forEach(function (v) { if (v.published === date) n++; }); });
    return n;
  }
  function pctChange(c, p) { return B.isNum(c) && B.isNum(p) && p > 0 ? (c - p) / p * 100 : null; }
  function deltaPct(c, p, word) {
    var ch = pctChange(c, p);
    if (!B.isNum(ch)) return B.isNum(p) && p === 0 && c > 0 ? '<span class="delta up">naik dari 0 ' + esc(word) + '</span>' : '<span class="delta flat">sama ' + esc(word) + '</span>';
    return '<span class="delta ' + B.deltaClass(ch) + '">' + B.signed(ch, function (n) { return B.dec(n, 1) + '%'; }) + ' ' + esc(word) + '</span>';
  }

  function render(el, data, pids) {
    if (!el) return;
    var today = B.CAL.today;
    if (data.sample) { el.innerHTML = head(today, null) + '<p class="empty">Summary hari ini muncul setelah akun platform terhubung.</p>'; return; }
    Promise.all([getIndex(), getDay(today), cmpDate ? getDay(cmpDate) : Promise.resolve(null)]).then(function (res) {
      var idx = res[0], day = res[1], other = res[2];
      if (!day || !day.t.length) {
        el.innerHTML = head(today, null, idx) + '<p class="empty">Angka hari ini belum tercatat. Data per video dicatat setiap 30 menit, jadi angka pertama muncul setelah pembaruan berikutnya.</p>';
        bind(el, data, pids);
        return;
      }
      var k = day.t.length - 1, upto = day.t[k];
      var g = gains(day, pids, k);
      var c = null, ck = -1;
      if (cmpDate && other) { ck = cutIndex(other, upto); c = gains(other, pids, ck); }
      el.innerHTML = head(today, day, idx) + body(data, pids, day, g, other, c, ck, upto, (idx.days || [])[0]);
      table(el.querySelector('#today-videos'), data, pids, g, c, other);
      bind(el, data, pids);
      B.countUp(el);
    });
  }

  function head(today, day, idx) {
    var max = B.addDays(today, -1);
    var since = day && day.t.length ? (day.t[0] === '00:00' ? '' : ' · dicatat sejak ' + dot(day.t[0]) + ' WIB') : '';
    return '<div class="card-title"><h2>Summary</h2>' + hint('today') + '</div>' +
      '<div class="today-bar"><span class="today-when"><strong>Hari ini, ' + esc(B.fmtDay(today)) + '</strong>' + (day && day.t.length ? ' · data s.d. ' + dot(day.t[day.t.length - 1]) + ' WIB' + since : '') + '</span>' +
      '<form class="today-cmp" id="today-cmp"><label for="today-date">Bandingkan dengan</label><input type="date" id="today-date" max="' + max + '" value="' + esc(cmpDate) + '">' +
      '<button type="submit" class="btn-cmp">Compare</button>' + (cmpDate ? '<button type="button" class="btn-reset" id="today-reset">Reset</button>' : '') + hint('todayCompare') + '</form></div>';
  }

  function body(data, pids, day, g, other, c, ck, upto, firstDay) {
    var cmp = !!cmpDate, word = cmp ? 'vs ' + dayName(cmpDate) + ' s.d. ' + dot(upto) : '';
    var note = '';
    if (cmp && (!other || ck < 0)) {
      note = '<div class="pending-note"><span class="kpi-pending">Belum bisa dibandingkan: data per 30 menit untuk ' + esc(B.fmtDate(cmpDate)) + (other ? ' belum ada sampai pukul ' + dot(upto) : ' tidak tersimpan (pencatatan per 30 menit dimulai ' + esc(B.fmtDate(firstDay || B.CAL.today)) + ')') + '.</span></div>';
      c = null;
    } else if (cmp && other.t[0] !== '00:00') {
      note = '<div class="pending-note"><span class="kpi-pending">' + esc(B.fmtDate(cmpDate)) + ' dihitung sejak ' + dot(other.t[0]) + ' WIB, karena pencatatan per 30 menit baru dimulai pada jam itu.</span></div>';
    }
    var upT = uploads(data, pids, day.date), upC = cmp ? uploads(data, pids, cmpDate) : null;
    var fT = g.followers;
    var tiles = [
      { label: 'View hari ini', hint: 'todayView', value: B.compact(g.views), delta: c ? deltaPct(g.views, c.views, word) : '' },
      { label: 'Follower baru', hint: 'todayFollower', value: B.isNum(fT) ? B.signed(fT, B.int) : '—', delta: c && B.isNum(c.followers) && B.isNum(fT) ? '<span class="delta ' + B.deltaClass(fT - c.followers) + '">' + (fT === c.followers ? 'sama dengan ' : B.signed(c.followers, B.int) + ' pada ') + esc(dayName(cmpDate) + ' s.d. ' + dot(upto)) + '</span>' : '' },
      { label: 'Engagement rate', hint: 'todayEr', value: B.pct(g.er), delta: c && B.isNum(g.er) && B.isNum(c.er) ? '<span class="delta ' + B.deltaClass(g.er - c.er) + '">' + B.signed(g.er - c.er, function (n) { return B.dec(n, 1) + ' poin'; }) + ' ' + esc(word) + '</span>' : '' },
      { label: 'Video diunggah hari ini', hint: 'todayPosts', value: B.int(upT), delta: cmp ? '<span class="delta flat">' + esc(dayName(cmpDate)) + ' (sehari penuh): ' + B.int(upC) + ' video</span>' : '' }
    ];
    var kpis = '<div class="kpis kpis-home">' + tiles.map(function (t) {
      return '<div class="kpi"><div class="lbl">' + esc(t.label) + hint(t.hint, t.label) + '</div><span class="val">' + t.value + '</span>' + t.delta + '</div>';
    }).join('') + '</div>';
    var list = '<div class="stack" style="gap:8px"><div class="card-title"><h3>Update video hari ini</h3>' + hint('todayVideos') + '</div>' +
      '<span class="lead">Tambahan view, like, dan komentar tiap video sejak 00.00 WIB' + (c ? ', dibanding tambahan pada ' + esc(dayName(cmpDate)) + ' sampai jam yang sama' : '') + '.</span><div id="today-videos"></div></div>';
    return note + kpis + list + B.analysisBox(analysis(data, pids, day, g, c, upT, upto));
  }

  function rowsOf(data, pids, g, c, other) {
    var out = [];
    Object.keys(g.videos).forEach(function (key) {
      var x = g.videos[key], d = data.platforms[x.pid];
      var v = (d.videos || []).filter(function (y) { return String(y.id) === String(x.id); })[0];
      if (!v || !x.views) return; // only videos that moved today
      var p = c ? c.videos[key] : null;
      var isNew = c && !p && (!other || !((other.v || {})[x.pid] || {})[x.id]);
      out.push({ pid: x.pid, id: x.id, title: v.title, url: v.url, thumb: v.thumb, published: v.published, platform: B.PLAT[x.pid].name, color: B.PLAT[x.pid].color,
        dv: x.views, dl: x.likes, dc: x.comments, total: v.views, vs: p ? pctChange(x.views, p.views) : null, vsNew: isNew, vsZero: p && p.views === 0 });
    });
    return out;
  }
  function plus(n) { return B.isNum(n) ? '+' + B.int(n) : ''; }

  function table(el, data, pids, g, c, other) {
    if (!el) return;
    var rows = rowsOf(data, pids, g, c, other);
    if (!rows.length) { el.innerHTML = '<p class="empty">Belum ada video yang bertambah view-nya hari ini.</p>'; return; }
    var cols = [
      { key: 'title', label: 'Video', hint: 'video', render: function (r) { return B.videoLink(r) + '<div class="sub-date">Diunggah ' + esc(B.fmtDate(r.published)) + '</div>'; }, filter: { type: 'search' } }
    ];
    if (pids.length > 1) cols.push({ key: 'platform', label: 'Platform', hint: 'platform', render: function (r) { return '<span class="cell-name"><span class="dot" style="background:' + r.color + '"></span>' + esc(r.platform) + '</span>'; }, filter: { type: 'select', options: pids.map(function (id) { return [B.PLAT[id].name, B.PLAT[id].name]; }) } });
    cols.push({ key: 'published', label: 'Upload date', hint: 'upload', cls: 'hide-m', render: function (r) { return esc(B.fmtDate(r.published)); }, filter: { type: 'date' } });
    cols.push({ key: 'dv', label: '+View hari ini', hint: 'todayVideoView', num: true, cls: 'big', ml: 'view', render: function (r) { return plus(r.dv); } });
    cols.push({ key: 'dl', label: '+Like', hint: 'todayVideoLike', num: true, ml: 'like', render: function (r) { return plus(r.dl); } });
    cols.push({ key: 'dc', label: '+Komentar', hint: 'todayVideoComment', num: true, ml: 'komentar', render: function (r) { return plus(r.dc); } });
    if (c) cols.push({ key: 'vs', label: 'vs ' + B.fmtDate(cmpDate, false), hint: 'todayVideoVs', num: true, ml: 'vs ' + B.fmtDate(cmpDate, false), render: function (r) {
      if (r.vsNew) return '<span class="mute">video baru</span>';
      if (r.vsZero) return '<span class="up">naik dari 0</span>';
      return B.isNum(r.vs) ? '<span class="' + B.deltaClass(r.vs) + '">' + B.signed(r.vs, function (n) { return B.dec(n, 0) + '%'; }) + '</span>' : '';
    } });
    cols.push({ key: 'total', label: 'Total view', hint: 'todayVideoTotal', num: true, cls: 'num mute', ml: 'total view', render: function (r) { return B.compact(r.total); } });
    // Top 10 first; the button below shows every video that moved today.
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

  function analysis(data, pids, day, g, c, upT, upto) {
    var out = [], names = pids.map(function (id) { return B.PLAT[id].name; });
    var nm = names.length <= 1 ? names.join('') : names.slice(0, -1).join(', ') + ', dan ' + names[names.length - 1];
    var line = '<strong>View hari ini ' + B.compact(g.views) + '</strong> dari ' + esc(nm) + ' (s.d. ' + dot(upto) + ' WIB)';
    if (c) {
      var ch = pctChange(g.views, c.views);
      line += B.isNum(ch) ? ', ' + (Math.abs(ch) < 0.05 ? 'sama dengan' : (ch > 0 ? 'naik ' : 'turun ') + B.dec(Math.abs(ch), 1) + '% dibanding') + ' ' + esc(dayName(cmpDate)) + ' pada jam yang sama (' + B.compact(c.views) + ')' : '';
    }
    out.push(line + '.');
    var rows = rowsOf(data, pids, g, c, null).sort(function (a, b) { return b.dv - a.dv; });
    if (rows[0]) out.push('<strong>"' + esc(B.shortTitle(rows[0].title, 60)) + '" paling cepat naik</strong>: +' + B.int(rows[0].dv) + ' view di ' + esc(rows[0].platform) + ' sejak 00.00 WIB.');
    if (B.isNum(g.followers)) out.push(g.followers > 0 ? '<strong>' + B.signed(g.followers, B.int) + ' follower bersih hari ini.</strong>' : '<strong>Belum ada tambahan follower bersih hari ini.</strong>');
    out.push(upT ? '<strong>' + B.int(upT) + ' video baru diunggah hari ini.</strong>' : '<strong>Belum ada video baru hari ini.</strong>');
    return out;
  }

  function bind(el, data, pids) {
    var f = el.querySelector('#today-cmp');
    if (f) f.addEventListener('submit', function (e) {
      e.preventDefault();
      cmpDate = el.querySelector('#today-date').value || '';
      render(el, data, pids);
    });
    var r = el.querySelector('#today-reset');
    if (r) r.addEventListener('click', function () { cmpDate = ''; render(el, data, pids); });
  }

  window.BAFAK_TODAY = { render: render };
})();
