/* Detailed report for the "Download PDF" button: analysis + recommendations, built from the same data as the page.
   window.BAFAK_REPORT.download(data, ids, period, scope) renders the report into #report and opens the print dialog,
   where the browser saves it as PDF. The AI Insight written by the scheduled Claude run (data/ai/) is added at the end. */
(function () {
  'use strict';
  var B = window.BAFAK;
  var esc = B.esc;
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  var periodLabel = B.periodLabel, prevName = B.prevName;
  function chgTxt(cur, prev) {
    var c = B.change(cur, prev);
    if (!B.isNum(c)) return '';
    return Math.abs(c) < 0.05 ? 'tidak berubah' : (c > 0 ? 'naik ' : 'turun ') + B.dec(Math.abs(c), 1) + '%';
  }
  function perK(n, views) { return B.isNum(n) && views ? n / views * 1000 : null; }
  function words(t) {
    return String(t || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 4 && ['indonesia', 'ternyata', 'kenapa', 'punya'].indexOf(w) < 0; }).slice(0, 10);
  }
  /* Same video on two platforms: most meaningful words of the shorter title appear in the other. */
  function sameVideo(a, b) {
    var wa = words(a), wb = words(b);
    if (!wa.length || !wb.length) return false;
    var short = wa.length <= wb.length ? wa : wb, long = short === wa ? wb : wa;
    var hit = short.filter(function (w) { return long.indexOf(w) >= 0; }).length;
    return hit >= Math.max(1, Math.ceil(short.length * 0.5));
  }
  function t(v, n) { return esc(B.shortTitle(v.title, n || 70)); }
  function weekday(s) { return new Date(s + 'T00:00:00Z').getUTCDay(); }

  /* Everything we can say about one platform in one period. */
  function facts(data, id, period) {
    var d = data.platforms[id], P = B.PLAT[id], s = B.stats(d, period), w = s.w;
    var f = { id: id, name: P.name, fw: P.followerWord.toLowerCase(), s: s, d: d, period: period };
    var vids = s.videos.filter(function (v) { return B.isNum(v.views); }).slice().sort(function (a, b) { return b.views - a.views; });
    f.vids = vids;
    f.top = vids.slice(0, 3);
    f.bottom = vids.filter(function (v) { return B.daysBetween(v.published, w.end) >= 2; }).slice(-3).reverse();
    f.medianViews = B.median(vids.map(function (v) { return v.views; }));
    var allVids = (d.videos || []).filter(function (v) { return v.published <= w.end; });
    var lastUp = allVids.map(function (v) { return v.published; }).sort().pop();
    f.daysSinceUpload = lastUp ? B.daysBetween(lastUp, B.CAL.today) : null;
    var dates = s.videos.map(function (v) { return v.published; }).sort();
    var gaps = [];
    for (var i = 1; i < dates.length; i++) gaps.push(B.daysBetween(dates[i - 1], dates[i]));
    f.avgGap = gaps.length ? gaps.reduce(function (a, b) { return a + b; }, 0) / gaps.length : null;
    // Daily trend
    var days = w.cur.filter(function (r) { return B.isNum(r.views); });
    f.dayCount = days.length;
    if (days.length >= 3) {
      var sorted = days.slice().sort(function (a, b) { return b.views - a.views; });
      f.bestDay = sorted[0]; f.worstDay = sorted[sorted.length - 1];
      f.avgPerDay = B.sum(days, 'views') / days.length;
      var half = Math.floor(days.length / 2);
      f.trend = B.change(B.sum(days.slice(half), 'views') / (days.length - half), B.sum(days.slice(0, half), 'views') / half);
    }
    // Interaction per 1.000 view
    f.likesK = perK(B.sum(w.cur, 'likes'), s.views);
    f.commentsK = perK(B.sum(w.cur, 'comments'), s.views);
    f.sharesK = perK(B.sum(w.cur, 'shares'), s.views);
    f.followK = perK(s.net, s.views);
    // Weekday that works best (needs enough videos)
    if (vids.length >= 5) {
      var byDay = {};
      vids.forEach(function (v) { var k = weekday(v.published); (byDay[k] = byDay[k] || []).push(v.views); });
      var best = Object.keys(byDay).filter(function (k) { return byDay[k].length >= 2; }).map(function (k) { return { k: +k, m: B.median(byDay[k]), n: byDay[k].length }; }).sort(function (a, b) { return b.m - a.m; })[0];
      if (best) f.bestWeekday = best;
    }
    // Content types (Shorts vs Video, Reels vs Video)
    var kinds = {};
    vids.forEach(function (v) { if (v.kind) (kinds[v.kind] = kinds[v.kind] || []).push(v.views); });
    f.kinds = Object.keys(kinds).map(function (k) { return { kind: k, n: kinds[k].length, median: B.median(kinds[k]) }; });
    // Platform-specific signals
    f.avgPct = wavg(vids, 'avgPct');
    f.avgWatch = wavg(vids, 'avgWatchTime');
    var feed = B.sum(w.cur, 'shortsFeedViews');
    f.shortsFeed = B.isNum(feed) && s.views ? feed / s.views * 100 : null;
    return f;
  }
  function wavg(vids, k) {
    var xs = vids.filter(function (v) { return B.isNum(v[k]) && v.views; });
    var wsum = xs.reduce(function (a, v) { return a + v.views; }, 0);
    return wsum ? xs.reduce(function (a, v) { return a + v[k] * v.views; }, 0) / wsum : null;
  }

  function vidLine(v) {
    return '"' + t(v) + '" (' + esc(B.fmtDate(v.published)) + '): ' + B.compact(v.views) + ' view' + (B.isNum(v.er) ? ', engagement ' + B.pct(v.er) : '');
  }

  /* Narrative analysis for one platform. */
  function analysisParas(f, period) {
    var s = f.s, out = [], isAll = B.isAll(period), cmp = prevName(period);
    var first = f.d.daily.length ? f.d.daily[0].date : null;
    var sum = B.isNum(s.views) ? 'Pada periode ini ' + f.name + ' mencatat <strong>' + B.compact(s.views) + ' view</strong>' :
      (f.id === 'youtube' ? 'View harian ' + f.name + ' untuk periode ini belum masuk (kebijakan YouTube: data analytics hanya bisa diambil 1–2 hari setelah diunggah)' : '');
    if (!isAll && B.isNum(s.viewsPrev)) sum += ', ' + chgTxt(s.viewsCmp, s.viewsPrev) + ' dibanding ' + cmp + ' (' + B.compact(s.viewsPrev) + ' → ' + B.compact(s.viewsCmp) + (s.cmpTrimmed ? ', hanya hari yang datanya ada di kedua periode' : '') + ')';
    if (B.isNum(s.wh)) sum += ', dengan ' + B.int(s.wh) + ' menit tonton';
    sum += (sum ? '. ' : '') + 'Jumlah ' + f.fw + ' saat ini ' + B.int(s.followers) + (B.isNum(s.net) ? ' (' + B.signed(s.net, B.int) + ' bersih pada periode ini' + (!isAll && B.isNum(s.netPrev) ? ', ' + cmp + ' ' + B.signed(s.netPrev, B.int) + (s.cmpTrimmed && s.netCmp !== s.net ? ' vs ' + B.signed(s.netCmp, B.int) + ' pada hari yang sama-sama ada datanya' : '') : '') + ')' : '') + '.';
    if (B.isNum(s.er)) sum += ' Engagement rate ' + B.pct(s.er) + (!isAll && B.isNum(s.erPrev) ? ' (' + cmp + ' ' + B.pct(s.erPrev) + (s.cmpTrimmed && Math.abs(s.erCmp - s.er) >= 0.05 ? '; pada hari yang sama-sama ada datanya, periode ini ' + B.pct(s.erCmp) : '') + ')' : '') + '.';
    var why = isAll || (!B.isNum(s.views) && f.id !== 'youtube') ? '' : B.cmpNoteText([{ d: f.d, m: s.m }], !B.isNum(s.viewsPrev));
    if (why) sum += ' ' + esc(why);
    out.push(['Kinerja umum', sum]);

    if (f.bestDay) {
      var t = 'Rata-rata ' + B.compact(f.avgPerDay) + ' view per hari. Hari terbaik ' + esc(B.fmtDay(f.bestDay.date)) + ' (' + B.compact(f.bestDay.views) + ' view), terendah ' + esc(B.fmtDay(f.worstDay.date)) + ' (' + B.compact(f.worstDay.views) + ' view).';
      if (B.isNum(f.trend)) t += ' Paruh kedua periode ' + (Math.abs(f.trend) < 5 ? 'relatif stabil dibanding paruh pertama' : (f.trend > 0 ? 'lebih kuat ' : 'lebih lemah ') + B.dec(Math.abs(f.trend), 0) + '% dibanding paruh pertama') + '.';
      out.push(['Tren view harian', t]);
    }

    if (f.vids.length) {
      var c = B.int(f.vids.length) + ' video diunggah pada periode ini, dengan median ' + B.compact(f.medianViews) + ' view per video. Video teratas: ' + f.top.map(vidLine).join('; ') + '.';
      if (f.top[0] && f.medianViews >= 10) c += ' Video terbaik meraih ' + B.dec(f.top[0].views / f.medianViews, 1) + ' kali median.';
      if (f.bottom.length && f.vids.length >= 6) c += ' Yang paling lemah: ' + f.bottom.map(vidLine).join('; ') + '.';
      if (f.kinds.length > 1) c += ' Berdasarkan jenis: ' + f.kinds.map(function (k) { return k.kind + ' ' + k.n + ' video, median ' + B.compact(k.median) + ' view'; }).join('; ') + '.';
      out.push(['Konten', c]);
    } else {
      out.push(['Konten', 'Tidak ada video baru yang diunggah pada periode ini.']);
    }

    var e = [];
    if (B.isNum(f.likesK)) e.push(B.dec(f.likesK, 1) + ' like');
    if (B.isNum(f.commentsK)) e.push(B.dec(f.commentsK, 1) + ' komentar');
    if (B.isNum(f.sharesK)) e.push(B.dec(f.sharesK, 1) + ' share');
    if (e.length) out.push(['Interaksi', 'Setiap 1.000 view menghasilkan ' + e.join(', ') + '.' + (B.isNum(f.followK) ? ' Konversi menjadi ' + f.fw + ': ' + B.dec(f.followK, 1) + ' per 1.000 view.' : '')]);

    var r = [];
    if (B.isNum(f.avgGap)) r.push('rata-rata jarak antarunggahan ' + B.dec(f.avgGap, 1) + ' hari');
    if (B.isNum(f.daysSinceUpload)) r.push('unggahan terakhir ' + (f.daysSinceUpload === 0 ? 'hari ini' : f.daysSinceUpload + ' hari lalu'));
    if (f.bestWeekday) r.push('video yang tayang hari ' + HARI[f.bestWeekday.k] + ' paling kuat (median ' + B.compact(f.bestWeekday.m) + ' view dari ' + f.bestWeekday.n + ' video)');
    if (r.length) out.push(['Ritme unggah', r.join('; ').replace(/^./, function (ch) { return ch.toUpperCase(); }) + '.']);

    var x = [];
    if (B.isNum(f.avgPct)) x.push('rata-rata ' + B.pct(f.avgPct, 0) + ' durasi video ditonton');
    if (B.isNum(f.avgWatch)) x.push('rata-rata waktu tonton ' + B.dec(f.avgWatch, 1) + ' detik');
    if (B.isNum(f.shortsFeed)) x.push(B.pct(f.shortsFeed, 0) + ' view berasal dari feed Shorts');
    if (x.length) out.push(['Retensi & distribusi', x.join('; ').replace(/^./, function (ch) { return ch.toUpperCase(); }) + '.']);
    return out;
  }

  /* Recommendations for one platform: [title, why + what to do]. */
  function recommendations(f, data) {
    var rec = [], fw = f.fw;
    if (B.isNum(f.daysSinceUpload) && f.daysSinceUpload >= 3) rec.push(['Kembalikan ritme unggah', 'Sudah ' + f.daysSinceUpload + ' hari tanpa unggahan baru. Algoritma ' + f.name + ' memberi jangkauan lebih besar ke akun yang aktif, jadi targetkan minimal satu video setiap 1–2 hari.']);
    else if (B.isNum(f.avgGap) && f.avgGap > 2) rec.push(['Rapatkan jadwal unggah', 'Jarak antarunggahan rata-rata ' + B.dec(f.avgGap, 1) + ' hari. Coba naikkan ke satu video per hari selama 2 minggu, lalu bandingkan view per hari dengan periode ini.']);
    if (f.top[0] && f.medianViews >= 10 && f.top[0].views >= 1.5 * f.medianViews) rec.push(['Buat lanjutan dari video terbaik', '"' + t(f.top[0]) + '" meraih ' + B.dec(f.top[0].views / f.medianViews, 1) + ' kali median. Buat 2–3 video lanjutan dengan topik, format pembuka, dan gaya judul yang mirip (misalnya seri "Fakta unik Indonesia" bagian 2, 3).']);
    // Cross-posting: strong videos on other platforms that do not exist here yet
    var mine = f.d.videos || [];
    var missing = [];
    data.shown.forEach(function (oid) {
      if (oid === f.id) return;
      var theirs = (data.platforms[oid].videos || []).filter(function (v) { return B.isNum(v.views); });
      var med = B.median(theirs.map(function (v) { return v.views; }));
      theirs.slice().sort(function (a, b) { return b.views - a.views; }).slice(0, 5).forEach(function (v) {
        if (missing.length >= 3 || !med || v.views < 1.3 * med) return;
        if (!mine.some(function (m) { return sameVideo(m.title, v.title); })) missing.push('"' + t(v) + '" (' + B.compact(v.views) + ' view di ' + B.PLAT[oid].name + ')');
      });
    });
    if (missing.length) rec.push(['Unggah ulang konten yang terbukti berhasil', 'Video ini kuat di platform lain tapi belum ada di ' + f.name + ': ' + missing.join('; ') + '. Sesuaikan durasi dan teks layar dengan gaya ' + f.name + '.']);
    if (B.isNum(f.avgPct) && f.avgPct < 70) rec.push(['Perkuat 2 detik pertama', 'Penonton rata-rata hanya menonton ' + B.pct(f.avgPct, 0) + ' durasi video. Buka langsung dengan pertanyaan atau fakta paling mengejutkan, potong intro, dan pakai teks besar di layar sejak detik pertama.']);
    if (B.isNum(f.avgWatch) && f.avgWatch < 6) rec.push(['Tahan penonton lebih lama', 'Rata-rata waktu tonton ' + B.dec(f.avgWatch, 1) + ' detik. Taruh "hook" di awal, jaga tempo cepat, dan simpan jawaban faktanya di akhir agar penonton bertahan.']);
    if (B.isNum(f.commentsK) && f.commentsK < 5) rec.push(['Pancing komentar', 'Hanya ' + B.dec(f.commentsK, 1) + ' komentar per 1.000 view. Tutup video dengan pertanyaan yang mudah dijawab ("Kamu tim yang mana?", "Daerahmu punya fakta unik apa?") dan balas komentar di jam pertama.']);
    if (B.isNum(f.sharesK) && f.sharesK < 3) rec.push(['Buat konten yang ingin dibagikan', B.dec(f.sharesK, 1) + ' share per 1.000 view. Fakta yang membuat orang berkata "masa sih?" paling sering dibagikan; tambahkan ajakan "kirim ke teman yang belum tahu".']);
    if (B.isNum(f.followK) && f.followK < 2 && f.s.views) rec.push(['Ubah penonton jadi ' + fw, 'Konversi ' + B.dec(f.followK, 1) + ' ' + fw + ' per 1.000 view. Jadikan konten sebagai seri bernomor, ajak ' + (f.id === 'youtube' ? 'subscribe' : 'follow') + ' agar tidak ketinggalan bagian berikutnya, dan sematkan komentar yang mengarahkan ke video lain.']);
    if (f.bestWeekday) rec.push(['Jadwalkan video unggulan di hari ' + HARI[f.bestWeekday.k], 'Video yang tayang hari ' + HARI[f.bestWeekday.k] + ' punya median view tertinggi. Simpan topik terkuat untuk hari itu dan ujikan jam unggah yang sama selama 2 minggu.']);
    if (f.kinds.length > 1) {
      var k = f.kinds.slice().sort(function (a, b) { return b.median - a.median; });
      if (k[0].median >= 2 * (k[1].median || 0)) rec.push(['Fokus ke format ' + k[0].kind, k[0].kind + ' meraih median ' + B.compact(k[0].median) + ' view, jauh di atas ' + k[1].kind + ' (' + B.compact(k[1].median) + '). Alokasikan sebagian besar produksi ke ' + k[0].kind + '.']);
    }
    if (B.isNum(f.shortsFeed) && f.shortsFeed >= 50) rec.push(['Manfaatkan feed Shorts', B.pct(f.shortsFeed, 0) + ' view datang dari feed Shorts. Pertahankan durasi pendek (15–45 detik) dan arahkan penonton ke video lain lewat fitur "related video".']);
    if (!rec.length) rec.push(['Pertahankan pola saat ini', 'Tidak ada sinyal lemah yang menonjol pada periode ini. Lanjutkan ritme unggah dan pantau perubahan minggu depan.']);
    return rec;
  }

  function limits(id) {
    return {
      facebook: 'Facebook menggabungkan share dan komentar Reels dalam satu angka. Kebijakan Facebook: data insight video (watch time, durasi tonton, retensi) baru dihitung 1–2 hari setelah video diunggah.',
      youtube: 'Kebijakan YouTube: data analytics hanya bisa diambil 1–2 hari setelah diunggah, jadi hari-hari terakhir bisa belum lengkap.',
      tiktok: 'Kebijakan TikTok: watch time, durasi tonton, dan retensi tidak dibagikan lewat API (hanya ada di TikTok Studio).'
    }[id] || '';
  }

  function platformBlock(data, id, period, full) {
    var f = facts(data, id, period);
    var html = '<div class="rp-block"><h2>' + esc(f.name) + '</h2>';
    html += '<h3>Analisis</h3>' + analysisParas(f, period).map(function (p) { return '<p><strong>' + p[0] + '.</strong> ' + p[1] + '</p>'; }).join('');
    var rec = recommendations(f, data);
    html += '<h3>Saran</h3><ol>' + (full ? rec : rec.slice(0, 3)).map(function (r) { return '<li><strong>' + r[0] + '.</strong> ' + r[1] + '</li>'; }).join('') + '</ol>';
    if (full && limits(id)) html += '<p class="rp-note">Catatan data: ' + limits(id) + '</p>';
    return html + '</div>';
  }

  function overview(data, period) {
    var rows = data.shown.map(function (id) { return { id: id, name: B.PLAT[id].name, s: B.stats(data.platforms[id], period) }; });
    var withV = rows.filter(function (r) { return B.isNum(r.s.views); });
    var tot = withV.reduce(function (a, r) { return a + r.s.views; }, 0);
    var out = [];
    var pendR = rows.filter(function (r) { var pr = B.periodRange(period); return !B.isNum(r.s.views) && B.pendingDays(data.platforms[r.id], pr.start, pr.end).length; });
    if (tot) out.push('Total view semua platform <strong>' + B.compact(tot) + '</strong>' + (pendR.length ? ' (belum termasuk ' + pendR.map(function (r) { return r.name; }).join(' dan ') + ' karena datanya belum dirilis)' : '') + '. Porsi per platform: ' + withV.sort(function (a, b) { return b.s.views - a.s.views; }).map(function (r) { return r.name + ' ' + B.pct(r.s.views / tot * 100, 0); }).join(', ') + '.');
    var fol = rows.filter(function (r) { return B.isNum(r.s.followers); }).map(function (r) { return r.name + ' ' + B.int(r.s.followers) + (B.isNum(r.s.net) ? ' (' + B.signed(r.s.net, B.int) + ')' : ''); });
    if (fol.length) out.push('Follower/subscriber saat ini: ' + fol.join(', ') + '.');
    var er = rows.filter(function (r) { return B.isNum(r.s.er); }).sort(function (a, b) { return b.s.er - a.s.er; });
    if (er.length > 1) out.push('Engagement rate tertinggi di ' + er[0].name + ' (' + B.pct(er[0].s.er) + '), terendah di ' + er[er.length - 1].name + ' (' + B.pct(er[er.length - 1].s.er) + ').');
    var lead = withV[0];
    if (lead && withV.length > 1) out.push('Saran prioritas: ' + lead.name + ' saat ini menjadi sumber view terbesar, jadi uji topik baru di sana lebih dulu lalu sebarkan versi terbaiknya ke platform lain.');
    return out;
  }

  function build(data, ids, period, scope) {
    var r = B.periodRange(period);
    var title = scope === 'home' ? 'Laporan Media Sosial BaFak' : 'Laporan ' + B.PLAT[ids[0]].name + ' BaFak';
    var html = '<div class="rp-head"><h1>' + esc(title) + '</h1><p>Periode: ' + esc(periodLabel(period)) +
      (!B.isAll(period) ? ' · dibandingkan dengan ' + prevName(period) : '') + '<br>Dibuat ' + esc(B.fmtUpdated(new Date().toISOString())) + ' · data diperbarui ' + esc(B.fmtUpdated(data.updated)) + '</p></div>';
    if (scope === 'home') html += '<div class="rp-block"><h2>Ringkasan semua platform</h2>' + overview(data, period).map(function (p) { return '<p>' + p + '</p>'; }).join('') + '</div>';
    ids.forEach(function (id) { html += platformBlock(data, id, period, scope !== 'home'); });
    html += '<p class="rp-note">Analisis dan saran di atas disusun otomatis dari data di halaman ini. View per video adalah total sejak video diunggah.</p>';
    // AI Insight (scheduled Claude analysis), shown with its own timestamp matched to the end date of the selected period.
    var ai = B.aiPart(data.ai, scope === 'home' ? 'home' : ids[0]);
    if (ai) {
      var li = function (t, items) { return items && items.length ? '<h3>' + t + '</h3><ul>' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : ''; };
      html += '<div class="rp-block"><h2>AI Insight</h2><p class="rp-note">' + B.aiNote(data.ai, period) + '</p>' + li('Analisa', ai.analisa) + li('Saran', ai.saran) + li('Rekomendasi Konten', ai.ide) + '</div>';
    }
    return '<section class="report-print">' + html + '</section>';
  }

  function download(data, ids, period, scope) {
    var holder = document.getElementById('report');
    if (!holder) { holder = document.createElement('div'); holder.id = 'report'; document.body.insertBefore(holder, document.body.firstChild); }
    holder.innerHTML = build(data, ids, period, scope);
    var old = document.title;
    var r = B.periodRange(period);
    document.title = 'BaFak-' + (scope === 'home' ? 'Homepage' : B.PLAT[ids[0]].name) + '-' + r.start + '_' + r.end;
    window.print();
    setTimeout(function () { document.title = old; }, 1000);
  }

  function button() {
    return '<button type="button" class="btn-pdf" id="pdf">Download PDF</button>';
  }

  window.BAFAK_REPORT = { build: build, download: download, button: button };
})();
