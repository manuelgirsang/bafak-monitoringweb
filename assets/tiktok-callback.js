/* TikTok login helper: shows the one-time authorization code, or starts the TikTok login with the Client key. */
(function () {
  const q = new URLSearchParams(location.search);
  const code = q.get('code'), err = q.get('error');
  const msg = document.getElementById('msg'), box = document.getElementById('code'), btn = document.getElementById('copy');
  if (code) {
    msg.textContent = 'Berhasil. Salin kode di bawah lalu tempel di langkah berikutnya.';
    box.textContent = code; box.hidden = false; btn.hidden = false; document.getElementById('note').hidden = false;
    btn.onclick = () => navigator.clipboard.writeText(code).then(() => { btn.textContent = 'Tersalin'; });
  } else {
    // Only a short error code is shown (letters, digits, _ and -). Free text from the link is never displayed,
    // so nobody can craft a link that puts their own message (e.g. a fake contact number) on this page.
    const safeErr = err ? String(err).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) : '';
    msg.textContent = (err ? 'Login TikTok gagal (' + (safeErr || 'error') + '). Silakan coba lagi. ' : '') +
      'Tempel Client key aplikasi TikTok (versi Sandbox), lalu login dengan akun TikTok yang ingin dipantau.';
    const form = document.getElementById('start'); form.hidden = false;
    form.onsubmit = (e) => {
      e.preventDefault();
      const p = new URLSearchParams({
        client_key: document.getElementById('ck').value.trim(), response_type: 'code',
        scope: 'user.info.basic,user.info.stats,video.list',
        redirect_uri: location.origin + location.pathname, state: Math.random().toString(36).slice(2)
      });
      location.href = 'https://www.tiktok.com/v2/auth/authorize/?' + p;
    };
  }
})();
