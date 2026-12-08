/* Label definitions for the "i" hint popups.
   Texts come from the owner's revised hint list (source of truth).
   Texts for TikTok, Facebook and Instagram modules are new drafts in the same style. */
window.BAFAK_DEF = {
  // ---- Shared
  period: ['Periode', 'Rentang waktu data yang ditampilkan.'],
  analysis: ['Short Analysis', 'Ringkasan analisis kinerja berdasarkan data.'],
  wh: ['Watch time (menit)', 'Total waktu yang digunakan penonton untuk menonton konten, dalam menit.'],
  er: ['Engagement rate', 'Persentase interaksi terhadap jumlah View, meliputi Like, Komentar, Share, dan Save.'],
  median: ['Median view/video', 'Nilai tengah jumlah View seluruh video untuk menggambarkan kinerja video secara umum.'],
  upload: ['Upload date', 'Tanggal pertama video diunggah.'],
  view: ['View', 'Jumlah tayangan konten. Setiap platform memiliki metode penghitungan tersendiri.'],

  // ---- Dashboard
  today: ['Summary', 'Apa yang terjadi pada tanggal yang dipilih di filter atas (default: hari ini, sejak 00.00 WIB sampai pembaruan data terakhir). Angka per video dicatat setiap 30 menit mulai 9 Des 2026; untuk tanggal sebelumnya dipakai total harian tiap platform. Untuk YouTube, angka hari ini memakai jumlah view langsung dari YouTube, jadi sudah terlihat walaupun data analytics YouTube baru masuk 1–2 hari kemudian.'],
  todayCompare: ['Compare', 'Muncul saat filter atas berisi satu tanggal. Pilih tanggal pembanding lalu tekan Compare. Hari ini dibandingkan sampai jam yang sama (misal s.d. 10.00 vs s.d. 10.00); tanggal yang sudah lewat dibandingkan sehari penuh. Tekan Reset untuk kembali.'],
  todayView: ['View', 'Tambahan view semua video pada tanggal yang dipilih (hari ini: sejak 00.00 WIB).'],
  todayFollower: ['Follower baru', 'Tambahan follower/subscriber bersih pada tanggal yang dipilih (follower baru dikurangi yang berhenti mengikuti).'],
  todayEr: ['Engagement rate', 'Tambahan like, komentar, dan share dibagi tambahan view pada tanggal yang dipilih.'],
  todayPosts: ['Video diunggah', 'Jumlah video yang diunggah pada tanggal yang dipilih. Saat dibandingkan, tanggal pembanding dihitung sehari penuh karena jam unggah tidak dicatat.'],
  todayVideos: ['Update video', 'Video yang view-nya bertambah pada tanggal yang dipilih, diurutkan dari tambahan view terbanyak. Bisa diurutkan per kolom dan difilter berdasarkan judul, platform, dan tanggal unggah. Angka per video ada mulai 9 Des 2026.'],
  todayVideoView: ['+View hari ini', 'Tambahan view video ini sejak 00.00 WIB.'],
  todayVideoLike: ['+Like', 'Tambahan like video ini sejak 00.00 WIB.'],
  todayVideoComment: ['+Komentar', 'Tambahan komentar video ini sejak 00.00 WIB.'],
  todayVideoVs: ['Perbandingan', 'Perubahan tambahan view video ini dibanding tambahannya pada tanggal pembanding sampai jam yang sama. "Video baru" berarti video belum ada pada tanggal itu.'],
  todayVideoTotal: ['Total view', 'Total view video sejak diunggah.'],
  periodPerf: ['Period Performance', 'Kinerja pada periode yang dipilih di atas halaman, dibandingkan dengan periode sebelumnya yang sama panjang.'],
  summary: ['Summary', 'Ringkasan kinerja BaFak di seluruh platform media sosial.'],
  progress: ['Skor kemajuan', 'Skor perubahan kinerja dibandingkan periode sebelumnya. Di atas 100 berarti meningkat, di bawah 100 berarti menurun, dan 100 berarti tetap.'],
  comparison: ['Platform Comparison', 'Perbandingan kinerja seluruh platform dalam satu tabel. Klik judul kolom untuk mengurutkan. Definisi "view" berbeda di tiap platform, jadi perbandingan antarplatform bersifat indikatif. Tanda "—" berarti platform belum menyediakan angka tersebut.'],
  platform: ['Platform', 'Platform media sosial tempat BaFak mengunggah konten: TikTok, Facebook, dan YouTube.'],
  follower: ['Follower', 'Jumlah akun yang mengikuti BaFak. Di YouTube disebut Subscriber.'],
  growth: ['Pertumbuhan', 'Persentase kenaikan jumlah Follower selama periode yang dipilih.'],
  posts: ['Posting', 'Jumlah konten yang diunggah selama periode yang dipilih.'],
  chartView: ['Total view per platform', 'Total tayangan seluruh konten pada masing-masing platform.'],
  chartWh: ['Total watch time per platform', 'Total waktu menonton konten pada masing-masing platform, dalam menit.'],
  chartFollower: ['Follower per platform', 'Jumlah Follower atau Subscriber pada masing-masing platform.'],
  growthSec: ['Growth', 'Perubahan jumlah Follower dan View setiap hari. Jika memilih satu tanggal, grafik menampilkan 7 hari sampai tanggal itu agar tren terlihat.'],
  followerGrowth: ['Pertumbuhan follower per platform', 'Pertambahan Follower bersih sejak awal periode, setelah dikurangi jumlah akun yang berhenti mengikuti.'],
  dailyViews: ['View harian', 'Total tayangan dari seluruh platform setiap hari.'],
  top10: ['Top 10 Video', 'Maksimal sepuluh video dengan jumlah View tertinggi dari seluruh platform, di antara video yang diunggah pada periode yang dipilih. Klik judul kolom untuk mengurutkan dan gunakan filter di atas tabel untuk mencari. View, watch time, dan engagement rate per video adalah total sejak video diunggah.'],
  no: ['No', 'Nomor urut data.'],
  video: ['Video', 'Judul konten sesuai yang tercantum di platform.'],

  // ---- Module sections (shared wording)
  aiSec: ['AI Insight', 'Analisa, saran, dan rekomendasi konten yang disusun AI (Claude) 4 kali sehari, pukul 09.00, 14.00, 19.00, dan 23.59 WIB. Tersedia per hari (pilih satu tanggal), per minggu (pilih Senin sampai Minggu; dibuat setiap Senin pagi untuk minggu sebelumnya), dan per bulan (pilih tanggal 1 sampai akhir bulan). Untuk tanggal atau bulan yang sudah lewat, ditampilkan analisa terakhir pada hari atau bulan itu. Angka dan grafik lain di web tetap diperbarui otomatis setiap 30 menit.'],
  modSummary: ['Summary', 'Ringkasan kinerja akun pada platform terkait.'],
  indikator: ['Indikator', 'Metrik atau aspek kinerja yang diukur.'],
  nilai: ['Nilai', 'Hasil pengukuran indikator pada periode yang dipilih.'],
  vs: ['vs tanggal pembanding', 'Perubahan kinerja dibandingkan rentang tanggal sebelumnya dengan panjang yang sama. Tanggal pembandingnya tertulis di judul kolom.'],
  catatan: ['Catatan', 'Informasi mengenai cara penghitungan dan batasan data.'],
  perVideoSec: ['Video Insight', 'Detail satu video: pilih video dari daftar di kanan atas (default: video terbaru). Angka adalah total sejak video diunggah, dengan peringkatnya di antara semua video, ditambah grafik Audience Retention (bila datanya tersedia) dan AI Insight untuk video tersebut.'],
  viewPer: ['View per video', 'Jumlah tayangan yang diperoleh setiap video.'],
  whPer: ['Watch time per video', 'Total waktu penonton menyaksikan setiap video, dalam menit.'],
  modGrowth: ['Growth', 'Perubahan jumlah Follower harian setelah dikurangi akun yang berhenti mengikuti. Jika memilih satu tanggal, grafik menampilkan 7 hari sampai tanggal itu agar tren terlihat.'],
  allSec: ['All Videos', 'Daftar seluruh video pada periode yang dipilih. Klik judul kolom untuk mengurutkan dan gunakan filter di atas tabel untuk mencari. Angka per video adalah total sejak video diunggah.'],
  judul: ['Judul', 'Judul video sesuai yang tercantum di platform.'],
  share: ['Share', 'Jumlah video yang dibagikan oleh penonton.'],
  save: ['Save', 'Jumlah video yang disimpan oleh penonton.'],
  avgTime: ['Rata-rata waktu tonton', 'Rata-rata durasi penonton menyaksikan video, dalam detik.'],
  notAvail: ['Tidak tersedia via API', 'Data tidak dapat diambil secara otomatis karena tidak disediakan oleh platform.'],

  // ---- YouTube
  ytSummary: ['Summary', 'Ringkasan kinerja channel YouTube BaFak.'],
  ytView: ['Total view', 'Total tayangan video, termasuk pemutaran ulang Shorts.'],
  subs: ['Subscriber', 'Jumlah akun yang berlangganan channel YouTube BaFak.'],
  ytRetention: ['Audience Retention', 'Persentase penonton yang masih menonton di setiap detik video, sejak video diunggah (sama seperti grafik Audience retention di YouTube Studio). Garis yang turun tajam di awal berarti banyak penonton pergi di detik-detik pertama; bagian yang naik berarti ada yang ditonton ulang. Pilih video lain dari daftar di kanan atas. Video yang baru diunggah biasanya baru punya data retensi setelah 1–3 hari. Angka "Stayed to watch" khusus Shorts tidak disediakan YouTube lewat API, jadi tidak ditampilkan.'],
  fbRetention: ['Audience Retention', 'Persentase penonton yang masih menonton di setiap bagian video, sejak video diunggah (sama seperti grafik retensi di Meta Business Suite). Garis yang turun tajam di awal berarti banyak penonton pergi di detik-detik pertama. Pilih video lain dari daftar di kanan atas. Hanya video yang datanya disediakan Facebook yang muncul di daftar.'],
  fbAvgDur: ['Durasi tonton rata-rata', 'Rata-rata lama penonton menonton video ini (menit:detik), sejak video diunggah. Untuk Reels, tayangan ulang ikut dihitung.'],
  retAi: ['AI Insight', 'Analisa AI untuk video yang dipilih: performa video (View, Watch time, Subscriber/Follow dan peringkatnya dibanding video lain) dan grafik Audience Retention bila tersedia. Dibagi menjadi Analisa, Saran, dan Rekomendasi Konten. Setiap video dianalisa ulang sekali sehari pada jadwal AI Insight.'],
  pend_youtube: ['Data YouTube belum masuk', 'Kebijakan YouTube: data analytics hanya bisa diambil 1–2 hari setelah diunggah.'],
  pend_facebook: ['Data Facebook belum masuk', 'Kebijakan Facebook: data insight video (watch time, durasi tonton, retensi) baru dihitung Facebook 1–2 hari setelah video diunggah.'],
  pend_tiktok: ['Data TikTok hari ini', 'TikTok hanya memberi angka total, jadi angka harian dihitung dari selisih total dan terus bertambah sampai hari berakhir.'],
  na_tiktok: ['Tidak disediakan TikTok', 'Kebijakan TikTok: API TikTok untuk akun kreator hanya memberikan view, like, komentar, dan share. Watch time, durasi tonton, dan retensi tidak dibagikan lewat API dan hanya bisa dilihat di TikTok Studio, jadi TikTok tidak ikut dihitung di sini.'],
  na_facebook: ['Tidak tersedia dari Facebook', 'Facebook tidak memberikan data ini lewat API, jadi Facebook tidak ikut dihitung di sini.'],
  kpiPending: ['Belum termasuk', 'Angka total untuk periode ini belum memasukkan platform tersebut karena datanya belum dirilis (Kebijakan YouTube: data analytics hanya bisa diambil 1–2 hari setelah diunggah). Total akan naik otomatis setelah datanya masuk.'],
  ytDelay: ['Data YouTube tertunda 1–2 hari', 'Kebijakan YouTube: data analytics hanya bisa diambil 1–2 hari setelah diunggah.'],
  retNone: ['Audience Retention', 'Grafik retensi menunjukkan persentase penonton yang masih menonton di setiap detik video. Data ini tidak disediakan oleh akses API platform ini yang kita pakai sekarang.'],
  avgDur: ['Durasi tonton rata-rata', 'Rata-rata lama penonton menonton video ini dalam satu kali tayang (menit:detik), sejak video diunggah.'],
  avgPct: ['Rata-rata % ditonton', 'Rata-rata persentase durasi video yang ditonton. Contoh: 80% berarti penonton rata-rata menyaksikan 80% durasi video.'],
  shortsSec: ['YouTube Shorts Performance', 'Indikator untuk mengukur kinerja dan daya tarik YouTube Shorts BaFak.'],
  swipe: ['Ditonton vs di-swipe', 'Perbandingan penonton yang memilih menonton Shorts dengan penonton yang langsung melewatinya.'],
  feed: ['Traffic dari Shorts feed', 'Persentase View yang berasal dari rekomendasi feed Shorts.'],
  spk: ['Subscriber per 1.000 view', 'Jumlah Subscriber baru yang diperoleh dari setiap 1.000 tayangan.'],
  shareK: ['Share per 1.000 view', 'Jumlah video yang dibagikan untuk setiap 1.000 tayangan.'],
  ytPerVideo: ['Video Insight', 'Detail satu video: pilih video dari daftar di kanan atas (default: video terbaru). View, Watch time, dan Subscriber adalah total sejak video diunggah, dengan peringkatnya di antara semua video, ditambah grafik Audience Retention dan AI Insight untuk video tersebut.'],
  subPer: ['Subscriber didapat per video', 'Jumlah Subscriber baru yang diperoleh dari setiap video.'],
  ytGrowth: ['Growth', 'Perubahan jumlah Subscriber harian setelah dikurangi jumlah Subscriber yang berhenti berlangganan. Jika memilih satu tanggal, grafik menampilkan 7 hari sampai tanggal itu agar tren terlihat.'],
  ytAll: ['All Videos', 'Daftar seluruh video pada channel selama periode yang dipilih. Klik judul kolom untuk mengurutkan dan gunakan filter di atas tabel untuk mencari. Angka per video adalah total sejak video diunggah.'],
  ytJudul: ['Judul', 'Judul video sesuai yang tercantum di YouTube.'],
  jenis: ['Jenis', 'Jenis konten yang diunggah: Shorts (video vertikal hingga 3 menit) atau Video (video reguler).'],

  // ---- TikTok (draft)
  ttSec: ['TikTok Performance', 'Indikator untuk mengukur kemampuan video menarik perhatian, menjangkau penonton baru, dan menghasilkan interaksi.'],
  fullWatch: ['% ditonton sampai habis', 'Persentase penonton yang menyaksikan video hingga selesai.'],
  fyp: ['Traffic dari For You', 'Persentase View yang berasal dari halaman rekomendasi For You TikTok.'],
  shareSaveK: ['Share + Save per 1.000 view', 'Jumlah Share dan Save untuk setiap 1.000 tayangan.'],
  profileViews: ['Kunjungan profil', 'Jumlah penonton yang mengunjungi profil BaFak setelah menonton video.'],
  newViewers: ['Penonton baru', 'Persentase penonton yang baru pertama kali menonton konten BaFak.'],
  shareSavePer: ['Share + Save per video', 'Jumlah Share dan Save yang diperoleh setiap video.'],

  // ---- Facebook (draft)
  fbSec: ['Video & Reels Performance', 'Indikator untuk mengukur kinerja video dan Reels Facebook BaFak.'],
  fbView: ['View (3 detik)', 'Jumlah tayangan video yang ditonton minimal selama 3 detik.'],
  followsReels: ['Follow dari Reels', 'Jumlah akun baru yang mengikuti Halaman Facebook BaFak setelah menonton Reels.'],
  nonFollower: ['Reach ke non-follower', 'Persentase jangkauan konten kepada pengguna yang belum mengikuti Halaman BaFak.'],
  followsPer: ['Follow per video', 'Jumlah Follower baru yang diperoleh dari setiap video atau Reels.'],
  fbJenis: ['Jenis', 'Jenis konten yang diunggah.'],
  shareComment: ['Share & komentar (Reels)', 'Total Share dan komentar yang diterima Reels.'],

  // ---- Instagram (draft)
  igSec: ['Reels Performance', 'Indikator untuk mengukur kinerja Reels Instagram BaFak.'],
  skipRate: ['Skip rate', 'Persentase penonton yang melewati Reels dalam 3 detik pertama.'],
  sends: ['Share (kirim)', 'Jumlah Reels yang dikirim melalui pesan atau dibagikan ke Story.'],
  profileVisits: ['Kunjungan profil → follow', 'Perbandingan jumlah kunjungan profil dengan jumlah Follower baru.'],
  replays: ['Replay', 'Jumlah pemutaran ulang Reels.']
};

