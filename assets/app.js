/* BaFak Monitoring Page — shared helpers (no build step, no dependencies). */
(function () {
  'use strict';
  var DEF = window.BAFAK_DEF;
  var PLAT = window.BAFAK_PLATFORMS;
  var ORDER = window.BAFAK_ORDER;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var SAMPLE_SET = ['tiktok', 'facebook', 'youtube'];

  // ---------- formatting ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isNum(n) { return typeof n === 'number' && isFinite(n); }
  function int(n) { return isNum(n) ? Math.round(n).toLocaleString('id-ID') : '—'; }
  function dec(n, d) { return isNum(n) ? n.toFixed(d == null ? 1 : d).replace('.', ',') : '—'; }
  function compact(n) {
    if (!isNum(n)) return '—';
    var a = Math.abs(n);
    if (a >= 1e6) return dec(n / 1e6, a >= 1e7 ? 1 : 2) + ' jt';
    if (a >= 1e3) return dec(n / 1e3, a >= 1e5 ? 0 : 1).replace(/,0$/, '') + ' rb';
    return int(n);
  }
  function pct(n, d) { return isNum(n) ? dec(n, d == null ? 1 : d) + '%' : '—'; }
  function signed(n, fmt) { if (!isNum(n)) return '—'; if (Math.abs(n) < 0.05) return fmt(0); return (n > 0 ? '+' : '−') + fmt(Math.abs(n)); }
  function parseDate(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function fmtDate(s, withYear) {
    var d = typeof s === 'string' ? parseDate(s) : s;
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + (withYear === false ? '' : ' ' + d.getFullYear());
  }
  function fmtDay(s) { var d = parseDate(s); return DAYS[d.getDay()] + ', ' + fmtDate(d); }
  function daysBetween(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }
  function fmtUpdated(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    try {
      return d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace(/\./g, '.') + ' WIB';
    } catch (e) { return d.toISOString(); }
  }
  function rangeText(a, b) { return a === b ? fmtDay(a) : fmtDate(a) + ' – ' + fmtDate(b); }
  function deltaClass(n) { return !isNum(n) || Math.abs(n) < 0.05 ? 'flat' : n > 0 ? 'up' : 'down'; }

  // ---------- data ----------
  function getJSON(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    });
  }
  function load() {
    return getJSON('data/meta.json').catch(function () { return { live: [] }; }).then(function (meta) {
      var live = (meta.live || []).filter(function (id) { return PLAT[id]; });
      var sample = live.length === 0;
      var ids = sample ? SAMPLE_SET : live;
      var base = sample ? 'data/sample/' : 'data/';
      return Promise.all(ids.map(function (id) {
        return getJSON(base + id + '.json').then(function (d) { return d; }).catch(function () { return null; });
      })).then(function (list) {
        var platforms = {};
        list.forEach(function (d, i) { if (d && d.daily && d.daily.length) platforms[ids[i]] = prepare(d); });
        var shown = ORDER.filter(function (id) { return platforms[id]; });
        var updated = meta.updated || (list[0] && list[0].updated);
        return { sample: sample, updated: updated, platforms: platforms, shown: shown };
      });
    });
  }
  function prepare(d) {
    d.daily.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    (d.videos || []).forEach(function (v) {
      var inter = (v.likes || 0) + (v.comments || 0) + (v.shares || 0) + (v.saves || 0);
      v.er = v.views ? inter / v.views * 100 : null;
    });
    return d;
  }

  // ---------- period ----------
  var PERIODS = [['today', 'Hari ini'], ['7', '7 hari terakhir'], ['30', '30 hari terakhir'], ['90', '90 hari terakhir'], ['all', 'Semua waktu']];
  function getPeriod() {
    var q = new URLSearchParams(location.search).get('periode');
    if (!q) { try { q = localStorage.getItem('bafak-periode'); } catch (e) { q = null; } }
    return PERIODS.some(function (p) { return p[0] === q; }) ? q : '30';
  }
  function setPeriod(v) { try { localStorage.setItem('bafak-periode', v); } catch (e) { /* ignore */ } }
  function periodSelect(cur) {
    return '<div class="period"><label>Periode <select id="period">' + PERIODS.map(function (p) {
      return '<option value="' + p[0] + '"' + (p[0] === cur ? ' selected' : '') + '>' + p[1] + '</option>';
    }).join('') + '</select></label>' + hint('period') + '</div>';
  }
  function bindPeriod(onChange) {
    var el = document.getElementById('period');
    if (el) el.addEventListener('change', function () { setPeriod(el.value); onChange(el.value); });
  }

  /* Split a platform's daily series into the current window and the window before it. */
  function windowOf(d, period) {
    var days = d.daily;
    var n = period === 'all' ? days.length : Math.min(period === 'today' ? 1 : Number(period), days.length);
    var cur = days.slice(days.length - n);
    var prev = period === 'all' ? [] : days.slice(Math.max(0, days.length - 2 * n), days.length - n);
    return { cur: cur, prev: prev, start: cur[0] && cur[0].date, end: cur[cur.length - 1] && cur[cur.length - 1].date };
  }
  function sum(rows, key) {
    var s = 0, any = false;
    rows.forEach(function (r) { if (isNum(r[key])) { s += r[key]; any = true; } });
    return any ? s : null;
  }
  function erOf(rows) {
    var v = sum(rows, 'views');
    if (!v) return null;
    return ((sum(rows, 'likes') || 0) + (sum(rows, 'comments') || 0) + (sum(rows, 'shares') || 0) + (sum(rows, 'saves') || 0)) / v * 100;
  }
  function median(arr) {
    var a = arr.filter(isNum).sort(function (x, y) { return x - y; });
    if (!a.length) return null;
    var m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  function videosIn(d, w) {
    return (d.videos || []).filter(function (v) { return !w.start || (v.published >= w.start && v.published <= w.end); });
  }
  function stats(d, period) {
    var w = windowOf(d, period);
    var first = w.cur[0], last = w.cur[w.cur.length - 1];
    var startFollowers = first ? first.followers - (first.newFollowers || 0) + (first.lostFollowers || 0) : null;
    var vids = videosIn(d, w);
    var prevW = { start: w.prev[0] && w.prev[0].date, end: w.prev.length ? w.prev[w.prev.length - 1].date : null };
    var prevVids = w.prev.length ? videosIn(d, prevW) : [];
    var s = {
      w: w,
      views: sum(w.cur, 'views'), viewsPrev: w.prev.length ? sum(w.prev, 'views') : null,
      wh: sum(w.cur, 'watchHours'), whPrev: w.prev.length ? sum(w.prev, 'watchHours') : null,
      followers: last ? last.followers : null,
      net: last && isNum(startFollowers) ? last.followers - startFollowers : null,
      growth: last && startFollowers ? (last.followers - startFollowers) / startFollowers * 100 : null,
      er: erOf(w.cur), erPrev: w.prev.length ? erOf(w.prev) : null,
      median: median(vids.map(function (v) { return v.views; })),
      medianPrev: prevVids.length ? median(prevVids.map(function (v) { return v.views; })) : null,
      posts: vids.length, postsPrev: w.prev.length ? prevVids.length : null,
      videos: vids,
      newFollowers: sum(w.cur, 'newFollowers'), lostFollowers: sum(w.cur, 'lostFollowers')
    };
    if (w.prev.length) {
      var pf = w.prev[0], pl = w.prev[w.prev.length - 1];
      s.netPrev = pl.followers - (pf.followers - (pf.newFollowers || 0) + (pf.lostFollowers || 0));
    }
    return s;
  }
  function change(cur, prev) { return isNum(cur) && isNum(prev) && prev !== 0 ? (cur - prev) / prev * 100 : null; }

  /* Progress score: latest day vs average of the 7 days before it.
     Weights agreed with Ephine: views 40%, new followers 40%, engagement rate 20%. 100 = a normal day. */
  function progress(d) {
    var days = d.daily;
    if (days.length < 2) return null;
    var today = days[days.length - 1];
    var base = days.slice(Math.max(0, days.length - 8), days.length - 1);
    function avg(k) { var s = sum(base, k); return isNum(s) ? s / base.length : null; }
    function ratio(cur, ref) { if (!isNum(cur) || !isNum(ref)) return 1; if (ref <= 0) return cur > 0 ? 1.5 : 1; return Math.min(cur / ref, 3); }
    var nf = function (r) { return (r.newFollowers || 0) - (r.lostFollowers || 0); };
    var baseNet = base.reduce(function (a, r) { return a + nf(r); }, 0) / base.length;
    var rv = ratio(today.views, avg('views'));
    var rf = ratio(nf(today), baseNet);
    var todayEr = erOf([today]), baseEr = erOf(base);
    var re = ratio(todayEr, baseEr);
    return {
      date: today.date,
      score: Math.round(100 * (0.4 * rv + 0.4 * rf + 0.2 * re)),
      viewsChange: (rv - 1) * 100,
      newFollowers: nf(today),
      erPoints: isNum(todayEr) && isNum(baseEr) ? todayEr - baseEr : null
    };
  }

  // ---------- UI bits ----------
  function hint(key, label) {
    var def = DEF[key];
    if (!def) return '';
    return '<button type="button" class="hint" data-hint="' + key + '" aria-haspopup="dialog" aria-label="Penjelasan ' + esc(label || def[0]) + '">i</button>';
  }
  function setupHints() {
    var layer = document.createElement('div');
    layer.className = 'hint-layer';
    layer.hidden = true;
    layer.innerHTML = '<div class="hint-box" role="dialog" aria-modal="true" aria-labelledby="hint-ttl"><div class="top"><span class="ttl" id="hint-ttl"></span><button type="button" class="close" aria-label="Tutup penjelasan">×</button></div><p></p></div>';
    document.body.appendChild(layer);
    var opener = null;
    function close() {
      layer.hidden = true;
      if (opener) { opener.setAttribute('aria-expanded', 'false'); opener.focus(); opener = null; }
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button.hint[data-hint]');
      if (b) {
        var def = DEF[b.getAttribute('data-hint')];
        if (!def) return;
        if (opener === b && !layer.hidden) { close(); return; }
        if (opener) opener.setAttribute('aria-expanded', 'false');
        opener = b;
        b.setAttribute('aria-expanded', 'true');
        layer.querySelector('.ttl').textContent = def[0];
        layer.querySelector('p').textContent = def[1];
        layer.hidden = false;
        layer.querySelector('.close').focus();
        return;
      }
      if (!layer.hidden && (e.target === layer || e.target.closest('.close'))) close();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !layer.hidden) close(); });
  }

  function header(active, shown) {
    var links = '<a href="index.html"' + (active === 'dashboard' ? ' aria-current="page"' : '') + '>Dashboard</a>' + shown.map(function (id) {
      var p = PLAT[id];
      return '<a href="' + p.page + '"' + (active === id ? ' aria-current="page"' : '') + '><span class="dot" style="background:' + p.color + '"></span>' + p.name + '</a>';
    }).join('');
    return '<header class="site-header"><div class="wrap"><a class="brand" href="index.html"><img src="assets/logo.jpg" alt="Logo BaFak"><span>BaFak <span class="sub">Monitoring Page</span></span></a><nav class="nav" aria-label="Menu utama">' + links + '</nav></div></header>';
  }
  function footer(data) {
    return '<footer class="site-foot">Data diambil otomatis dari API resmi tiap platform' + (data.updated ? ', terakhir diperbarui ' + esc(fmtUpdated(data.updated)) : '') + '. Platform yang akunnya belum terhubung tidak ditampilkan.</footer>';
  }
  function sampleBanner(data) {
    return data.sample ? '<div class="banner"><strong>Data contoh.</strong> Akun platform belum terhubung, jadi angka di halaman ini masih contoh untuk meninjau tampilan. Data asli muncul otomatis setelah akses API tiap platform disambungkan.</div>' : '';
  }
  function analysisBox(items) {
    return '<div class="analysis"><div class="head">Short Analysis' + hint('analysis') + '</div><ul>' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>';
  }

  // ---------- charts ----------
  function niceMax(v) {
    if (!isNum(v) || v <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    var m = v / p;
    var n = m <= 1 ? 1 : m <= 1.5 ? 1.5 : m <= 2 ? 2 : m <= 3 ? 3 : m <= 5 ? 5 : m <= 7.5 ? 7.5 : 10;
    return n * p;
  }
  /* Horizontal bar chart: rows [{name,color,value,label}] */
  function hbarChart(o) {
    var vals = o.rows.map(function (r) { return r.value || 0; });
    var max = niceMax(Math.max.apply(null, vals.concat([0])));
    var rows = o.rows.map(function (r) {
      var w = isNum(r.value) ? Math.max(0, r.value / max * 100) : 0;
      return '<div class="hbar compact"><span class="name">' + esc(r.name) + '</span><div class="track"><div class="fill" style="width:' + w.toFixed(1) + '%;background:' + r.color + '"></div></div><span class="num">' + esc(r.label) + '</span></div>';
    }).join('');
    return '<div class="chart-row"><div class="axis-y"><span>' + esc(o.yTitle) + '</span></div><div class="chart-body">' + rows +
      '<div class="hbar compact"><span></span><div class="ticks top-rule"><span>0</span><span>' + esc(o.fmt(max / 2)) + '</span><span>' + esc(o.fmt(max)) + '</span></div><span></span></div>' +
      '<div class="axis-x-title">' + esc(o.xTitle) + '</div></div></div>';
  }
  /* Line chart: series [{name,color,values:[number|null]}], dates [str] */
  function lineChart(o) {
    var all = [];
    o.series.forEach(function (s) { s.values.forEach(function (v) { if (isNum(v)) all.push(v); }); });
    var lo = Math.min.apply(null, all.concat(o.zeroBase ? [0] : []));
    var hi = Math.max.apply(null, all.concat([lo + 1]));
    if (!o.zeroBase) { var pad = (hi - lo) * 0.1 || 1; lo -= pad; hi += pad; } else { hi = niceMax(hi); lo = Math.min(0, lo); }
    var H = o.height || 200, W = 600, n = o.dates.length;
    function x(i) { return n <= 1 ? W / 2 : i / (n - 1) * W; }
    function y(v) { return (H - 1) - (v - lo) / (hi - lo) * (H - 2); }
    var lines = o.series.map(function (s) {
      var pts = [];
      s.values.forEach(function (v, i) { if (isNum(v)) pts.push(x(i).toFixed(1) + ',' + y(v).toFixed(1)); });
      return '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + s.color + '" stroke-width="2.25" vector-effect="non-scaling-stroke" stroke-linejoin="round"></polyline>';
    }).join('');
    var mid = (hi + lo) / 2;
    var svg = '<svg class="plot" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(o.label) + '" style="height:' + H + 'px">' +
      '<line x1="0" y1="1" x2="600" y2="1" stroke="#EEF0F3" vector-effect="non-scaling-stroke"></line>' +
      '<line x1="0" y1="' + (H / 2) + '" x2="600" y2="' + (H / 2) + '" stroke="#EEF0F3" vector-effect="non-scaling-stroke"></line>' +
      '<line x1="0" y1="' + (H - 1) + '" x2="600" y2="' + (H - 1) + '" stroke="#CBD2DB" vector-effect="non-scaling-stroke"></line>' + lines + '</svg>';
    var legend = o.legend ? '<div class="legend indent">' + o.series.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>'; }).join('') + '</div>' : '';
    return '<div class="chart-row"><div class="axis-y"><span>' + esc(o.yTitle) + '</span></div><div class="yticks" style="height:' + H + 'px"><span>' + esc(o.fmt(hi)) + '</span><span>' + esc(o.fmt(mid)) + '</span><span>' + esc(o.fmt(lo)) + '</span></div>' + svg + '</div>' +
      dateTicks(o.dates) + '<div class="axis-x-title indent">Tanggal (sumbu X)</div>' + legend;
  }
  function dateTicks(dates) {
    if (!dates.length) return '';
    var a = dates[0], m = dates[Math.floor((dates.length - 1) / 2)], b = dates[dates.length - 1];
    return '<div class="ticks indent"><span>' + fmtDate(a, false) + '</span><span>' + fmtDate(m, false) + '</span><span>' + fmtDate(b, false) + '</span></div>';
  }
  /* Daily vertical bars */
  function dailyBars(o) {
    var max = niceMax(Math.max.apply(null, o.values.filter(isNum).concat([0])));
    var H = 200;
    var bars = o.values.map(function (v, i) {
      var h = isNum(v) ? Math.max(0.5, v / max * 100) : 0;
      return '<div class="b" style="height:' + h.toFixed(1) + '%;background:' + o.color + '" title="' + esc(fmtDate(o.dates[i]) + ': ' + int(v)) + '"></div>';
    }).join('');
    return '<div class="chart-row"><div class="axis-y"><span>' + esc(o.yTitle) + '</span></div><div class="yticks" style="height:' + H + 'px"><span>' + esc(o.fmt(max)) + '</span><span>' + esc(o.fmt(max / 2)) + '</span><span>0</span></div><div class="vbars plot" style="height:' + H + 'px;gap:' + (o.values.length > 60 ? 1 : 3) + 'px">' + bars + '</div></div>' +
      dateTicks(o.dates) + '<div class="axis-x-title indent">Tanggal (sumbu X)</div>';
  }
  /* Column chart per video: items [{label,value,text}] */
  function columnChart(o) {
    var max = Math.max.apply(null, o.items.map(function (i) { return i.value || 0; }).concat([0])) || 1;
    var cols = o.items.map(function (it) {
      var h = isNum(it.value) ? Math.max(1, it.value / max * 82) : 0;
      return '<div class="col"><span>' + esc(it.text) + '</span><div style="height:' + h.toFixed(1) + '%;background:' + o.color + '"></div></div>';
    }).join('');
    var xl = o.items.map(function (it) { return '<span title="' + esc(it.label) + '">' + esc(it.label) + '</span>'; }).join('');
    return '<div class="colchart"><div class="inner"><div class="axis-y" style="height:150px"><span>' + esc(o.yTitle) + '</span></div><div style="flex:1;display:flex;flex-direction:column;gap:8px;min-width:0"><div class="area">' + cols + '</div><div class="xl">' + xl + '</div><div class="axis-x-title">Judul video (sumbu X)</div></div></div></div>';
  }

  // ---------- sortable + filterable table ----------
  /* cols: [{key,label,hint,num,render(row),sortKey,filter:{type:'search'|'select'|'date',options:[[v,l]]}}] */
  function table(el, o) {
    var st = { key: o.sortKey, dir: o.sortDir || -1, f: {} };
    function draw() {
      var rows = o.rows.filter(function (r) {
        return o.cols.every(function (c) {
          var fv = st.f[c.key];
          if (!c.filter || !fv || fv === 'all') return true;
          if (c.filter.type === 'search') return String(r[c.key] || '').toLowerCase().indexOf(fv.toLowerCase()) >= 0;
          if (c.filter.type === 'date') return daysBetween(r[c.key], o.today) <= Number(fv);
          return String(r[c.key]) === fv;
        });
      });
      if (st.key) {
        var sk = st.key;
        rows = rows.slice().sort(function (a, b) {
          var x = a[sk], y = b[sk];
          if (x == null && y == null) return 0;
          if (x == null) return 1;
          if (y == null) return -1;
          return typeof x === 'string' ? st.dir * x.localeCompare(y) : st.dir * (x - y);
        });
      }
      if (o.limit) rows = rows.slice(0, o.limit);
      var head = '<tr>' + o.cols.map(function (c) {
        var on = st.key === (c.sortKey || c.key) && c.sortable !== false;
        var label = c.sortable === false ? '<span class="plain">' + esc(c.label) + '</span>' :
          '<button type="button" class="sort' + (on ? ' on' : '') + '" data-sort="' + (c.sortKey || c.key) + '">' + esc(c.label) + (on ? (st.dir < 0 ? ' ↓' : ' ↑') : '') + '</button>';
        return '<th class="' + (c.num ? 'num' : '') + '" aria-sort="' + (on ? (st.dir < 0 ? 'descending' : 'ascending') : 'none') + '"><div class="th">' + label + hint(c.hint, c.label) + '</div></th>';
      }).join('') + '</tr>';
      var hasFilters = o.cols.some(function (c) { return c.filter; });
      if (hasFilters) {
        head += '<tr class="filters">' + o.cols.map(function (c) {
          if (!c.filter) return '<th></th>';
          var v = st.f[c.key] || '';
          if (c.filter.type === 'search') return '<th><input type="search" class="filter" data-f="' + c.key + '" aria-label="Filter ' + esc(c.label) + '" placeholder="Cari…" value="' + esc(v) + '"></th>';
          var opts = c.filter.type === 'date' ? [['all', 'Semua'], ['7', '7 hari terakhir'], ['14', '14 hari terakhir'], ['30', '30 hari terakhir']] : [['all', 'Semua']].concat(c.filter.options);
          return '<th><select class="filter" data-f="' + c.key + '" aria-label="Filter ' + esc(c.label) + '">' + opts.map(function (p) { return '<option value="' + esc(p[0]) + '"' + (p[0] === (v || 'all') ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select></th>';
        }).join('') + '</tr>';
      }
      var body = rows.map(function (r, i) {
        return '<tr>' + o.cols.map(function (c) {
          var cls = c.cls || (c.num ? 'num' : '');
          var v = c.render ? c.render(r, i) : esc(r[c.key]);
          return '<td class="' + cls + '">' + v + '</td>';
        }).join('') + '</tr>';
      }).join('');
      var focus = document.activeElement && document.activeElement.getAttribute('data-f');
      var caret = focus && document.activeElement.selectionStart;
      el.innerHTML = '<div class="table-scroll"><table class="data" style="min-width:' + (o.minWidth || 760) + 'px"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
        (rows.length ? '' : '<p class="empty">Tidak ada video pada periode atau filter ini.</p>');
      if (focus) {
        var f = el.querySelector('[data-f="' + focus + '"]');
        if (f) { f.focus(); if (f.setSelectionRange && caret != null) f.setSelectionRange(caret, caret); }
      }
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-sort]');
      if (!b) return;
      var k = b.getAttribute('data-sort');
      st.dir = st.key === k ? -st.dir : (typeof (o.rows[0] || {})[k] === 'string' ? 1 : -1);
      st.key = k;
      draw();
    });
    el.addEventListener('input', function (e) { var k = e.target.getAttribute('data-f'); if (k) { st.f[k] = e.target.value; draw(); } });
    el.addEventListener('change', function (e) { var k = e.target.getAttribute('data-f'); if (k && e.target.tagName === 'SELECT') { st.f[k] = e.target.value; draw(); } });
    draw();
  }

  function shortTitle(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); n = n || 28; return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function videoLink(v) { return v.url ? '<a href="' + esc(v.url) + '" target="_blank" rel="noopener">' + esc(v.title) + '</a>' : esc(v.title); }

  window.BAFAK = {
    DEF: DEF, PLAT: PLAT, ORDER: ORDER,
    esc: esc, isNum: isNum, int: int, dec: dec, compact: compact, pct: pct, signed: signed,
    fmtDate: fmtDate, fmtDay: fmtDay, rangeText: rangeText, fmtUpdated: fmtUpdated, daysBetween: daysBetween, deltaClass: deltaClass,
    load: load, getPeriod: getPeriod, periodSelect: periodSelect, bindPeriod: bindPeriod, PERIODS: PERIODS,
    windowOf: windowOf, stats: stats, sum: sum, erOf: erOf, median: median, change: change, progress: progress,
    hint: hint, setupHints: setupHints, header: header, footer: footer, sampleBanner: sampleBanner, analysisBox: analysisBox,
    hbarChart: hbarChart, lineChart: lineChart, dailyBars: dailyBars, columnChart: columnChart, niceMax: niceMax,
    table: table, shortTitle: shortTitle, videoLink: videoLink
  };
})();
