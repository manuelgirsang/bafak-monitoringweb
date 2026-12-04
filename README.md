# BaFak Monitoring Page

Website publik (tanpa login) yang memantau kinerja akun media sosial BaFak ("Bapak Fakta") di TikTok, Facebook, YouTube, dan Instagram dalam satu halaman.

- **Dashboard** (`index.html`): Summary dengan peringkat kemajuan hari ini, Short Analysis, Platform Comparison, grafik per platform, Growth, dan Top 10 Video.
- **Modul per platform** (`tiktok.html`, `facebook.html`, `youtube.html`, `instagram.html`): indikator khusus tiap platform, grafik per video, pertumbuhan follower, dan tabel semua video.
- Setiap label punya tombol **i** yang membuka penjelasan. Setiap tabel bisa diurutkan dan difilter per kolom.

## Cara kerja

1. GitHub Actions (`.github/workflows/update.yml`) berjalan setiap 30 menit.
2. `scripts/fetch.mjs` mengambil data dari API resmi tiap platform memakai kunci di **GitHub Secrets**, lalu menyimpannya di branch `data`.
3. Website statis diterbitkan ke GitHub Pages bersama data terbaru.

**Platform yang kuncinya belum diisi otomatis disembunyikan** (menu, grafik, dan tabel). Selama belum ada satu pun platform yang terhubung, website menampilkan data contoh dari `data/sample/` dengan penanda "Data contoh".

## Secrets yang dibutuhkan

Isi di *Settings → Secrets and variables → Actions → New repository secret*.

| Platform | Secrets |
|---|---|
| YouTube | `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN` |
| TikTok | `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` (token diambil sekali lewat input `tiktok_code` saat menjalankan workflow secara manual) |
| Facebook | `META_PAGE_TOKEN`, `META_PAGE_ID` |
| Instagram | `META_PAGE_TOKEN`, `IG_USER_ID` |

Kunci tidak pernah ikut tampil di website. Halaman diberi `noindex` agar tidak muncul di mesin pencari.

## Pengembangan lokal

```bash
node scripts/make-sample.mjs 2026-12-03   # buat ulang data contoh
python3 -m http.server 8000               # buka http://localhost:8000
```

Tidak ada build step dan tidak ada dependensi.
