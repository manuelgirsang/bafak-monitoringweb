/* Label definitions for the "i" hint popups.
   Texts marked [Ephine] come from Ephine's revised hint list (source of truth).
   Texts for TikTok, Facebook and Instagram modules are new drafts in the same style. */
window.BAFAK_DEF = {
  // ---- Shared [Ephine]
  period: ['Periode', 'Rentang waktu data yang ditampilkan.'],
  analysis: ['Short Analysis', 'Analisis singkat mengenai kinerja berdasarkan data yang ditampilkan.'],
  wh: ['Watch hour', 'Total durasi waktu yang dihabiskan penonton untuk menonton konten, dihitung dalam jam. Contohnya, jika 60 orang masing-masing menonton selama 1 menit, totalnya adalah 1 jam. Semakin tinggi nilainya, semakin lama penonton menghabiskan waktu untuk menonton konten.'],
  er: ['Engagement rate', 'Persentase interaksi penonton terhadap konten. Rumus perhitungan: (Like + Komentar + Share + Save) dibagi jumlah View. Engagement Rate sebesar 5% berarti terdapat 5 interaksi untuk setiap 100 tayangan.'],
  median: ['Median view/video', 'Nilai tengah jumlah View dari seluruh video setelah diurutkan dari jumlah terendah hingga tertinggi. Metrik ini tidak mudah dipengaruhi oleh satu video yang memiliki jumlah tayangan sangat tinggi, sehingga dapat memberikan gambaran yang lebih mewakili kinerja video secara umum.'],
  upload: ['Upload date', 'Tanggal pertama kali video diunggah ke platform.'],
  view: ['View', 'Jumlah tayangan konten. Setiap platform memiliki ketentuan tersendiri dalam menghitung tayangan (View).'],

  // ---- Dashboard [Ephine]
  summary: ['Summary', 'Ringkasan kinerja BaFak dari seluruh platform media sosial.'],
  progress: ['Skor kemajuan', 'Skor yang menunjukkan perubahan kinerja dibandingkan periode sebelumnya. Skor di atas 100 menunjukkan peningkatan, skor di bawah 100 menunjukkan penurunan, sedangkan skor 100 menunjukkan tidak ada perubahan.'],
  comparison: ['Platform Comparison', 'Perbandingan kinerja seluruh platform yang terhubung dalam satu tabel berdasarkan periode yang dipilih.'],
  platform: ['Platform', 'Platform media sosial yang digunakan untuk mengunggah konten BaFak, yaitu TikTok, Facebook, dan YouTube.'],
  follower: ['Follower', 'Jumlah akun yang mengikuti akun BaFak pada setiap platform. Di YouTube, istilah yang digunakan adalah Subscriber.'],
  growth: ['Pertumbuhan', 'Persentase peningkatan jumlah pengikut (Follower) selama periode yang dipilih.'],
  posts: ['Posting', 'Jumlah konten yang diunggah selama periode yang dipilih.'],
  chartView: ['Total view per platform', 'Jumlah seluruh tayangan dari semua konten pada masing-masing platform.'],
  chartWh: ['Total watch hour per platform', 'Total waktu yang dihabiskan penonton untuk menonton konten pada masing-masing platform selama periode yang dipilih, dihitung dalam jam.'],
  chartFollower: ['Follower per platform', 'Jumlah pengikut (Follower) atau pelanggan (Subscriber) saat ini pada masing-masing platform.'],
  growthSec: ['Growth', 'Perubahan jumlah Follower dan View dari hari ke hari untuk menunjukkan tren peningkatan atau penurunan.'],
  followerGrowth: ['Pertumbuhan follower per platform', 'Akumulasi pertambahan pengikut bersih pada setiap platform sejak awal periode. Pengikut bersih dihitung dari jumlah Follower baru dikurangi jumlah akun yang berhenti mengikuti. Garis yang terus meningkat menunjukkan pertumbuhan pengikut yang semakin besar.'],
  dailyViews: ['View harian', 'Jumlah tayangan dari seluruh platform yang diperoleh setiap hari.'],
  top10: ['Top 10 Video', 'Sepuluh video dengan jumlah View tertinggi dari seluruh platform selama periode yang dipilih.'],
  no: ['No', 'Nomor urut data.'],
  video: ['Video', 'Judul konten sesuai dengan judul yang tercantum pada platform tempat konten tersebut diunggah.'],

  // ---- Module sections (shared wording)
  modSummary: ['Summary', 'Ringkasan hasil pemantauan kinerja akun pada platform ini.'],
  indikator: ['Indikator', 'Nama metrik atau aspek kinerja yang diukur.'],
  nilai: ['Nilai', 'Hasil pengukuran indikator selama periode yang dipilih.'],
  vs: ['vs periode lalu', 'Perubahan nilai indikator dibandingkan dengan periode sebelumnya.'],
  catatan: ['Catatan', 'Keterangan mengenai metode perhitungan atau batasan data pada setiap indikator.'],
  perVideoSec: ['Per Video', 'Perbandingan sepuluh video dengan jumlah View tertinggi selama periode yang dipilih.'],
  viewPer: ['View per video', 'Jumlah tayangan yang diperoleh setiap video selama periode yang dipilih.'],
  whPer: ['Watch hour per video', 'Total waktu yang dihabiskan penonton untuk menonton setiap video, dihitung dalam jam. Video berdurasi panjang berpotensi menghasilkan Watch Hour yang lebih tinggi.'],
  modGrowth: ['Growth', 'Perubahan jumlah Follower dari hari ke hari. Nilainya dihitung dari jumlah Follower baru dikurangi jumlah akun yang berhenti mengikuti.'],
  allSec: ['All Videos', 'Daftar seluruh video pada akun selama periode yang dipilih. Gunakan fitur filter dan pengurutan untuk menemukan video tertentu.'],
  judul: ['Judul', 'Judul video sesuai dengan yang tercantum di platform.'],
  share: ['Share', 'Jumlah tindakan membagikan video ke orang lain atau ke platform lain.'],
  save: ['Save', 'Jumlah penonton yang menyimpan video untuk ditonton kembali.'],
  avgTime: ['Rata-rata waktu tonton', 'Rata-rata lama penonton menonton satu video, dihitung dalam detik.'],
  notAvail: ['Tidak tersedia via API', 'Platform tidak menyediakan angka ini untuk diambil secara otomatis, sehingga hanya bisa dilihat langsung di aplikasi platform.'],

  // ---- YouTube [Ephine]
  ytSummary: ['Summary', 'Ringkasan hasil pemantauan kinerja channel YouTube.'],
  ytView: ['Total view', 'Jumlah seluruh tayangan video. Khusus YouTube Shorts, tayangan dihitung setiap kali video mulai diputar atau diputar ulang.'],
  subs: ['Subscriber', 'Jumlah akun yang berlangganan atau mengikuti channel YouTube BaFak.'],
  avgPct: ['Rata-rata % ditonton', 'Rata-rata persentase durasi video yang ditonton oleh penonton. Contohnya, nilai 80% berarti penonton rata-rata menyaksikan 80% dari keseluruhan durasi video. Nilainya dapat melebihi 100% jika video diputar ulang.'],
  shortsSec: ['Shorts Performance', 'Kumpulan indikator untuk menilai kinerja dan daya tarik konten YouTube Shorts BaFak di feed Shorts.'],
  swipe: ['Ditonton vs di-swipe', 'Perbandingan antara jumlah penonton yang memilih untuk menonton Shorts dan jumlah penonton yang langsung menggeser (swipe) ke video lain. Semakin tinggi persentase penonton yang memilih untuk menonton, semakin menarik pembuka video tersebut.'],
  feed: ['Traffic dari Shorts feed', 'Persentase jumlah View yang berasal dari feed Shorts, bukan dari hasil pencarian, halaman beranda, atau halaman channel. Metrik ini menunjukkan seberapa banyak tayangan Shorts BaFak yang diperoleh melalui feed Shorts.'],
  spk: ['Subscriber per 1.000 view', 'Jumlah Subscriber baru yang diperoleh dari setiap 1.000 tayangan video. Semakin tinggi nilainya, semakin efektif video tersebut dalam menarik penonton untuk berlangganan.'],
  shareK: ['Share per 1.000 view', 'Jumlah tindakan membagikan video untuk setiap 1.000 tayangan. Nilai yang lebih tinggi menunjukkan bahwa konten lebih sering dibagikan oleh penonton.'],
  ytPerVideo: ['Per Video', 'Perbandingan sepuluh video dengan jumlah View tertinggi selama periode yang dipilih berdasarkan jumlah View, Watch Hour, dan Subscriber yang diperoleh.'],
  subPer: ['Subscriber didapat per video', 'Jumlah Subscriber baru yang diperoleh dari setiap video. Metrik ini menunjukkan video yang paling efektif dalam menarik penonton untuk berlangganan.'],
  ytGrowth: ['Growth', 'Perubahan jumlah Subscriber dari hari ke hari. Nilainya dihitung dari jumlah Subscriber baru dikurangi jumlah Subscriber yang berhenti berlangganan.'],
  ytAll: ['All Videos', 'Daftar seluruh video pada channel selama periode yang dipilih. Gunakan fitur filter dan pengurutan untuk menemukan video tertentu.'],
  ytJudul: ['Judul', 'Judul video sesuai dengan yang tercantum di YouTube.'],
  jenis: ['Jenis', 'Jenis konten yang diunggah. Shorts adalah video vertikal berdurasi hingga 3 menit yang ditampilkan di feed Shorts, sedangkan Video adalah konten video reguler yang umumnya berdurasi lebih panjang.'],

  // ---- TikTok (draft)
  ttSec: ['TikTok Performance', 'Kumpulan indikator untuk menilai seberapa kuat video TikTok BaFak menahan penonton, menjangkau penonton baru, dan mendorong interaksi.'],
  fullWatch: ['% ditonton sampai habis', 'Persentase penonton yang menonton video sampai detik terakhir. Semakin tinggi nilainya, semakin kuat video menahan perhatian penonton.'],
  fyp: ['Traffic dari For You', 'Persentase View yang berasal dari halaman For You, yaitu rekomendasi otomatis TikTok. Nilai yang tinggi menunjukkan video BaFak banyak direkomendasikan ke penonton baru.'],
  shareSaveK: ['Share + Save per 1.000 view', 'Jumlah Share dan Save untuk setiap 1.000 tayangan. Kedua tindakan ini menunjukkan konten dianggap layak dibagikan atau ditonton ulang.'],
  profileViews: ['Kunjungan profil', 'Jumlah penonton yang membuka halaman profil BaFak setelah menonton video. Ini adalah langkah awal sebelum penonton memutuskan untuk mengikuti akun.'],
  newViewers: ['Penonton baru', 'Persentase penonton yang belum pernah menonton video BaFak sebelumnya dalam periode yang dipilih.'],
  shareSavePer: ['Share + Save per video', 'Jumlah Share dan Save yang diperoleh setiap video.'],

  // ---- Facebook (draft)
  fbSec: ['Video & Reels Performance', 'Kumpulan indikator untuk menilai kinerja video dan Reels pada Halaman Facebook BaFak.'],
  fbView: ['View (3 detik)', 'Jumlah tayangan video yang ditonton minimal 3 detik. Untuk Reels, Facebook menghitung setiap kali Reels mulai diputar.'],
  followsReels: ['Follow dari Reels', 'Jumlah akun yang mulai mengikuti Halaman BaFak setelah menonton Reels.'],
  nonFollower: ['Reach ke non-follower', 'Persentase penonton yang belum mengikuti akun. Angka ini menunjukkan seberapa jauh konten menjangkau penonton baru.'],
  followsPer: ['Follow per video', 'Jumlah akun yang mulai mengikuti Halaman BaFak dari setiap video atau Reels.'],
  fbJenis: ['Jenis', 'Jenis konten yang diunggah. Reels adalah video vertikal pendek, sedangkan Video adalah unggahan video biasa di Halaman.'],
  shareComment: ['Share & komentar (Reels)', 'Untuk Reels, Facebook menggabungkan jumlah Share dan komentar dalam satu angka.'],

  // ---- Instagram (draft)
  igSec: ['Reels Performance', 'Kumpulan indikator untuk menilai kinerja Reels Instagram BaFak.'],
  skipRate: ['Skip rate', 'Persentase penonton yang menggeser Reels dalam 3 detik pertama. Semakin rendah nilainya, semakin menarik pembuka video.'],
  sends: ['Share (kirim)', 'Jumlah penonton yang mengirim Reels ke orang lain lewat pesan atau membagikannya ke Story.'],
  profileVisits: ['Kunjungan profil → follow', 'Perbandingan jumlah kunjungan profil dengan jumlah follower baru. Menunjukkan seberapa banyak pengunjung profil yang akhirnya mengikuti akun.'],
  replays: ['Replay', 'Jumlah Reels diputar ulang oleh penonton yang sama.']
};

/* Platform configuration. Only platforms that have data (a connected account) are shown. */
window.BAFAK_PLATFORMS = {
  tiktok:    { id: 'tiktok',    name: 'TikTok',    color: '#4C9A94', page: 'tiktok.html',    handle: '@bafakbapakfakta', followerWord: 'Follower' },
  facebook:  { id: 'facebook',  name: 'Facebook',  color: '#5F7FB8', page: 'facebook.html',  handle: 'Halaman BaFak',     followerWord: 'Follower' },
  youtube:   { id: 'youtube',   name: 'YouTube',   color: '#D49A5A', page: 'youtube.html',   handle: '@BaFakBapakFakta', followerWord: 'Subscriber' },
  instagram: { id: 'instagram', name: 'Instagram', color: '#B5739D', page: 'instagram.html', handle: '@bafakbapakfakta', followerWord: 'Follower' }
};
window.BAFAK_ORDER = ['tiktok', 'facebook', 'youtube', 'instagram'];
