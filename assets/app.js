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
  function mins(n) { return isNum(n) ? Math.round(n).toLocaleString('id-ID') : '—'; }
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
        // Periods are anchored to today's date in Jakarta (sample data: its own last day).
        var first = null, lastDay = null;
        shown.forEach(function (id) {
          var d = platforms[id];
          if (!first || d.daily[0].date < first) first = d.daily[0].date;
          if (!lastDay || d.daily[d.daily.length - 1].date > lastDay) lastDay = d.daily[d.daily.length - 1].date;
          (d.videos || []).forEach(function (v) { if (v.published && v.published < first) first = v.published; });
        });
        CAL.today = sample && lastDay ? lastDay : jakartaToday();
        CAL.first = first || CAL.today;
        var raw = {};
        list.forEach(function (d, i) { if (d) raw[ids[i]] = d; });
        return { sample: sample, updated: updated, platforms: platforms, shown: shown, ai: null, health: sample ? [] : health(meta, raw, shown) };
      });
    });
  }
  /* Watch time is fetched in hours and shown in minutes, so short videos don't round down to 0. */
  function toMin(o) { if (!o) return; o.watchMin = isNum(o.watchHours) ? o.watchHours * 60 : null; }
  function prepare(d) {
    d.daily.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    d.daily.forEach(function (x) { toMin(x); toMin(x.cum); });
    (d.videos || []).forEach(toMin);
    (d.videos || []).forEach(function (v) {
      v.pid = d.platform;
      if (!v.thumb && d.platform === 'youtube' && /^[\w-]{6,20}$/.test(v.id || '')) v.thumb = 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg';
      if (v.thumb && !/^https:\/\//i.test(v.thumb)) v.thumb = null;
      var inter = (v.likes || 0) + (v.comments || 0) + (v.shares || 0) + (v.saves || 0);
      v.er = v.views ? inter / v.views * 100 : null;
    });
    return d;
  }

  // ---------- period ----------
  // The period is a calendar date range "r:YYYY-MM-DD_YYYY-MM-DD" picked with two date fields (start, end).
  // It is compared with the range just before it of the same length (a full calendar month with the month before).
  // Older saved values ('today', '7', '30', '90', 'all', 'm:YYYY-MM', 'y:YYYY') are still understood.
  var MONTHS_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var CAL = { today: null, first: null };
  var DEFAULT_DAYS = 1; // default period: today (Jakarta)
  function jakartaToday() { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); }
  function addDays(s, n) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function monthEnd(ym) { var p = ym.split('-'); return new Date(Date.UTC(+p[0], +p[1], 0)).toISOString().slice(0, 10); }
  function prevMonth(ym) { var p = ym.split('-'), y = +p[0], m = +p[1] - 1; if (m === 0) { y--; m = 12; } return y + '-' + (m < 10 ? '0' : '') + m; }
  var ISO = /^\d{4}-\d{2}-\d{2}$/;
  function rangeValue(a, b) { return 'r:' + a + '_' + b; }
  /* Turn any period value into [start, end] clamped to today, or null when it can't be read. */
  function bounds(period) {
    var t = CAL.today, q = String(period || '');
    if (q.indexOf('r:') === 0) {
      var p = q.slice(2).split('_');
      if (!ISO.test(p[0]) || !ISO.test(p[1])) return null;
      var a = p[0] <= p[1] ? p[0] : p[1], b = p[0] <= p[1] ? p[1] : p[0];
      if (b > t) b = t;
      if (a > b) a = b;
      return [a, b];
    }
    if (q === 'all') return [CAL.first > t ? t : CAL.first, t];
    if (q === 'today') return [t, t];
    if (/^\d+$/.test(q)) return [addDays(t, -(Number(q) - 1)), t];
    if (q.indexOf('m:') === 0) { var ym = q.slice(2), me = monthEnd(ym); return [ym + '-01', me < t ? me : t]; }
    if (q.indexOf('y:') === 0) { var y = q.slice(2), ye = y + '-12-31'; return [y + '-01-01', ye < t ? ye : t]; }
    return null;
  }
  function normPeriod(q) { var r = bounds(q); return r ? rangeValue(r[0], r[1]) : null; }
  function defaultPeriod() { return rangeValue(addDays(CAL.today, -(DEFAULT_DAYS - 1)), CAL.today); }
  // True once the visitor has picked a period (or opened a link with one); until then AI Insight shows the newest daily run.
  var periodChosen = false;
  function getPeriod() {
    var q = new URLSearchParams(location.search).get('periode');
    if (q && q.indexOf(':') < 0 && q.indexOf('_') > 0) q = 'r:' + q;
    if (!normPeriod(q)) { try { q = sessionStorage.getItem('bafak-periode'); } catch (e) { q = null; } }
    periodChosen = !!normPeriod(q);
    return normPeriod(q) || defaultPeriod();
  }
  function isFullMonth(a, b) { return a.slice(8) === '01' && b === monthEnd(a.slice(0, 7)); }
  /* The running month: from the 1st up to today. Compared with the same dates of the month before. */
  function isMonthToDate(a, b) { return a.slice(8) === '01' && b === CAL.today && a.slice(0, 7) === b.slice(0, 7) && a !== b; }
  /* Date range of a period and of the period before it (for "vs" comparisons). */
  function periodRange(period) {
    var r = bounds(period) || bounds(defaultPeriod());
    var start = r[0], end = r[1], pstart, pend;
    if (isFullMonth(start, end)) { var pm = prevMonth(start.slice(0, 7)); pstart = pm + '-01'; pend = monthEnd(pm); }
    else if (isMonthToDate(start, end)) { var pm2 = prevMonth(start.slice(0, 7)), pe = pm2 + end.slice(7); pstart = pm2 + '-01'; pend = pe < monthEnd(pm2) ? pe : monthEnd(pm2); }
    else { var n = daysBetween(start, end) + 1; pend = addDays(start, -1); pstart = addDays(start, -n); }
    return { start: start, end: end, pstart: pstart, pend: pend, days: daysBetween(start, end) + 1 };
  }
  /* A range that starts on or before the first upload covers all data ("Semua waktu"). */
  function isAll(period) { return periodRange(period).start <= CAL.first; }
  function isDay(period) { var r = periodRange(period); return r.start === r.end; }
  function isToday(period) { var r = periodRange(period); return r.start === r.end && r.end === CAL.today; }
  /* Every calendar date from a to b, inclusive. */
  function datesBetween(a, b) { var out = []; for (var d = a; d <= b && out.length < 4000; d = addDays(d, 1)) out.push(d); return out; }
  /* Range used for trend charts: a single day is shown with the 6 days before it so a trend is visible. */
  /* Days in [a,b] whose numbers will still arrive: after the platform's last day with views, and either YouTube (Analytics lag) or today. */
  function pendingDays(d, a, b) {
    var last = '';
    (d.daily || []).forEach(function (x) { if (isNum(x.views) && x.date > last) last = x.date; });
    return datesBetween(a, b).filter(function (dt) { return dt > last && (d.platform === 'youtube' || dt === CAL.today); });
  }
  /* Yellow "will fill in" chip (with hint) shown where a number is still missing. */
  function pendingChip(pid, text) { return '<span class="kpi-pending">' + esc(text || 'Belum masuk') + hint(DEF['pend_' + pid] ? 'pend_' + pid : 'kpiPending') + '</span>'; }
  /* Grey-yellow chip for data a platform does not give at all, where leaving it out would make totals or rows look wrong. */
  function naChip(pid, text) { return '<span class="kpi-pending na">' + esc(text || 'Tidak tersedia') + hint(DEF['na_' + pid] ? 'na_' + pid : 'kpiPending') + '</span>'; }
  /* A per-video number that the platform will still deliver: YouTube Analytics (1-2 days) and Facebook video insights for new videos. */
  function videoPending(pid, v, key) {
    if (!v || !v.published || daysBetween(v.published, CAL.today) > 3) return false;
    var x = v[key];
    // YouTube: every Analytics number per video lags. Facebook: only the video-insight numbers (watch time, watch duration) come later.
    return pid === 'youtube' ? !isNum(x) && ['watchHours', 'watchMin', 'avgDur', 'avgPct', 'subsGained', 'shares', 'subsPerK', 'sharesPerK', 'spk'].indexOf(key) >= 0 :
      pid === 'facebook' ? (!isNum(x) || x === 0) && ['watchHours', 'watchMin', 'avgDur', 'avgWatchTime'].indexOf(key) >= 0 : false;
  }
  /* Yellow note under a chart title: "Belum termasuk YouTube (3 Des – 5 Des)". items: [{name, days:[dates]}] */
  function pendingNote(items) {
    items = items.filter(function (x) { return x.days.length; });
    if (!items.length) return '';
    return '<div class="pending-note">' + items.map(function (x) { var a = x.days[0], b = x.days[x.days.length - 1]; return pendingChip(x.pid, 'Belum termasuk ' + x.name + ' (' + (a === b ? fmtDate(a) : fmtDate(a) + ' – ' + fmtDate(b)) + ')'); }).join('') + '</div>';
  }
  function chartPeriod(period) { var r = periodRange(period); return r.start === r.end ? rangeValue(addDays(r.end, -6), r.end) : period; }
  /* Texts for the period, in sentences. */
  function periodName(period) {
    var r = periodRange(period);
    if (r.start === r.end) return r.end === CAL.today ? 'hari ini' : 'pada ' + fmtDate(r.start);
    if (isFullMonth(r.start, r.end)) return 'pada ' + MONTHS_FULL[+r.start.slice(5, 7) - 1] + ' ' + r.start.slice(0, 4);
    if (r.start <= CAL.first) return 'sejak awal';
    if (isMonthToDate(r.start, r.end)) return 'bulan ini (' + rangeText(r.start, r.end) + ')';
    return 'pada ' + rangeText(r.start, r.end);
  }
  function prevName(period) {
    var r = periodRange(period);
    if (r.start === r.end) return r.end === CAL.today ? 'kemarin' : 'hari sebelumnya';
    if (isFullMonth(r.start, r.end)) return 'bulan sebelumnya';
    if (isMonthToDate(r.start, r.end)) return 'tanggal yang sama bulan lalu (' + rangeText(r.pstart, r.pend) + ')';
    return r.days + ' hari sebelumnya';
  }
  /* Short label for "vs" texts: the dates of the comparison range, e.g. "3 Des 2026", "19–25 Nov 2026", "28 Okt – 3 Nov 2026". */
  var MS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function shortDay(x) { return +x.slice(8, 10) + ' ' + MS[+x.slice(5, 7) - 1]; }
  function prevWord(period) {
    var r = periodRange(period), a = r.pstart, b = r.pend;
    if (!a || !b) return 'periode lalu';
    var yb = ' ' + b.slice(0, 4);
    if (a === b) return shortDay(a) + yb;
    if (a.slice(0, 7) === b.slice(0, 7)) return +a.slice(8, 10) + '–' + shortDay(b) + yb;
    return shortDay(a) + (a.slice(0, 4) !== b.slice(0, 4) ? ' ' + a.slice(0, 4) : '') + ' – ' + shortDay(b) + yb;
  }
  function periodLabel(period) { var r = periodRange(period); return r.start === r.end ? fmtDay(r.start) : rangeText(r.start, r.end); }
  function setPeriod(v) { periodChosen = true; try { sessionStorage.setItem('bafak-periode', v); } catch (e) { /* ignore */ } }
  function periodSelect(cur) {
    var r = periodRange(cur);
    function field(id, val, label) {
      return '<input type="date" id="' + id + '" value="' + val + '" max="' + CAL.today + '" aria-label="' + label + '">';
    }
    var t = CAL.today, ms = t.slice(0, 7) + '-01';
    var presets = [['Hari ini', t, t], ['7 hari', addDays(t, -6), t], ['30 hari', addDays(t, -29), t], ['Bulan ini', ms, t]];
    var seg = '<div class="presets" role="group" aria-label="Pilihan periode cepat">' + presets.map(function (x) {
      var on = r.start === x[1] && r.end === x[2];
      return '<button type="button" class="preset' + (on ? ' on' : '') + '" data-from="' + x[1] + '" data-to="' + x[2] + '"' + (on ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[0] + '</button>';
    }).join('') + '</div>';
    return '<div class="period-wrap">' + seg + '<div class="period"><span class="plabel">Periode</span>' + field('p-from', r.start, 'Tanggal awal') + '<span class="sep">–</span>' + field('p-to', r.end, 'Tanggal akhir') + hint('period') + '</div></div>';
  }
  /* Small in-page pop-up (no browser alert) with one OK button. */
  function popup(title, text, onClose) {
    var old = document.getElementById('popup');
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'popup';
    el.className = 'popup-back';
    el.innerHTML = '<div class="popup" role="alertdialog" aria-modal="true" aria-labelledby="popup-t"><h2 id="popup-t">' + esc(title) + '</h2><p>' + esc(text) + '</p><button type="button" class="btn-pdf">OK</button></div>';
    document.body.appendChild(el);
    var btn = el.querySelector('button');
    function close() { el.remove(); document.removeEventListener('keydown', key); if (onClose) onClose(); }
    function key(e) { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); close(); } }
    btn.addEventListener('click', close);
    el.addEventListener('click', function (e) { if (e.target === el) close(); });
    document.addEventListener('keydown', key);
    btn.focus();
  }
  /* Both dates must be filled, real dates, not after today, and the end not before the start.
     Otherwise show "Periode tidak tepat" and clear both fields so the period is picked again. */
  function bindPeriod(onChange) {
    var a = document.getElementById('p-from'), b = document.getElementById('p-to');
    if (!a || !b) return;
    function wrong(why) {
      popup('Periode tidak tepat', why, function () { a.value = ''; b.value = ''; a.focus(); });
    }
    function check(e) {
      var el = e.target;
      if (el.validity && el.validity.badInput) return wrong('Tanggal yang dimasukkan tidak valid. Silakan pilih periode lagi.');
      if (el.value && !ISO.test(el.value)) return wrong('Tanggal yang dimasukkan tidak valid. Silakan pilih periode lagi.');
      if (el.value && el.value > CAL.today) return wrong('Tanggal tidak boleh melewati hari ini (' + fmtDate(CAL.today) + '). Silakan pilih periode lagi.');
      if (!a.value || !b.value) return;
      if (b.value < a.value) return wrong('Tanggal akhir (' + fmtDate(b.value) + ') berada sebelum tanggal awal (' + fmtDate(a.value) + '). Silakan pilih periode lagi.');
      var v = rangeValue(a.value, b.value);
      setPeriod(v); onChange(v);
    }
    a.addEventListener('change', check);
    b.addEventListener('change', check);
    Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (btn) {
      btn.addEventListener('click', function () {
        var v = rangeValue(btn.getAttribute('data-from'), btn.getAttribute('data-to'));
        setPeriod(v); onChange(v);
      });
    });
    [a, b].forEach(function (el) {
      function open(e) {
        if (!el.showPicker) return;
        e.preventDefault();
        try { el.showPicker(); } catch (err) { /* not allowed here: the browser's own picker still works */ }
      }
      el.addEventListener('click', open);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Tab' || e.key === 'Escape') return;
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') return open(e);
        e.preventDefault();
      });
      el.addEventListener('paste', function (e) { e.preventDefault(); });
    });
  }

  /* Split a platform's daily series into the current window and the window before it. */
  function windowOf(d, period) {
    var r = periodRange(period);
    var cur = d.daily.filter(function (x) { return x.date >= r.start && x.date <= r.end; });
    var prev = r.pstart ? d.daily.filter(function (x) { return x.date >= r.pstart && x.date <= r.pend; }) : [];
    return { cur: cur, prev: prev, start: r.start, end: r.end };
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
  /* Fair comparison with the previous period: day i of the period is compared with day i of the period before,
     and only when BOTH days have data. Days that are missing on one side (YouTube data that has not arrived yet,
     Facebook/TikTok days before daily tracking began) are left out on both sides, and listed so a note can say why. */
  function matched(d, period) {
    var r = periodRange(period), out = { cur: [], prev: [], missCur: [], missPrev: [] };
    if (isAll(period) || !r.pstart) return out;
    var has = {};
    (d.daily || []).forEach(function (x) { if (isNum(x.views)) has[x.date] = x; });
    var n = Math.max(daysBetween(r.start, r.end), daysBetween(r.pstart, r.pend)) + 1;
    for (var i = 0; i < n; i++) {
      var cd = addDays(r.start, i), pd = addDays(r.pstart, i);
      var inC = cd <= r.end, inP = pd <= r.pend;
      if (inC && inP) {
        if (has[cd] && has[pd]) { out.cur.push(has[cd]); out.prev.push(has[pd]); }
        else { if (!has[cd]) out.missCur.push(cd); if (!has[pd]) out.missPrev.push(pd); }
      } else if (inC && has[cd]) out.cur.push(has[cd]);
      else if (inP && has[pd]) out.prev.push(has[pd]);
    }
    return out;
  }
  function netOf(rows) { return rows.length ? rows.reduce(function (a, r) { return a + (r.newFollowers || 0) - (r.lostFollowers || 0); }, 0) : null; }
  function shortRange(dates) {
    if (!dates.length) return '';
    var a = dates[0], b = dates[dates.length - 1];
    if (a === b) return fmtDate(a);
    if (a.slice(0, 7) === b.slice(0, 7)) return +a.slice(8, 10) + '–' + fmtDate(b);
    return fmtDate(a, a.slice(0, 4) !== b.slice(0, 4)) + ' – ' + fmtDate(b);
  }
  /* Why some days were left out of the comparison for one platform, in one sentence (empty when nothing was left out). */
  function cmpReason(d, m) {
    if (!m.missCur.length && !m.missPrev.length) return '';
    var name = PLAT[d.platform] ? PLAT[d.platform].name : d.platform, parts = [];
    var firstDay = ((d.daily || []).filter(function (x) { return isNum(x.views); })[0] || {}).date;
    if (m.missCur.length) {
      parts.push(d.platform === 'youtube' ? 'data ' + name + ' ' + shortRange(m.missCur) + ' belum masuk (kebijakan YouTube: data baru bisa diambil 1–2 hari setelahnya)' :
        firstDay && m.missCur[0] < firstDay ? 'data harian ' + name + ' baru tercatat sejak ' + fmtDate(firstDay) + ' (' + (d.platform === 'tiktok' ? 'TikTok tidak menyediakan riwayat harian' : d.platform === 'facebook' ? 'aturan Facebook: tidak ada riwayat harian' : 'tidak ada riwayat harian') + ')' :
        'data ' + name + ' ' + shortRange(m.missCur) + ' belum ada');
    }
    if (m.missPrev.length) {
      var before = firstDay && m.missPrev[0] < firstDay;
      var txt = before ? 'data harian ' + name + ' baru tercatat sejak ' + fmtDate(firstDay) + ' (' + (d.platform === 'tiktok' ? 'TikTok tidak menyediakan riwayat harian' : d.platform === 'facebook' ? 'aturan Facebook: tidak ada riwayat harian' : 'data sebelum tanggal itu tidak ada') + '), jadi ' + shortRange(m.missPrev) + ' kosong' :
        'data ' + name + ' ' + shortRange(m.missPrev) + ' tidak ada';
      if (parts.indexOf(txt) < 0 && !(before && parts.length && parts[0].indexOf('baru tercatat') >= 0)) parts.push(txt);
    }
    return parts.join('; ');
  }
  /* Note for a comparison: which platforms/days were left out and why. rows: [{d, m}] */
  function cmpNoteText(items, noneLeft) {
    var rs = items.map(function (x) { return cmpReason(x.d, x.m); }).filter(Boolean);
    if (!rs.length) return '';
    return (noneLeft ? 'Belum bisa dibandingkan: ' : 'Dibandingkan hanya pada hari yang datanya ada di kedua periode. Tidak ikut dibandingkan: ') + rs.join('; ') + '.';
  }
  var cmpHintN = 0;
  /* Small chip "Pembanding disesuaikan" (or "Belum bisa dibandingkan") whose (i) explains the reason. */
  function cmpChip(items, noneLeft) {
    var t = cmpNoteText(items, noneLeft);
    if (!t) return '';
    var key = 'cmp_' + (++cmpHintN);
    DEF[key] = [noneLeft ? 'Belum bisa dibandingkan' : 'Pembanding disesuaikan', t];
    return '<span class="kpi-pending">' + (noneLeft ? 'Belum bisa dibandingkan' : 'Pembanding disesuaikan') + hint(key) + '</span>';
  }

  function stats(d, period) {
    var w = windowOf(d, period);
    // Snapshot platforms (TikTok, Facebook) only know lifetime totals before tracking started; for "Semua waktu"
    // the first tracked day carries those totals so the period really runs from the first upload to today.
    if (isAll(period) && w.cur.length && w.cur[0].cum) {
      var base = Object.assign({}, w.cur[0]);
      ['views', 'watchMin', 'likes', 'comments', 'shares', 'saves'].forEach(function (k) {
        if (isNum(base.cum[k])) base[k] = base.cum[k];
      });
      w = { cur: [base].concat(w.cur.slice(1)), prev: w.prev, start: w.start, end: w.end };
    }
    var first = w.cur[0], last = w.cur[w.cur.length - 1];
    var startFollowers = first ? first.followers - (first.newFollowers || 0) + (first.lostFollowers || 0) : null;
    var vids = videosIn(d, w);
    var prevW = { start: w.prev[0] && w.prev[0].date, end: w.prev.length ? w.prev[w.prev.length - 1].date : null };
    var prevVids = w.prev.length ? videosIn(d, prevW) : [];
    var s = {
      w: w,
      views: sum(w.cur, 'views'), viewsPrev: w.prev.length ? sum(w.prev, 'views') : null,
      wh: sum(w.cur, 'watchMin'), whPrev: w.prev.length ? sum(w.prev, 'watchMin') : null,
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
    // Comparison with the previous period uses only days that have data on both sides (see matched()).
    // xxxCmp = this period's figure over those days, xxxPrev = the previous period's figure over the same days.
    var m = matched(d, period);
    s.m = m;
    var both = m.cur.length && m.prev.length;
    s.viewsCmp = both ? sum(m.cur, 'views') : null; s.viewsPrev = both ? sum(m.prev, 'views') : null;
    s.whCmp = both ? sum(m.cur, 'watchMin') : null; s.whPrev = both ? sum(m.prev, 'watchMin') : null;
    s.erCmp = both ? erOf(m.cur) : null; s.erPrev = both ? erOf(m.prev) : null;
    s.netCmp = both ? netOf(m.cur) : null; s.netPrev = both ? netOf(m.prev) : null;
    s.cmpTrimmed = !!(m.missCur.length || m.missPrev.length);
    return s;
  }
  function change(cur, prev) { return isNum(cur) && isNum(prev) && prev !== 0 ? (cur - prev) / prev * 100 : null; }

  /* Progress score for the selected period vs the period just before it (today vs yesterday, 7 days vs the
     7 days before, a month vs the previous month...). Agreed weights: views 40%, net new followers 40%,
     engagement rate 20%. 100 = same as the previous period. Returns {reason} when it cannot be computed. */
  function progress(d, period) {
    if (isAll(period)) return { reason: 'Skor kemajuan butuh periode pembanding. Rentang ini sudah mencakup semua data sejak unggahan pertama.' };
    var w = windowOf(d, period), m = matched(d, period);
    var vCur = sum(m.cur, 'views'), vPrev = sum(m.prev, 'views');
    if (!m.cur.length || !m.prev.length || !isNum(vCur) || !isNum(vPrev)) {
      var curAny = isNum(sum(w.cur, 'views'));
      if (!curAny && d.platform === 'youtube') return { reason: 'Kebijakan YouTube: data analytics hanya bisa diambil 1–2 hari setelah diunggah.', pendPid: 'youtube' };
      // Keep the row and say why there is no score (e.g. Facebook/TikTok before daily tracking began).
      if (curAny) { var why = cmpNoteText([{ d: d, m: m }], true); if (why) return { reason: why }; }
      return { reason: 'Belum ada data pembanding.', gone: !isToday(period) };
    }
    function ratio(cur, ref) { if (!isNum(cur) || !isNum(ref)) return 1; if (ref <= 0) return cur > 0 ? 1.5 : 1; return Math.min(cur / ref, 3); }
    var rv = ratio(vCur, vPrev), rf = ratio(netOf(m.cur), netOf(m.prev));
    var erC = erOf(m.cur), erP = erOf(m.prev);
    return {
      score: Math.round(100 * (0.4 * rv + 0.4 * rf + 0.2 * ratio(erC, erP))),
      viewsChange: vPrev ? (vCur - vPrev) / vPrev * 100 : null,
      newFollowers: netOf(m.cur),
      erPoints: isNum(erC) && isNum(erP) ? erC - erP : null,
      note: cmpNoteText([{ d: d, m: m }], false)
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
    var links = '<a href="index.html"' + (active === 'dashboard' ? ' aria-current="page"' : '') + '>Homepage</a>' + shown.map(function (id) {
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
  // ---------- AI Insight ----------
  // Written 4 times a day by a scheduled Claude run and kept per day: data/ai/latest.json is the newest run,
  // data/ai/days/YYYY-MM-DD.json the last run of that day, data/ai/index.json lists the stored days.
  var AI_FIRST = '2026-11-25'; // earliest stored AI analysis; older periods show no AI card
  var AI_TIMES = '09.00, 14.00, 19.00, dan 23.59 WIB';
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var aiCache = {};
  function aiGet(path) {
    if (!aiCache[path]) aiCache[path] = getJSON('data/ai/' + path).catch(function () { return null; });
    return aiCache[path];
  }
  function jakartaParts(iso) { var d = new Date(iso); return isNaN(d) ? null : new Date(d.getTime() + 7 * 3600e3); }
  function aiDate(ai) { var j = ai && jakartaParts(ai.generatedAt); return j ? j.toISOString().slice(0, 10) : null; }
  function fmtAiTime(iso) {
    var j = jakartaParts(iso);
    if (!j) return '';
    var hh = j.getUTCHours(), mm = j.getUTCMinutes();
    return HARI[j.getUTCDay()] + ', ' + j.getUTCDate() + ' ' + MONTHS_FULL[j.getUTCMonth()] + ' ' + j.getUTCFullYear() + ' pukul ' + (hh < 10 ? '0' : '') + hh + '.' + (mm < 10 ? '0' : '') + mm + ' WIB';
  }
  /* AI Insight exists for one day or one calendar month (also the running month up to today), not for free ranges.
     Day: the newest run for today, otherwise the last run of that day. Month: the last run of that month. */
  /* A full calendar week: Monday to Sunday. */
  function isWeek(r) { return new Date(r.start + 'T00:00:00Z').getUTCDay() === 1 && r.end === addDays(r.start, 6); }
  function aiKind(period) {
    if (!periodChosen && period === defaultPeriod()) return 'latest';
    var r = periodRange(period);
    if (r.start === r.end) return 'day';
    if (r.start.slice(8) === '01' && r.start.slice(0, 7) === r.end.slice(0, 7) && (r.end === monthEnd(r.start.slice(0, 7)) || r.end === CAL.today)) return 'month';
    if (isWeek(r)) return 'week';
    return null;
  }
  function aiFor(period) {
    var r = periodRange(period), kind = aiKind(period);
    if (kind === 'latest') return aiGet('latest.json');
    if (kind === 'month') return aiGet('months/' + r.start.slice(0, 7) + '.json');
    if (kind === 'week') return aiGet('weeks/' + r.start + '.json');
    if (kind !== 'day') return Promise.resolve(null);
    if (r.end === CAL.today) return aiGet('latest.json').then(function (ai) { return ai && aiDate(ai) === r.end ? ai : aiGet('days/' + r.end + '.json'); });
    return aiGet('days/' + r.end + '.json');
  }
  function aiPart(ai, scope) { return ai && ai[scope] && (ai[scope].analisa || ai[scope].saran || ai[scope].ide) ? ai[scope] : null; }
  function aiNote(ai, period) {
    var r = periodRange(period), kind = aiKind(period);
    var when = '<strong>' + esc(fmtAiTime(ai.generatedAt)) + '</strong>';
    if (kind === 'latest') return 'Analisa AI harian terbaru: ' + when + '.';
    var what = kind === 'month' ? 'Analisa AI bulan ' + MONTHS_FULL[+r.start.slice(5, 7) - 1] + ' ' + r.start.slice(0, 4) + ', terakhir diperbarui ' :
      kind === 'week' ? 'Analisa AI minggu ' + rangeText(r.start, r.end) + ', dibuat ' :
      r.end === CAL.today ? 'Analisa AI terakhir: ' : 'Analisa AI terakhir pada tanggal ini: ';
    return what + when + '.';
  }
  function aiList(title, items) {
    if (!items || !items.length) return '';
    return '<div class="ai-col"><h3>' + esc(title) + '</h3><ul>' + items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
  }
  function aiCard(ai, scope, period) {
    var a = aiPart(ai, scope), kind = aiKind(period), body;
    if (!a && kind && kind !== 'latest' && periodRange(period).end < AI_FIRST) return '';
    if (a) body = '<p class="ai-note">' + aiNote(ai, period) + '</p><div class="ai-grid">' + aiList('Analisa', a.analisa) + aiList('Saran', a.saran) + aiList('Rekomendasi Konten', a.ide) + '</div>';
    else if (!kind) body = '<p class="ai-note">Analisa AI tersedia per hari, per minggu, dan per bulan. Pilih satu tanggal (tanggal awal dan akhir sama), satu minggu (Senin sampai Minggu), atau satu bulan penuh (tanggal 1 sampai akhir bulan) untuk melihatnya.</p>';
    else if (kind === 'week') body = '<p class="ai-note">Belum ada analisa AI untuk minggu ini. Analisa mingguan dibuat setiap Senin pagi (sekitar 09.00 WIB) untuk minggu Senin–Minggu sebelumnya.</p>';
    else body = '<p class="ai-note">Belum ada analisa AI untuk ' + (kind === 'month' ? 'bulan' : 'tanggal') + ' ini. Analisa AI tersimpan sejak 4 Desember 2026 dan dibuat 4 kali sehari (' + AI_TIMES + ').</p>';
    return '<div class="card-title"><h2>AI Insight</h2>' + hint('aiSec') + '</div>' + body;
  }
  /* Placeholder in the page; fillAi() loads the matching report and stores it on data.ai for the PDF. */
  function aiSection() { return '<section class="card ai" id="ai-slot" hidden></section>'; }
  var aiTicket = 0;
  function fillAi(data, scope, period) {
    var t = ++aiTicket;
    data.ai = null;
    if (data.sample) return;
    aiFor(period).then(function (ai) {
      if (t !== aiTicket) return;
      var el = document.getElementById('ai-slot');
      if (!el) return;
      data.ai = ai;
      var html = aiCard(ai, scope, period);
      el.innerHTML = html;
      el.hidden = !html;
    });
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
    if (!o.rows.some(function (r) { return isNum(r.value); })) return '<p class="empty-chart">Belum ada data untuk periode ini.</p>';
    var vals = o.rows.map(function (r) { return r.value || 0; });
    var max = niceMax(Math.max.apply(null, vals.concat([0])));
    if (max < 2) max = 2; // keeps the tick labels distinct (0 · 1 · 2) for tiny values
    var rows = o.rows.map(function (r) {
      var w = isNum(r.value) ? Math.max(0, r.value / max * 100) : 0;
      return '<div class="hbar compact" tabindex="0" data-tip="' + esc(r.name + ': ' + r.label) + '"><span class="name">' + esc(r.name) + '</span>' + (r.trackHtml ? '<div class="track track-note">' + r.trackHtml + '</div></div>' : '<div class="track"><div class="fill" style="width:' + w.toFixed(1) + '%;background:' + r.color + '"></div></div><span class="num">' + esc(r.label) + '</span></div>');
    }).join('');
    return '<div class="chart-row"><div class="axis-y"><span>' + esc(o.yTitle) + '</span></div><div class="chart-body">' + rows +
      '<div class="hbar compact"><span></span><div class="ticks top-rule"><span>0</span><span>' + esc(o.fmt(max / 2)) + '</span><span>' + esc(o.fmt(max)) + '</span></div><span></span></div>' +
      '<div class="axis-x-title">' + esc(o.xTitle) + '</div></div></div>';
  }
  /* Text colour for data labels in a series colour: darkened until it reads at 4.5:1 on white (bright brand reds/blues are too light). */
  function readable(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
    var c = [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); });
    function lum(a) { var f = a.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; }
    for (var k = 0; k < 20 && 1.05 / (lum(c) + 0.05) < 4.5; k++) c = c.map(function (v) { return Math.round(v * 0.9); });
    return '#' + c.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }
  /* Which points get a data label: all of them for short ranges, about ten evenly spaced (plus the last) for long ones. */
  function labelStep(n) { return n <= 14 ? 1 : Math.ceil(n / 10); }
  function showLabel(i, n) { return i === n - 1 || (n - 1 - i) % labelStep(n) === 0; }
  /* Line chart: series [{name,color,values:[number|null]}], dates [str] */
  function lineChart(o) {
    var all = [];
    o.series.forEach(function (s) { s.values.forEach(function (v) { if (isNum(v)) all.push(v); }); });
    var lo = Math.min.apply(null, all.concat(o.zeroBase ? [0] : []));
    var hi = Math.max.apply(null, all.concat([lo + 1]));
    if (!o.zeroBase) { var pad = (hi - lo) * 0.1 || 1; lo -= pad; hi += pad; } else { hi = niceMax(hi * 1.12); lo = Math.min(0, lo); }
    var H = o.height || 200, W = 600, n = o.dates.length;
    function x(i) { return n <= 1 ? W / 2 : i / (n - 1) * W; }
    function y(v) { return (H - 1) - (v - lo) / (hi - lo) * (H - 2); }
    var lines = o.series.map(function (s) {
      var pts = [];
      s.values.forEach(function (v, i) { if (isNum(v)) pts.push(x(i).toFixed(1) + ',' + y(v).toFixed(1)); });
      return '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + s.color + '" stroke-width="2.25" vector-effect="non-scaling-stroke" stroke-linejoin="round"></polyline>';
    }).join('');
    var mid = (hi + lo) / 2;
    // Dots and value labels are HTML on top of the SVG so text is not stretched by preserveAspectRatio="none".
    var marks = o.series.map(function (s, si) {
      return s.values.map(function (v, i) {
        if (!isNum(v)) return '';
        var left = (x(i) / W * 100).toFixed(2) + '%', top = y(v).toFixed(1) + 'px';
        var below = si % 2 === 1;
        var edge = i === 0 ? 'translateX(0)' : i === n - 1 && n > 1 ? 'translateX(-100%)' : 'translateX(-50%)';
        var dot = '<i class="ldot" tabindex="0" data-tip="' + esc((o.series.length > 1 ? s.name + ' · ' : '') + fmtDate(o.dates[i]) + ': ' + o.fmt(v)) + '" style="left:' + left + ';top:' + top + ';background:' + s.color + '"></i>';
        if (!showLabel(i, n)) return dot;
        return dot +
          '<span class="dl" style="left:' + left + ';top:' + top + ';color:' + readable(s.color) + ';transform:' + edge + ' translateY(' + (below ? '6px' : '-130%') + ')">' + esc(o.fmt(v)) + '</span>';
      }).join('');
    }).join('');
    var svg = '<div class="plotwrap" style="height:' + H + 'px"><svg class="plot" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(o.label) + '" style="height:' + H + 'px">' +
      '<line x1="0" y1="1" x2="600" y2="1" stroke="#EEF0F3" vector-effect="non-scaling-stroke"></line>' +
      '<line x1="0" y1="' + (H / 2) + '" x2="600" y2="' + (H / 2) + '" stroke="#EEF0F3" vector-effect="non-scaling-stroke"></line>' +
      '<line x1="0" y1="' + (H - 1) + '" x2="600" y2="' + (H - 1) + '" stroke="#CBD2DB" vector-effect="non-scaling-stroke"></line>' + lines + '</svg>' + marks + '</div>';
    var legend = o.legend ? '<div class="legend indent">' + o.series.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>'; }).join('') + '</div>' : '';
    return '<div class="chart-row"><div class="axis-y"><span>' + esc(o.yTitle) + '</span></div><div class="yticks" style="height:' + H + 'px"><span>' + esc(o.fmt(hi)) + '</span><span>' + esc(o.fmt(mid)) + '</span><span>' + esc(o.fmt(lo)) + '</span></div>' + svg + '</div>' +
      dateTicks(o.dates) + '<div class="axis-x-title indent">Tanggal</div>' + legend;
  }
  /* Label next to 'Per Video' / 'Top Video': says how many videos the period really holds. */
  function topNote(n) {
    var t = !n ? 'belum ada video yang diunggah pada periode ini' : n > 10 ? '10 teratas dari ' + n + ' video yang diunggah pada periode ini' : n + ' video diunggah pada periode ini';
    return ' <span class="top-note">(' + t + ')</span>';
  }
  /* Data a platform's API access never provides: hidden instead of shown as "—". */
  var NOT_PROVIDED = {
    tiktok: ['watchHours', 'watchMin', 'wh', 'fullWatch', 'avgWatchTime', 'fyp', 'profileViews', 'newViewers', 'saves', 'retention'],
    facebook: ['saves'],
    instagram: ['retention']
  };
  function provided(pid, key) { return (NOT_PROVIDED[pid] || []).indexOf(key) < 0; }
  function fmtDur(sec) { if (!isNum(sec)) return '—'; sec = Math.round(sec); var m = Math.floor(sec / 60), r = sec % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  /* Audience retention: x = position in the video (0..duration), y = % of viewers still watching. */
  function retentionChart(o) {
    var pts = o.points, dur = o.duration || 0, H = o.height || 220, W = 600;
    var mx = Math.max.apply(null, pts.map(function (p) { return p[1] * 100; })), top = mx <= 100 ? 100 : niceMax(mx * 1.05);
    function x(r) { return r * W; }
    function y(v) { return (H - 1) - v / top * (H - 2); }
    var line = pts.map(function (p) { return x(p[0]).toFixed(1) + ',' + y(p[1] * 100).toFixed(1); }).join(' ');
    var area = x(pts[0][0]).toFixed(1) + ',' + (H - 1) + ' ' + line + ' ' + x(pts[pts.length - 1][0]).toFixed(1) + ',' + (H - 1);
    var dots = pts.map(function (p, i) {
      if (i % 2 && i !== pts.length - 1) return '';
      return '<i class="ldot ghost" tabindex="0" data-tip="' + esc((dur ? fmtDur(p[0] * dur) + ' · ' : Math.round(p[0] * 100) + '% video · ') + Math.round(p[1] * 100) + '% penonton masih menonton') + '" style="left:' + (p[0] * 100).toFixed(2) + '%;top:' + y(p[1] * 100).toFixed(1) + 'px;background:' + o.color + '"></i>';
    }).join('');
    var g = [top, top / 2].map(function (v) { return '<line x1="0" y1="' + y(v).toFixed(1) + '" x2="600" y2="' + y(v).toFixed(1) + '" stroke="#EEF0F3" vector-effect="non-scaling-stroke"></line>'; }).join('');
    var svg = '<div class="plotwrap" style="height:' + H + 'px"><svg class="plot" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(o.label) + '" style="height:' + H + 'px">' + g +
      '<line x1="0" y1="' + (H - 1) + '" x2="600" y2="' + (H - 1) + '" stroke="#CBD2DB" vector-effect="non-scaling-stroke"></line>' +
      '<polygon points="' + area + '" fill="' + o.color + '" fill-opacity=".12"></polygon>' +
      '<polyline points="' + line + '" fill="none" stroke="' + o.color + '" stroke-width="2.25" vector-effect="non-scaling-stroke" stroke-linejoin="round"></polyline></svg>' + dots + '</div>';
    var tk = dur ? [0, dur / 2, dur].map(fmtDur) : ['0%', '50%', '100%'];
    return '<div class="chart-row"><div class="axis-y"><span>% penonton</span></div><div class="yticks" style="height:' + H + 'px"><span>' + Math.round(top) + '%</span><span>' + Math.round(top / 2) + '%</span><span>0%</span></div>' + svg + '</div>' +
      '<div class="ticks indent"><span>' + tk[0] + '</span><span>' + tk[1] + '</span><span>' + tk[2] + '</span></div><div class="axis-x-title indent">Posisi dalam video</div>';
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
    var n = o.values.length;
    var bars = o.values.map(function (v, i) {
      var h = isNum(v) ? Math.max(0.5, v / max * 88) : 0;
      var lab = isNum(v) && showLabel(i, n) ? '<span class="dl-bar">' + esc(o.fmt(v)) + '</span>' : '';
      return '<div class="bw" tabindex="0" data-tip="' + esc(fmtDate(o.dates[i]) + ': ' + (isNum(v) ? int(v) : 'belum ada data')) + '">' + lab + '<div class="b" style="height:' + h.toFixed(1) + '%;background:' + o.color + '"></div></div>';
    }).join('');
    return '<div class="chart-row"><div class="axis-y"><span>' + esc(o.yTitle) + '</span></div><div class="yticks" style="height:' + H + 'px"><span>' + esc(o.fmt(max)) + '</span><span>' + esc(o.fmt(max / 2)) + '</span><span>0</span></div><div class="vbars plot" style="height:' + H + 'px;gap:' + (o.values.length > 60 ? 1 : 3) + 'px">' + bars + '</div></div>' +
      dateTicks(o.dates) + '<div class="axis-x-title indent">Tanggal</div>';
  }
  /* Column chart per video: items [{label,value,text}] */
  function columnChart(o) {
    var max = Math.max.apply(null, o.items.map(function (i) { return i.value || 0; }).concat([0])) || 1;
    var cols = o.items.map(function (it) {
      var h = isNum(it.value) ? Math.max(1, it.value / max * 82) : 0;
      return '<div class="col" tabindex="0" data-tip="' + esc(it.label + ': ' + it.text) + '"><span>' + esc(it.text) + '</span><div style="height:' + h.toFixed(1) + '%;background:' + o.color + '"></div></div>';
    }).join('');
    var xl = o.items.map(function (it) { return '<span title="' + esc(it.label) + '">' + esc(it.label) + '</span>'; }).join('');
    return '<div class="colchart"><div class="inner"><div class="axis-y" style="height:150px"><span>' + esc(o.yTitle) + '</span></div><div style="flex:1;display:flex;flex-direction:column;gap:8px;min-width:0"><div class="area">' + cols + '</div><div class="xl">' + xl + '</div><div class="axis-x-title">Judul Video</div></div></div></div>';
  }

  var ICON = {
    tiktok: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
    youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
    facebook: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z',
    instagram: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077'
  };
  /* Header banner pieces: platform logo tile, "live" chip and stat chips. */
  function platIcon(id) { return ICON[id] ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="' + ICON[id] + '"/></svg>' : ''; }
  /* Data health: a platform whose data has not come in for 2+ hours (fetch runs every 30 minutes), a fetch error,
     or a Facebook token that expires within 30 days. Each item: { id, level: 'bad'|'warn', text }. */
  function health(meta, raw, shown) {
    var out = [], now = Date.now(), errs = meta.errors || {};
    shown.forEach(function (id) {
      var d = raw[id], name = PLAT[id].name, t = d && Date.parse(d.updated);
      var age = isNaN(t) ? null : (now - t) / 3600e3;
      if (age != null && age >= 2) out.push({ id: id, level: 'bad', text: 'Data ' + name + ' terakhir masuk ' + agoText(age) + '. Akses ' + name + ' perlu dicek.' });
      else if (errs[id]) out.push({ id: id, level: 'warn', text: 'Data ' + name + ' gagal diperbarui pada pengambilan terakhir; yang tampil adalah data sebelumnya.' });
      var a = d && d.access;
      [a && a.tokenExpires, a && a.dataAccessExpires].forEach(function (x) {
        var e = x && Date.parse(x);
        if (!e || isNaN(e)) return;
        var days = Math.floor((e - now) / 864e5);
        if (days <= 30 && !out.some(function (o) { return o.id === id && o.exp; })) out.push({ id: id, level: days <= 7 ? 'bad' : 'warn', exp: true, text: days < 0 ? 'Akses data ' + name + ' sudah habis. Perlu diperbarui.' : 'Akses data ' + name + ' habis dalam ' + days + ' hari (' + fmtDate(new Date(e).toISOString().slice(0, 10)) + '). Perlu diperbarui sebelum tanggal itu.' });
      });
    });
    return out;
  }
  function agoText(h) { return h < 48 ? Math.floor(h) + ' jam lalu' : Math.floor(h / 24) + ' hari lalu'; }
  function healthChips(data, ids) {
    var h = (data.health || []).filter(function (x) { return !ids || ids.indexOf(x.id) >= 0; }).map(function (x) {
      return '<span class="health ' + (x.level === 'bad' ? 'bad' : 'warn') + '" role="status"><b aria-hidden="true">!</b>' + esc(x.text) + '</span>';
    }).join('');
    return h ? '<div class="health-row">' + h + '</div>' : '';
  }
  function liveChip(updated) {
    return '<span class="live-chip"><i aria-hidden="true"></i>Data otomatis' + (updated ? ' · diperbarui ' + esc(fmtUpdated(updated)) : '') + '</span>';
  }
  function statChips(items) {
    var h = items.filter(function (x) { return x[1] && x[1] !== '—'; }).map(function (x) { return '<span class="chip"><span class="chip-v">' + esc(x[1]) + '</span><span class="chip-l">' + esc(x[0]) + '</span></span>'; }).join('');
    return h ? '<div class="banner-stats">' + h + '</div>' : '';
  }
  /* Buttons that open each platform's own profile in a new tab (brand logo + account name). */
  function socialLinks(ids) {
    var short = (ids || []).length > 1; // Homepage: logo + platform name so all fit beside the period
    var items = (ids || []).filter(function (id) { return PLAT[id] && PLAT[id].url; }).map(function (id) {
      var p = PLAT[id];
      return '<a class="social-btn" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer" style="--brand:' + esc(p.linkBg) + '" aria-label="Buka ' + esc(p.name) + ' ' + esc(p.linkName) + ' (tab baru)">' +
        '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="' + ICON[id] + '"/></svg>' +
        (short ? '<span class="sb-name">' + esc(p.name) + '</span>' : '<span class="sb-text"><span class="sb-plat">' + esc(p.name) + '</span><span class="sb-name">' + esc(p.linkName) + '</span></span>') +
        '<svg class="sb-arrow" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M7 17L17 7M9 7h8v8"/></svg></a>';
    });
    return items.length ? '<div class="socials"><span class="socials-label">Kunjungi akun kami</span><div class="socials-row">' + items.join('') + '</div></div>' : '';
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
      var bar = '';
      if (hasFilters) {
        bar = '<div class="filter-bar">' + o.cols.filter(function (c) { return c.filter; }).map(function (c) {
          var v = st.f[c.key] || '', fid = 'f-' + (el.id || 't') + '-' + c.key, ctl;
          if (c.filter.type === 'search') ctl = '<input type="search" id="' + fid + '" class="filter" data-f="' + c.key + '" placeholder="Cari judul…" value="' + esc(v) + '">';
          else {
            var opts = c.filter.type === 'date' ? [['all', 'Semua'], ['7', '7 hari terakhir'], ['14', '14 hari terakhir'], ['30', '30 hari terakhir']] : [['all', 'Semua']].concat(c.filter.options);
            ctl = '<select id="' + fid + '" class="filter" data-f="' + c.key + '">' + opts.map(function (p) { return '<option value="' + esc(p[0]) + '"' + (p[0] === (v || 'all') ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select>';
          }
          return '<div class="fld' + (c.filter.type === 'search' ? ' grow' : '') + '"><label for="' + fid + '">' + esc(c.label) + '</label>' + ctl + '</div>';
        }).join('') + '</div>';
      }
      var body = rows.map(function (r, i) {
        return '<tr>' + o.cols.map(function (c) {
          var cls = c.cls || (c.num ? 'num' : '');
          var v = c.render ? c.render(r, i) : esc(r[c.key]);
          return '<td class="' + cls + '"' + (c.ml ? ' data-l="' + esc(c.ml) + '"' : '') + '>' + v + '</td>';
        }).join('') + '</tr>';
      }).join('');
      var focus = document.activeElement && document.activeElement.getAttribute('data-f');
      var caret = focus && document.activeElement.selectionStart;
      el.innerHTML = bar + '<div class="table-scroll"><table class="data" style="min-width:' + (o.minWidth || 760) + 'px"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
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
  // Only real web links become clickable (guards against odd values such as javascript: URLs in API data).
  function thumbBox(v, big) {
    var pid = v.pid && PLAT[v.pid] ? v.pid : null;
    var ph = '<span class="vthumb ph" style="--brand:' + (pid ? PLAT[pid].linkBg || PLAT[pid].color : '#5B6472') + '">' + (pid && ICON[pid] ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="' + ICON[pid] + '"/></svg>' : '') + '</span>';
    if (!v.thumb) return ph;
    return '<span class="vthumb' + (big ? ' big' : '') + '" data-ph="1" style="--brand:' + (pid ? PLAT[pid].linkBg || PLAT[pid].color : '#5B6472') + '"><img src="' + esc(v.thumb) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>';
  }
  function videoLink(v) {
    var inner = thumbBox(v) + '<span class="vtitle">' + esc(v.title) + '</span>';
    return /^https:\/\//i.test(v.url || '') ? '<a class="vlink" href="' + esc(v.url) + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>' : '<span class="vlink">' + inner + '</span>';
  }
  /* Broken thumbnails fall back to the platform tile (no inline handlers because of the CSP). */
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.parentNode && t.parentNode.classList.contains('vthumb')) { t.parentNode.classList.add('ph', 'broken'); t.remove(); }
  }, true);

  /* Highlight card: the period's most viewed video. */
  function heroVideo(vids, period) {
    var best = (vids || []).filter(function (v) { return isNum(v.views); }).sort(function (a, b) { return b.views - a.views; })[0];
    if (!best) return '';
    var p = PLAT[best.pid] || {};
    var link = /^https:\/\//i.test(best.url || '') ? best.url : null;
    var stats = [['view sejak diunggah', compact(best.views)], ['like', compact(best.likes)], ['komentar', compact(best.comments)], ['engagement', pct(best.er)]]
      .filter(function (x) { return x[1] !== '—'; })
      .map(function (x, i) { return '<span class="hero-stat' + (i === 0 ? ' main' : '') + '"><span class="num">' + esc(x[1]) + '</span><span class="lab">' + x[0] + '</span></span>'; }).join('');
    var thumb = thumbBox(best, true);
    return '<section class="card hero">' +
      (link ? '<a class="hero-media" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer" aria-label="Tonton ' + esc(best.title) + ' di ' + esc(p.name || '') + ' (tab baru)">' + thumb + '<span class="play" aria-hidden="true"></span></a>' : '<span class="hero-media">' + thumb + '</span>') +
      '<div class="hero-body"><span class="kicker">Video terbaik · ' + esc(periodLabel(period)) + '</span>' +
      '<h2 class="hero-title">' + (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + esc(best.title) + '</a>' : esc(best.title)) + '</h2>' +
      '<span class="hero-meta"><span class="dot" style="background:' + (p.color || '#5B6472') + '"></span>' + esc(p.name || '') + ' · diunggah ' + esc(fmtDate(best.published)) + '</span>' +
      '<div class="hero-stats">' + stats + '</div></div></section>';
  }
  /* Sparkline: tiny trend line for KPI tiles. */
  function spark(values, color, label) {
    var pts = values.map(function (v, i) { return isNum(v) ? [i, v] : null; }).filter(Boolean);
    if (pts.length < 2) return '';
    var lo = Math.min.apply(null, pts.map(function (p) { return p[1]; })), hi = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
    if (hi === lo) { hi += 1; lo -= 1; }
    var W = 100, H = 28, n = values.length - 1 || 1;
    var xy = pts.map(function (p) { return (p[0] / n * W).toFixed(1) + ',' + (H - 2 - (p[1] - lo) / (hi - lo) * (H - 4)).toFixed(1); });
    var last = xy[xy.length - 1].split(',');
    return '<span class="spark" role="img" aria-label="' + esc(label) + '"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><polyline points="' + xy.join(' ') + '" fill="none" stroke="' + (color || 'currentColor') + '" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg><i style="left:' + last[0] + '%;top:' + (last[1] / H * 100).toFixed(1) + '%;background:' + (color || 'currentColor') + '"></i></span>';
  }
  /* The 7 days ending at the period end, for sparklines. */
  function sparkDates(period) { var e = periodRange(period).end; return datesBetween(addDays(e, -6), e); }
  function sparkLabel(name, dates) { return 'Tren ' + name + ' ' + fmtDate(dates[0], false) + ' sampai ' + fmtDate(dates[dates.length - 1], false); }

  /* KPI numbers count up from 0 when the page is drawn. */
  function countUp(root) {
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }
    if (reduce || !window.requestAnimationFrame) return;
    Array.prototype.forEach.call((root || document).querySelectorAll('.kpi .val, .hero-stat .num'), function (el) {
      var txt = el.textContent, m = /\d[\d.]*(,\d+)?/.exec(txt);
      if (!m) return;
      var raw = m[0], decs = m[1] ? m[1].length - 1 : 0, target = parseFloat(raw.replace(/\./g, '').replace(',', '.'));
      if (!isFinite(target) || target === 0) return;
      var pre = txt.slice(0, m.index), post = txt.slice(m.index + raw.length), t0 = null, D = 700;
      function fmt(v) { return v.toLocaleString('id-ID', { minimumFractionDigits: decs, maximumFractionDigits: decs, useGrouping: true }); }
      function step(t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
        el.textContent = k < 1 ? pre + fmt(target * e) + post : txt;
        if (k < 1) requestAnimationFrame(step);
      }
      el.textContent = pre + fmt(0) + post;
      requestAnimationFrame(step);
    });
  }

  /* Tooltips for chart points and bars: hover with a mouse, tap on a phone, focus with the keyboard. */
  function setupTips() {
    var tip = document.createElement('div');
    tip.className = 'chart-tip'; tip.hidden = true; tip.setAttribute('role', 'status');
    document.body.appendChild(tip);
    var cur = null;
    function show(el) {
      cur = el; tip.textContent = el.getAttribute('data-tip'); tip.hidden = false;
      var r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      var x = Math.min(window.innerWidth - tw - 8, Math.max(8, r.left + r.width / 2 - tw / 2));
      var y = r.top - th - 8; if (y < 8) y = r.bottom + 8;
      tip.style.left = (x + window.scrollX) + 'px'; tip.style.top = (y + window.scrollY) + 'px';
    }
    function hide() { cur = null; tip.hidden = true; }
    document.addEventListener('mouseover', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) show(t); else if (cur && !(e.target.closest && e.target.closest('.plotwrap'))) hide(); });
    document.addEventListener('focusin', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) show(t); });
    document.addEventListener('focusout', hide);
    document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) show(t); else if (!(e.target.closest && e.target.closest('.plotwrap'))) hide(); });
    window.addEventListener('scroll', function () { if (cur) hide(); }, { passive: true });
    /* Line charts: anywhere over the plot shows the nearest point, so users don't have to hit the small dot. */
    var lit = null;
    function nearest(e) {
      var w = e.target.closest && e.target.closest('.plotwrap');
      if (!w) return null;
      var best = null, bd = Infinity;
      Array.prototype.forEach.call(w.querySelectorAll('.ldot'), function (d) {
        var r = d.getBoundingClientRect(), dx = r.left + r.width / 2 - e.clientX, dy = r.top + r.height / 2 - e.clientY;
        var dist = dx * dx * 4 + dy * dy;
        if (dist < bd) { bd = dist; best = d; }
      });
      return best;
    }
    function light(d) { if (lit && lit !== d) lit.classList.remove('on'); lit = d; if (d) { d.classList.add('on'); show(d); } }
    document.addEventListener('mousemove', function (e) { var d = nearest(e); if (d) light(d); else if (lit) { lit.classList.remove('on'); lit = null; } });
    document.addEventListener('click', function (e) { var d = nearest(e); if (d) light(d); }, true);
  }
  setupTips();

  /* Auto-update: GitHub Pages lets browsers keep a page for up to 10 minutes. Open pages check version.txt
     (never cached) and reload once when a newer version of the site has been published. */
  (function autoUpdate() {
    var m = document.querySelector('meta[name="bafak-build"]'), mine = m && m.content;
    if (!mine || mine === 'build-dev' || !window.fetch) return;
    function check() {
      fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (v) {
        v = v.trim();
        if (!/^build-[0-9a-f]{7}$/.test(v) || v === mine) return;
        var key = 'bafak-reloaded-' + v;
        try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (e) { /* ignore */ }
        location.reload();
      }).catch(function () { /* offline: try again later */ });
    }
    check();
    setInterval(check, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  })();

  window.BAFAK = {
    DEF: DEF, PLAT: PLAT, ORDER: ORDER,
    esc: esc, isNum: isNum, int: int, dec: dec, compact: compact, pct: pct, signed: signed,
    fmtDate: fmtDate, fmtDay: fmtDay, rangeText: rangeText, fmtUpdated: fmtUpdated, daysBetween: daysBetween, deltaClass: deltaClass,
    load: load, getPeriod: getPeriod, periodRange: periodRange, prevWord: prevWord, datesBetween: datesBetween, periodSelect: periodSelect, mins: mins, socialLinks: socialLinks, bindPeriod: bindPeriod,
    isAll: isAll, isDay: isDay, isToday: isToday, chartPeriod: chartPeriod, periodName: periodName, prevName: prevName, periodLabel: periodLabel, CAL: CAL, addDays: addDays,
    windowOf: windowOf, matched: matched, cmpNoteText: cmpNoteText, cmpChip: cmpChip, stats: stats, sum: sum, erOf: erOf, median: median, change: change, progress: progress,
    hint: hint, pendingDays: pendingDays, pendingChip: pendingChip, pendingNote: pendingNote, naChip: naChip, videoPending: videoPending, setupHints: setupHints, aiSection: aiSection, aiGet: aiGet, aiList: aiList, fillAi: fillAi, aiKind: aiKind, aiPart: aiPart, aiNote: aiNote, fmtAiTime: fmtAiTime, header: header, footer: footer, sampleBanner: sampleBanner, analysisBox: analysisBox,
    hbarChart: hbarChart, lineChart: lineChart, retentionChart: retentionChart, topNote: topNote, provided: provided, fmtDur: fmtDur, dailyBars: dailyBars, columnChart: columnChart, niceMax: niceMax,
    table: table, shortTitle: shortTitle, videoLink: videoLink, thumbBox: thumbBox, spark: spark, sparkDates: sparkDates, sparkLabel: sparkLabel, countUp: countUp, platIcon: platIcon, liveChip: liveChip, healthChips: healthChips, statChips: statChips, heroVideo: heroVideo
  };
})();
