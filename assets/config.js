// URL backend API. Mặc định: local dùng API local, Vercel/custom domain dùng
// cùng origin, GitHub Pages dùng backend công khai cũ.
(function () {
  const host = window.location.hostname;
  const isLocal =
    window.location.protocol === 'file:' ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '[::1]';
  const isPages = host === 'applesang.github.io';
  const override = new URLSearchParams(window.location.search).get('api');
  const localBase = 'http://127.0.0.1:12345';
  const pagesBase = 'https://a6dd-113-161-211-45.ngrok-free.app';

  window.NTU_API_BASE = override
    ? override.replace(/\/+$/, '')
    : isLocal
      ? localBase
      : isPages
        ? pagesBase
        : '';
})();