/* Platform configuration. Only platforms that have data (a connected account) are shown. */
window.BAFAK_PLATFORMS = {
  tiktok:    { id: 'tiktok',    name: 'TikTok',    color: '#111111', page: 'tiktok.html',    handle: '@bafakbapakfakta', followerWord: 'Follower', url: 'https://www.tiktok.com/@bafakbapakfakta', linkName: '@bafakbapakfakta', linkBg: '#111111' },
  facebook:  { id: 'facebook',  name: 'Facebook',  color: '#1877F2', page: 'facebook.html',  handle: 'Halaman BaFak',     followerWord: 'Follower', url: 'https://www.facebook.com/profile.php?id=61596822519630', linkName: 'BaFak Bapak-Fakta', linkBg: '#0B5FCC' },
  youtube:   { id: 'youtube',   name: 'YouTube',   color: '#FF0000', page: 'youtube.html',   handle: '@BaFakBapakFakta', followerWord: 'Subscriber', url: 'https://www.youtube.com/@BaFakBapakFakta', linkName: '@BaFakBapakFakta', linkBg: '#CC0000' },
  instagram: { id: 'instagram', name: 'Instagram', color: '#B5739D', page: 'instagram.html', handle: '@bafakbapakfakta', followerWord: 'Follower', url: 'https://www.instagram.com/bafakbapakfakta/', linkName: '@bafakbapakfakta', linkBg: '#A8326E' }
};
window.BAFAK_ORDER = ['tiktok', 'facebook', 'youtube', 'instagram'];

/* TikTok: some numbers are not given by the TikTok access in use (Sandbox); their hints say so. */
(function (D) {
  var NA = ' Untuk TikTok, angka ini belum tersedia di akses TikTok yang dipakai sekarang (mode Sandbox) dan hanya bisa dilihat di TikTok Studio, jadi tampil "—".';
  ['fullWatch', 'avgTime', 'fyp', 'profileViews', 'newViewers', 'whPer', 'save', 'wh'].forEach(function (k) {
    if (D[k]) D['tt_' + k] = [D[k][0], D[k][1] + NA];
  });
  var SAVE = ' Untuk TikTok, jumlah save belum tersedia di akses TikTok yang dipakai sekarang (mode Sandbox), jadi angka ini baru menghitung share.';
  ['shareSaveK', 'shareSavePer'].forEach(function (k) { if (D[k]) D['tt_' + k] = [D[k][0], D[k][1] + SAVE]; });
})(window.BAFAK_DEF);
