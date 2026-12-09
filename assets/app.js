// URL backend API. Đổi trong assets/config.js khi deploy backend công khai.
const API_BASE = window.NTU_API_BASE !== undefined ? window.NTU_API_BASE : 'http://127.0.0.1:12345';
const state = { items: [], loading: false };
const apiUrl = (path) => API_BASE + path;
const imageUrl = (value) => {
  const url = String(value || '');
  return url.startsWith('/api/thumb') ? API_BASE + url : url;
};
function formatFooterUpdated(value) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return '';
  const local = new Date(timestamp + VN_OFFSET_MS);
  const pad = (part) => String(part).padStart(2, '0');
  return pad(local.getUTCDate()) + '/' + pad(local.getUTCMonth() + 1) + '-' +
    pad(local.getUTCHours()) + ':' + pad(local.getUTCMinutes());
}
function setFooterUpdated(value) {
  if (!footerUpdated) return;
  const formatted = formatFooterUpdated(value);
  if (!formatted) {
    footerUpdated.hidden = true;
    footerUpdated.textContent = '';
    return;
  }
  footerUpdated.textContent = 'Cập nhật lần cuối: ' + formatted;
  footerUpdated.hidden = false;
}
const grid = document.getElementById('grid');
const feed = document.getElementById('feed');
const starfield = document.getElementById('starfield');
const footerQueue = document.getElementById('footerQueue');
const footerUpdated = document.getElementById('footerUpdated');
const queueValue = document.getElementById('queueValue');
const refreshBtn = document.getElementById('refresh');
const uiToggle = document.getElementById('uiToggle');
const uiWarning = document.getElementById('uiWarning');
const uiWarningCancel = uiWarning ? uiWarning.querySelector('[data-ui-cancel]') : null;
const uiWarningConfirm = uiWarning ? uiWarning.querySelector('[data-ui-confirm]') : null;
const loadingScreen = document.getElementById('loadingScreen');
const loadingTip = document.getElementById('loadingTip');
const loadingStatus = document.getElementById('loadingStatus');
const toasts = document.getElementById('toasts');
const qrModal = document.getElementById('qrModal');
const qrModalImg = document.getElementById('qrModalImg');
const qrModalLink = document.getElementById('qrModalLink');
const qrModalTitle = document.getElementById('qrModalTitle');
const qrModalKind = document.getElementById('qrModalKind');
const qrModalDot = document.getElementById('qrModalDot');
const qrClose = document.getElementById('qrClose');
const detailModal = document.getElementById('detailModal');
const detailDialog = document.querySelector('#detailModal .detail-dialog');
const detailClose = document.getElementById('detailClose');
const detailHero = document.getElementById('detailHero');
const detailHeroBg = document.getElementById('detailHeroBg');
const detailHeroImg = document.getElementById('detailHeroImg');
const detailTitle = document.getElementById('detailTitle');
const detailStatus = document.getElementById('detailStatus');
const detailStatusText = document.getElementById('detailStatusText');
const detailTimer = document.getElementById('detailTimer');
const detailPoints = document.getElementById('detailPoints');
const detailGrid = document.getElementById('detailGrid');
const detailDescription = document.getElementById('detailDescription');
const detailTeacher = document.getElementById('detailTeacher');
const detailAudience = document.getElementById('detailAudience');
const detailParticipants = document.getElementById('detailParticipants');
const detailActions = document.getElementById('detailActions');
const donateQr = document.getElementById('donateQr');
const donateQrWrap = document.getElementById('donateQrWrap');
const leaderboard = document.getElementById('leaderboard');
const leaderboardTotal = document.getElementById('leaderboardTotal');

const STATUS_LABEL = { live: 'Đang diễn ra', upcoming: 'Sắp diễn ra', ended: 'Đã kết thúc', unknown: 'Khác' };
const QR_LABEL = { checkin: 'Check-in', checkout: 'Check-out' };
const QR_COLORS = { checkin: '#15803d', checkout: '#c0261c', donate: '#1d1d1f' };
const QR_QUIET_MODULES = 4;
const DONATE_QR = '00020101021138560010A0000007270126000697040301120501608008250208QRIBFTTA5303704540105802VN62260822Ung ho du an NTU_Event6304BC06';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const recentToasts = new Map();
let lastFocus = null;
let modalTimer = null;
let leaderboardRequest = 0;
let leaderboardDonors = [];
let leaderboardLoading = false;
let detailItem = null;
let detailLastFocus = null;
let detailCloseTimer = null;
let stopLoadingTips = null;
let loadingRetryTimer = null;

const ICONS = {
  clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.6V12l3 1.8"/>',
  pin: '<path d="M20 10.2c0 5.2-8 11-8 11s-8-5.8-8-11a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  calendar: '<rect x="3.2" y="5" width="17.6" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.8 19.2c.7-3.3 3.1-5 6.2-5s5.5 1.7 6.2 5"/><path d="M16 5.2a3.2 3.2 0 0 1 0 6.1M17.2 14.6c2 .6 3.4 2.2 4 4.6"/>',
  phone: '<path d="M7 3.8h3l1.5 4-2 1.4a12 12 0 0 0 5.3 5.3l1.4-2 4 1.5v3a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 5 6a2 2 0 0 1 2-2.2Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
  check: '<path d="M5 12.4l4 4L19 6.8"/>',
  external: '<path d="M7 17L17 7"/><path d="M8 7h9v9"/>',
  eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 6.2A10.9 10.9 0 0 1 12 6.1c6 0 9.5 5.9 9.5 5.9a16.7 16.7 0 0 1-3.2 3.8"/><path d="M6.1 7.2A16.8 16.8 0 0 0 2.5 12S6 17.9 12 17.9c1.8 0 3.4-.5 4.7-1.3"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  spark: '<path d="M12 1.5c1 6.3 4.2 9.5 10.5 10.5C16.2 13 13 16.2 12 22.5 11 16.2 7.8 13 1.5 12 7.8 11 11 7.8 12 1.5Z"/>',
  wifiOff: '<path d="M2 2l20 20"/><path d="M8.5 8.6A11 11 0 0 1 12 8c4.5 0 7.7 2.9 7.7 2.9M5 11.7S7 9 11 8.3M8.8 15.1A5.1 5.1 0 0 1 12 14c1.4 0 2.5.5 3.3 1.1M12 19.5h.01"/>',
  alert: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.8v5"/><path d="M12 16.2h.01"/>',
  refresh: '<path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M6.1 9a7 7 0 0 1 11.6-2L20 12"/><path d="M17.9 15a7 7 0 0 1-11.6 2L4 12"/>',
  lock: '<rect x="4.5" y="10" width="15" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  sparkles: '<path d="M12 2.4c.9 5.1 3.4 7.6 8.5 8.5-5.1.9-7.6 3.4-8.5 8.5-.9-5.1-3.4-7.6-8.5-8.5 5.1-.9 7.6-3.4 8.5-8.5Z"/><path d="M19 15.5c.3 1.8 1.2 2.7 3 3-1.8.3-2.7 1.2-3 3-.3-1.8-1.2-2.7-3-3 1.8-.3 2.7-1.2 3-3Z"/>',
  arrowIn: '<path d="M4 12h12"/><path d="m12 8 4 4-4 4"/><path d="M20 5v14"/>',
  arrowOut: '<path d="M20 12H8"/><path d="m12 8-4 4 4 4"/><path d="M4 5v14"/>'
};

function icon(name, cls) {
  return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

function safeUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value, location.href);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

function redirectCodeFor(value) {
  const target = safeUrl(value);
  if (!target) return '';
  try {
    const hdnk = new URL(target).searchParams.get('hdnk') || '';
    return hdnk.startsWith('hdnk') ? hdnk.slice(4) : hdnk;
  } catch {
    return '';
  }
}

function redirectUrlFor(code) {
  if (!code) return '';
  const url = new URL('redirect.html', location.href);
  url.searchParams.set('code', code);
  return url.href;
}

function initNavIndicator() {
  const nav = document.querySelector('.topnav');
  const indicator = nav ? nav.querySelector('.nav-indicator') : null;
  const links = nav ? [...nav.querySelectorAll('.nav-link')] : [];
  const current = nav ? nav.querySelector('.nav-link[aria-current="page"]') : null;
  if (!nav || !indicator || !current || !links.length) return;

  const paint = (link) => {
    indicator.style.width = link.offsetWidth + 'px';
    indicator.style.transform = 'translateX(' + link.offsetLeft + 'px)';
  };
  const paintInstant = (link) => {
    const previousTransition = indicator.style.transition;
    indicator.style.transition = 'none';
    paint(link);
    void indicator.offsetWidth;
    indicator.style.transition = previousTransition;
  };

  let previousHref = '';
  try {
    previousHref = sessionStorage.getItem('ntu-active-tab') || '';
  } catch {}
  const previous = links.find((link) => link.getAttribute('href') === previousHref);

  if (previous && previous !== current && !reducedMotion.matches) {
    paintInstant(previous);
    requestAnimationFrame(() => requestAnimationFrame(() => paint(current)));
  } else {
    paintInstant(current);
  }

  links.forEach((link) => {
    link.addEventListener('click', () => {
      try {
        sessionStorage.setItem('ntu-active-tab', link.getAttribute('href'));
      } catch {}
    });
  });

  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => paintInstant(current));
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => paintInstant(current)).catch(() => {});
  }
}

const UI_STORAGE_KEY = 'ntu-ui-effects';

function uiEnabled() {
  return !document.documentElement.classList.contains('ui-off');
}

function setUiEnabled(enabled, persist = true) {
  document.documentElement.classList.toggle('ui-off', !enabled);
  if (uiToggle) {
    uiToggle.setAttribute('aria-checked', enabled ? 'true' : 'false');
    const label = enabled ? 'Tắt giao diện đẹp' : 'Bật giao diện đẹp';
    uiToggle.setAttribute('aria-label', label);
    uiToggle.title = label;
  }
  if (persist) {
    try {
      localStorage.setItem(UI_STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {}
  }
  document.dispatchEvent(new Event('ui-effects-change'));
}

function openUiWarning() {
  if (!uiWarning || typeof uiWarning.showModal !== 'function') {
    const accepted = window.confirm(
      'Giao diện đẹp dùng nhiều hiệu ứng đổ bóng, blur và chuyển động, có thể làm GPU/CPU tăng tải đáng kể. Bạn vẫn muốn bật?'
    );
    if (accepted) setUiEnabled(true);
    return;
  }
  if (!uiWarning.open) uiWarning.showModal();
  if (uiWarningCancel) uiWarningCancel.focus();
}

function setLoadingStatus(message) {
  if (loadingStatus) loadingStatus.textContent = message;
}

function initLoadingTips() {
  if (!loadingTip) return () => {};
  let timer = 0;
  let stopped = false;
  const show = (tips) => {
    if (stopped || !tips.length) return;
    let index = 0;
    loadingTip.textContent = tips[0];
    loadingTip.classList.add('tip-in');
    timer = setInterval(() => {
      index = (index + 1) % tips.length;
      loadingTip.textContent = tips[index];
      loadingTip.classList.remove('tip-in');
      void loadingTip.offsetWidth;
      loadingTip.classList.add('tip-in');
    }, 5000);
  };
  fetch('assets/tip.txt', { cache: 'no-cache' })
    .then((res) => (res.ok ? res.text() : ''))
    .then((text) => {
      const tips = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      show(tips.length ? tips : ['Chúc bạn một ngày tốt lành!']);
    })
    .catch(() => show(['Chúc bạn một ngày tốt lành!']));
  return () => {
    stopped = true;
    if (timer) clearInterval(timer);
  };
}

function hideLoadingScreen() {
  if (stopLoadingTips) {
    stopLoadingTips();
    stopLoadingTips = null;
  }
  loadingScreen?.classList.add('is-hidden');
}

let donateQrReady = false;
function initDonateQr() {
  if (donateQrReady || !donateQr) return;
  donateQrReady = true;
  try {
    if (typeof qrcode !== 'function') throw new Error('QR library unavailable.');
    donateQr.src = qrDataUrl(DONATE_QR, 'donate', 10, QR_QUIET_MODULES);
  } catch {
    if (donateQrWrap) donateQrWrap.classList.add('failed');
    toast('Không tạo được mã QR ủng hộ.', 'error');
  }
}

function initDonateWatermark() {
  const layer = document.querySelector('.donate-watermark');
  if (!layer || layer.childElementCount) return;
  const text = 'AppleSang · '.repeat(16);
  for (let i = 0; i < 18; i += 1) {
    const line = document.createElement('span');
    line.className = 'watermark-line ' + (i % 2 ? 'up' : 'down');
    line.textContent = text;
    layer.append(line);
  }
}

function normalizeDonors(data) {
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data && data.donors)
      ? data.donors
      : Array.isArray(data && data.entries)
        ? data.entries
        : [];
  return list.map((item) => {
    const value = item && typeof item === 'object' ? item : {};
    const amount = Number(value.amount ?? value.soTien ?? value.value ?? 0);
    return {
      name: String(value.name || value.ten || 'Ẩn danh').trim() || 'Ẩn danh',
      amount: Number.isFinite(amount) ? amount : 0,
      message: String(value.message || value.note || value.loiNhan || '').trim(),
      hidden: value.hidden === true,
    };
  }).filter((item) => !item.hidden && item.amount > 0);
}

function formatVnd(amount) {
  return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
}

function renderLeaderboard() {
  if (!leaderboard) return;
  if (leaderboardLoading) return;
  if (!leaderboardDonors.length) {
    leaderboard.innerHTML = '<p class="leader-empty">Chưa có lượt ủng hộ nào được ghi nhận.<br>Cảm ơn bạn đã ghé qua và ủng hộ tinh thần cho dự án.</p>';
    if (leaderboardTotal) leaderboardTotal.textContent = '';
    return;
  }
  const ranked = [...leaderboardDonors].sort((a, b) => b.amount - a.amount);
  const total = leaderboardDonors.reduce((sum, donor) => sum + donor.amount, 0);
  if (leaderboardTotal) leaderboardTotal.textContent = 'Tổng ' + formatVnd(total);
  leaderboard.innerHTML = '<ol class="leaderboard-list">' + ranked.map((donor, index) => {
    const rank = index + 1;
    const rankClass = rank <= 3 ? ' rank-' + rank : '';
    return '<li class="leader-row">' +
      '<span class="leader-rank' + rankClass + '">' + rank + '</span>' +
      '<span class="leader-person">' +
        '<span class="leader-name">' + esc(donor.name) + '</span>' +
        (donor.message ? '<span class="leader-message">' + esc(donor.message) + '</span>' : '') +
      '</span>' +
      '<span class="leader-amount">' + formatVnd(donor.amount) + '</span>' +
    '</li>';
  }).join('') + '</ol>';
}

async function loadLeaderboard() {
  if (!leaderboard) return;
  const requestId = ++leaderboardRequest;
  leaderboardDonors = [];
  leaderboardLoading = true;
  leaderboard.innerHTML = '<p class="leader-empty">Đang tải…</p>';
  if (leaderboardTotal) leaderboardTotal.textContent = '';
  try {
    const res = await fetch('assets/ungho.json', {
      cache: 'no-store',
      headers: { accept: 'application/json' },
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !contentType.includes('json')) throw new Error('Leaderboard unavailable.');
    const data = await res.json();
    if (requestId !== leaderboardRequest) return;
    leaderboardLoading = false;
    leaderboardDonors = normalizeDonors(data);
    renderLeaderboard();
  } catch {
    if (requestId !== leaderboardRequest) return;
    leaderboardLoading = false;
    leaderboardDonors = [];
    leaderboard.innerHTML = '<p class="leader-empty">Không tải được assets/ungho.json.<br>Kiểm tra file dữ liệu và thử lại sau.</p>';
  }
}

async function loadFaq() {
  const mount = document.getElementById('faqList');
  if (!mount) return;
  mount.innerHTML = '<p class="leader-empty">Đang tải…</p>';
  try {
    const res = await fetch('assets/faq.json', {
      cache: 'no-store',
      headers: { accept: 'application/json' },
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !contentType.includes('json')) throw new Error('FAQ unavailable.');
    const items = await res.json();
    if (!Array.isArray(items)) throw new Error('Invalid FAQ data.');
    mount.innerHTML = items.map((item) => {
      const question = item && typeof item === 'object' ? item.question : '';
      const answer = item && typeof item === 'object' ? item.answer : '';
      return '<details class="faq-item">' +
        '<summary>' + esc(question || '') + '</summary>' +
        '<div class="faq-body">' + (answer || '') + '</div>' +
      '</details>';
    }).join('');
  } catch {
    mount.innerHTML = '<p class="leader-empty">Không tải được assets/faq.json.</p>';
  }
}

async function loadLegal() {
  const mount = document.getElementById('legalGrid');
  const note = document.getElementById('legalNote');
  if (!mount) return;
  mount.innerHTML = '<p class="leader-empty">Đang tải…</p>';
  if (note) note.textContent = '';
  try {
    const res = await fetch('assets/phaply.json', {
      cache: 'no-store',
      headers: { accept: 'application/json' },
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !contentType.includes('json')) throw new Error('Legal content unavailable.');
    const data = await res.json();
    const cards = Array.isArray(data && data.cards) ? data.cards : [];
    mount.innerHTML = cards.map((card) => {
      const title = card && typeof card === 'object' ? card.title : '';
      const html = card && typeof card === 'object' ? card.html : '';
      return '<article class="panel legal-card">' +
        '<h2>' + esc(title || '') + '</h2>' +
        (html || '') +
      '</article>';
    }).join('');
    if (note) {
      const updatedAt = data && data.updatedAt ? 'Cập nhật lần cuối: ' + data.updatedAt + '. ' : '';
      note.textContent = updatedAt + String((data && data.note) || '');
    }
  } catch {
    mount.innerHTML = '<p class="leader-empty">Không tải được assets/phaply.json.</p>';
  }
}

function loadContent() {
  loadFaq();
  loadLegal();
}

function toast(message, type, options) {
  const kind = type || 'info';
  const key = kind + ':' + message;
  const now = Date.now();
  const force = Boolean(options && options.force);
  if (!force && now - (recentToasts.get(key) || 0) < 30000) return;
  recentToasts.set(key, now);

  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  const iconName = kind === 'success' ? 'check' : kind === 'error' ? 'alert' : 'sparkles';
  el.innerHTML = '<span class="toast-icon">' + icon(iconName) + '</span><span class="toast-text"></span>';
  el.querySelector('.toast-text').textContent = message;
  toasts.appendChild(el);
  while (toasts.children.length > 4) toasts.firstElementChild.remove();

  requestAnimationFrame(() => el.classList.add('in'));
  const timer = setTimeout(() => dismissToast(el), 4600);
  el.addEventListener('click', () => {
    clearTimeout(timer);
    dismissToast(el);
  });
}

function dismissToast(el) {
  if (el.classList.contains('out')) return;
  el.classList.add('out');
  setTimeout(() => el.remove(), 260);
}

function starSprite(color, radius) {
  const scale = Math.max(1, Math.min(4, 2048 / Math.max(1, radius * 2)));
  const size = Math.ceil(radius * 2 * scale);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const center = size / 2;
  const span = center;
  const rgb = [
    parseInt(color.slice(1, 3), 16),
    parseInt(color.slice(3, 5), 16),
    parseInt(color.slice(5, 7), 16)
  ];
  const glow = ctx.createRadialGradient(center, center, 0, center, center, span);
  glow.addColorStop(0, 'rgba(' + rgb.join(',') + ',0.52)');
  glow.addColorStop(0.16, 'rgba(' + rgb.join(',') + ',0.26)');
  glow.addColorStop(0.5, 'rgba(' + rgb.join(',') + ',0.07)');
  glow.addColorStop(1, 'rgba(' + rgb.join(',') + ',0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  const core = span * 0.9;
  const waist = core * 0.13;
  ctx.beginPath();
  ctx.moveTo(center, center - core);
  ctx.quadraticCurveTo(center + waist, center - waist, center + core, center);
  ctx.quadraticCurveTo(center + waist, center + waist, center, center + core);
  ctx.quadraticCurveTo(center - waist, center + waist, center - core, center);
  ctx.quadraticCurveTo(center - waist, center - waist, center, center - core);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(center, center, span * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fill();
  return canvas;
}

function setupStarfield() {
  if (!starfield) return;
  const ctx = starfield.getContext('2d');
  if (!ctx) return;
  const stars = [
    { color: '#5bc5f2', radius: 34, radiusFactor: 0.13, alpha: 0.34, x: 0.16, y: 0.79, vx: 0.0102, vy: 0.0071, sx: 0.063, px: 0.4 },
    { color: '#4753a4', radius: 19, radiusFactor: 0.0728, alpha: 0.26, x: 0.78, y: 0.64, vx: -0.0082, vy: 0.0092, sx: 0.052, px: 2.1 }
  ];
  const driftSpeed = 1.22;
  let sprites = [];
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4;
  const frameInterval = lowPower ? 1000 / 30 : 0;
  let width = 1;
  let height = 1;
  let frameId = 0;
  let elapsed = 0;
  let lastTick = 0;
  let lastFrame = 0;
  let resizeTimer = 0;

  function buildSprites() {
    sprites = stars.map((star) => starSprite(star.color, star.radius));
  }

  function resize() {
    const rect = starfield.getBoundingClientRect();
    width = Math.max(1, rect.width || window.innerWidth);
    height = Math.max(1, rect.height || window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    starfield.width = Math.round(width * dpr);
    starfield.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const minSide = Math.min(width, height);
    stars[0].radius = minSide * stars[0].radiusFactor;
    stars[1].radius = stars[0].radius * 0.56;
    buildSprites();
    step(0);
  }

  function step(dt) {
    stars.forEach((star) => {
      star.x += star.vx * driftSpeed * dt;
      star.y += star.vy * driftSpeed * dt;
      const padX = Math.min(0.22, (star.radius + 18) / width);
      const padY = Math.min(0.22, (star.radius + 18) / height);
      if (star.x < padX) {
        star.x = padX;
        star.vx = Math.abs(star.vx);
      } else if (star.x > 1 - padX) {
        star.x = 1 - padX;
        star.vx = -Math.abs(star.vx);
      }
      if (star.y < padY) {
        star.y = padY;
        star.vy = Math.abs(star.vy);
      } else if (star.y > 1 - padY) {
        star.y = 1 - padY;
        star.vy = -Math.abs(star.vy);
      }
    });
  }

  function draw(t) {
    ctx.clearRect(0, 0, width, height);
    stars.forEach((star, index) => {
      if (!sprites[index]) return;
      const x = star.x * width;
      const y = star.y * height;
      const pulse = 0.5 + 0.5 * Math.sin(t * star.sx + star.px);
      const r = star.radius * (1 + (5 / 13) * pulse);
      ctx.globalAlpha = star.alpha * (0.86 + Math.sin(t * 0.23 + index) * 0.14);
      ctx.drawImage(sprites[index], x - r, y - r, r * 2, r * 2);
    });
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (reducedMotion.matches || document.hidden || !uiEnabled()) {
      frameId = 0;
      lastTick = 0;
      return;
    }
    frameId = requestAnimationFrame(loop);
    if (lowPower && now - lastFrame < frameInterval) return;
    lastFrame = now;
    if (!lastTick) lastTick = now;
    const delta = Math.min(now - lastTick, 50);
    elapsed += delta;
    lastTick = now;
    step(delta / 1000);
    draw(elapsed / 1000);
  }

  function start() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    lastTick = 0;
    if (reducedMotion.matches) {
      draw(8);
    } else if (!document.hidden && uiEnabled()) {
      frameId = requestAnimationFrame(loop);
    }
  }

  resize();
  start();
  if (typeof reducedMotion.addEventListener === 'function') {
    reducedMotion.addEventListener('change', start);
  }
  document.addEventListener('visibilitychange', start);
  document.addEventListener('ui-effects-change', start);
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      draw(reducedMotion.matches ? 8 : elapsed / 1000);
    }, 120);
  });
}

function participantNames(item) {
  const sources = [
    item && item.participants,
    item && item.detail && item.detail.participantsList,
    item && item.detail && item.detail.participantNames,
    item && item.detail && item.detail.participants
  ];
  const list = sources.find(Array.isArray);
  if (!list) return [];
  return list
    .map((entry) => {
      if (typeof entry === 'string') return entry.trim();
      if (!entry || typeof entry !== 'object') return '';
      return String(entry.name || entry.hoTen || entry.displayName || entry.title || '').trim();
    })
    .filter(Boolean);
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const TIME_RANGE_RE = /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*,?\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/;

function parseVietnamTime(value) {
  const match = TIME_RANGE_RE.exec(String(value || ''));
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = Number(match[3] || 0);
  const day = Number(match[4]);
  const month = Number(match[5]);
  const year = Number(match[6]);
  if (hour > 23 || minute > 59 || second > 59 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const stamp = Date.UTC(year, month - 1, day, hour - 7, minute, second);
  const check = new Date(stamp + VN_OFFSET_MS);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    check.getUTCHours() !== hour ||
    check.getUTCMinutes() !== minute ||
    check.getUTCSeconds() !== second
  ) return null;
  return stamp;
}

function itemRange(item) {
  const range = item && item.detail && item.detail.timeRange;
  if (!range) return null;
  const start = parseVietnamTime(range.start);
  const end = parseVietnamTime(range.end);
  if (start == null || end == null || end < start) return null;
  return { start, end, startText: range.start, endText: range.end };
}

function pruneExpiredItems(now) {
  const stamp = now == null ? Date.now() : now;
  const kept = [];
  for (const item of state.items) {
    if (statusInfo(item, stamp).kind === 'ended') continue;
    kept.push(item);
  }
  const removed = state.items.length - kept.length;
  if (removed) state.items = kept;
  return removed;
}

function countdownText(ms) {
  if (ms <= 0) return 'Sắp diễn ra';
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return 'Còn ' + hours + ' giờ' + (minutes ? ' ' + minutes + ' phút' : '');
  return 'Còn ' + minutes + ' phút';
}

function durationText(ms) {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days) return days + ' ngày' + (hours ? ' ' + hours + ' giờ' : '');
  if (hours) return hours + ' giờ' + (minutes ? ' ' + minutes + ' phút' : '');
  return minutes + ' phút';
}

function deadlineRemainingText(stamp, now) {
  if (!Number.isFinite(stamp)) return '';
  const ms = stamp - (now == null ? Date.now() : now);
  if (ms <= 0) return 'Đã hết hạn';
  return 'Còn ' + durationText(ms);
}

function registrationDeadlineHtml(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const stamp = parseVietnamTime(text);
  if (stamp == null) return esc(text);
  return esc(text) + ' - <span class="deadline-remaining" data-deadline="' + stamp + '">' + esc(deadlineRemainingText(stamp)) + '</span>';
}

function fallbackStatusInfo(item) {
  if (item.status === 'upcoming') {
    if (item.daysLeft === 0) return { kind: 'upcoming', text: 'Hôm nay' };
    if (item.daysLeft != null) return { kind: 'upcoming', text: 'Còn ' + item.daysLeft + ' ngày' };
  }
  if (item.status === 'unknown' && item.badge) return { kind: 'unknown', text: item.badge };
  const kind = STATUS_LABEL[item.status] ? item.status : 'unknown';
  return { kind, text: STATUS_LABEL[kind] };
}

function statusInfo(item, now) {
  const range = itemRange(item);
  if (!range) return fallbackStatusInfo(item);
  const stamp = now == null ? Date.now() : now;
  if (stamp < range.start) return { kind: 'upcoming', text: countdownText(range.start - stamp) };
  if (stamp < range.end) return { kind: 'live', text: 'Đang diễn ra' };
  return { kind: 'ended', text: 'Đã kết thúc' };
}

function detailTimerText(item, now) {
  const range = itemRange(item);
  if (!range) return '';
  const stamp = now == null ? Date.now() : now;
  if (stamp < range.start) return 'Bắt đầu sau ' + durationText(range.start - stamp) + ' · ' + range.startText;
  if (stamp < range.end) return 'Đang diễn ra · còn ' + durationText(range.end - stamp);
  return 'Đã kết thúc · ' + range.endText;
}

function renderSkeleton() {
  const note =
    '<div class="loading-note" role="status">' +
      '<span class="loading-spinner" aria-hidden="true"></span>' +
      '<span>Đang đồng bộ hoạt động từ cổng trường</span>' +
      '<span class="loading-track" aria-hidden="true"></span>' +
    '</div>';
  const cards = Array.from({ length: 3 }, (_, index) => (
    '<div class="skeleton" style="animation-delay:' + (index * 80) + 'ms">' +
      '<div class="sk-thumb"></div>' +
      '<div class="sk-body">' +
        '<div class="sk-line title"></div>' +
        '<div class="sk-line short"></div>' +
        '<div class="sk-line mid"></div>' +
        '<div class="sk-line tall"></div>' +
      '</div>' +
    '</div>'
  )).join('');
  grid.innerHTML = note + cards;
}

const SAD_FACE = [
  '   .-"""""-.',
  '  /  .   .  \\',
  ' |    o o    |',
  '  \\    ^    /',
  "   `-------'",
].join('\n');

function renderState(kind, detail) {
  let iconName = null;
  let title = 'Không có sự kiện nào';
  let message = 'Hiện chưa có sự kiện nào đang diễn ra. Hãy quay lại sau nhé.';
  let code = '';

  if (kind === 'login') {
    iconName = 'lock';
    title = 'Cần đăng nhập lại';
    message = 'Phiên đăng nhập đã hết hạn. Mở terminal tại thư mục dự án, chạy lệnh sau rồi làm mới.';
    code = 'npm run login';
  } else if (kind === 'offline') {
    iconName = 'wifiOff';
    title = 'Không kết nối được máy chủ';
    message = 'Máy chủ cục bộ chưa chạy. Mở terminal và chạy npm start, sau đó tải lại trang.';
    code = 'npm start';
  } else if (kind === 'error') {
    iconName = 'alert';
    title = 'Không tải được bảng tin';
    message = detail || 'Đã xảy ra lỗi khi đọc dữ liệu. Vui lòng thử làm mới.';
  }

  grid.innerHTML =
    '<div class="state">' +
      (iconName
        ? '<div class="state-icon">' + icon(iconName) + '</div>'
        : '<pre class="state-ascii" aria-hidden="true">' + SAD_FACE + '</pre>') +
      '<h2>' + esc(title) + '</h2>' +
      '<p>' + esc(message) + '</p>' +
      (code ? '<code>' + esc(code) + '</code>' : '') +
    '</div>';
}

function participantsMarkup(names) {
  if (!names || !names.length) return '';
  return (
    '<div class="participants">' +
      '<div class="participants-head">' +
        icon('users') +
        '<span class="participants-title">Người tham gia</span>' +
        '<span class="participants-count">' + names.length + '</span>' +
        '<button class="participant-toggle" type="button" aria-label="Hiện danh sách người tham gia" aria-expanded="false">' +
          icon('eye', 'eye-open') + icon('eyeOff', 'eye-closed') +
        '</button>' +
      '</div>' +
      '<div class="participant-list" aria-hidden="true">' +
        names.map((name) => '<span class="participant-name">' + esc(name) + '</span>').join('') +
      '</div>' +
    '</div>'
  );
}

function detailRowHtml(iconName, label, valueHtml) {
  if (!valueHtml) return '';
  return (
    '<div class="detail-row">' +
      icon(iconName, 'detail-icon') +
      '<dt>' + esc(label) + '</dt>' +
      '<dd>' + valueHtml + '</dd>' +
    '</div>'
  );
}

function detailCapacityText(detail) {
  if (detail.unlimitedParticipants || detail.participants === '∞') return 'Không giới hạn';
  if (detail.maxParticipants) return 'Tối đa ' + esc(detail.maxParticipants) + ' người';
  if (detail.participants) return esc(detail.participants) + ' người';
  return '';
}

function audienceSummary(audience) {
  if (!audience) return '';
  if (typeof audience === 'string') return audience;
  return [
    ...(audience.cohorts || []),
    ...(audience.faculties || []),
    ...(audience.majors || []),
  ].join(' • ');
}

function teacherMarkup(teachers) {
  const list = Array.isArray(teachers) ? teachers : teachers ? [teachers] : [];
  const rows = [];
  for (const teacher of list) {
    if (typeof teacher === 'string') {
      const name = teacher.trim();
      if (name) rows.push({ name, phone: '', email: '' });
      continue;
    }
    if (!teacher || typeof teacher !== 'object') continue;
    const name = String(teacher.name || '').trim();
    const phone = String(teacher.phone || '').trim();
    const email = String(teacher.email || '').trim();
    if (name || phone || email) rows.push({ name, phone, email });
  }
  if (!rows.length) return '';
  const html = rows.map((teacher) => {
    const contacts = [];
    if (teacher.phone) {
      contacts.push('<a class="teacher-contact" href="tel:' + esc(teacher.phone.replace(/[^\d+]/g, '')) + '">' + icon('phone') + esc(teacher.phone) + '</a>');
    }
    if (teacher.email) {
      contacts.push('<a class="teacher-contact" href="mailto:' + esc(teacher.email) + '">' + icon('mail') + esc(teacher.email) + '</a>');
    }
    return (
      '<div class="teacher-row">' +
        (teacher.name ? '<span class="teacher-name">' + esc(teacher.name) + '</span>' : '') +
        (contacts.length ? '<span class="teacher-contacts">' + contacts.join('') + '</span>' : '') +
      '</div>'
    );
  }).join('');
  return '<div class="detail-block-head">' + icon('users') + '<span>Giảng viên phụ trách</span></div>' + html;
}

function audienceMarkup(audience) {
  if (!audience) return '';
  if (typeof audience === 'string') {
    return '<div class="detail-block-head">' + icon('users') + '<span>Đối tượng tham gia</span></div>' +
      '<div class="detail-chips"><span class="detail-chip">' + esc(audience) + '</span></div>';
  }
  const groups = [
    ['Khóa', audience.cohorts],
    ['Khoa', audience.faculties],
    ['Chuyên ngành', audience.majors],
  ].filter(([, values]) => values && values.length);
  if (!groups.length) return '';
  const blocks = groups.map(([label, values]) =>
    '<div class="detail-chip-group">' +
      '<span class="detail-chip-label">' + esc(label) + '</span>' +
      '<div class="detail-chips">' + values.map((value) => '<span class="detail-chip">' + esc(value) + '</span>').join('') + '</div>' +
    '</div>'
  );
  return '<div class="detail-block-head">' + icon('users') + '<span>Đối tượng tham gia</span></div>' + blocks.join('');
}

function renderDetail(item) {
  if (!item) return;
  detailItem = item;
  const detail = item.detail || {};
  const info = statusInfo(item);
  const thumb = safeUrl(imageUrl(item.thumbnail));

  detailHero.classList.toggle('no-thumb', !thumb);
  if (thumb) {
    detailHeroBg.src = thumb;
    detailHeroImg.src = thumb;
    detailHeroImg.alt = item.title || 'Ảnh hoạt động';
  } else {
    detailHeroBg.removeAttribute('src');
    detailHeroImg.removeAttribute('src');
    detailHeroImg.alt = '';
  }

  detailTitle.textContent = item.title || 'Hoạt động';
  detailStatus.className = 'pill detail-status status-' + info.kind;
  detailStatusText.textContent = info.text;
  detailTimer.textContent = detailTimerText(item);

  const points = detail.points ? String(detail.points).trim() : '';
  detailPoints.innerHTML = points ? icon('spark') + esc(points) : '';

  const rows = [];
  if (detail.timeRange) {
    rows.push(detailRowHtml('clock', 'Thời gian', esc(detail.timeRange.start) + ' → ' + esc(detail.timeRange.end)));
  }
  rows.push(detailRowHtml('pin', 'Địa điểm', esc(detail.location)));
  rows.push(detailRowHtml('calendar', 'Hạn đăng ký', detail.registrationDeadline
    ? registrationDeadlineHtml(detail.registrationDeadline)
    : esc(detail.registrationWindow)));
  rows.push(detailRowHtml('sparkles', 'Hình thức', esc(detail.format)));
  rows.push(detailRowHtml('sparkles', 'Đơn vị', esc(detail.unit)));
  rows.push(detailRowHtml('users', 'Số lượng', detailCapacityText(detail)));
  rows.push(detailRowHtml('check', 'Bắt buộc', esc(detail.mandatory)));
  detailGrid.innerHTML = rows.join('');

  const description = detail.description ? String(detail.description).trim() : '';
  detailDescription.textContent = description;
  detailDescription.hidden = !description;

  const teacherHtml = teacherMarkup(detail.teachers || detail.teacher);
  detailTeacher.innerHTML = teacherHtml;
  detailTeacher.hidden = !teacherHtml;

  const audienceHtml = audienceMarkup(detail.audience);
  detailAudience.innerHTML = audienceHtml;
  detailAudience.hidden = !audienceHtml;

  detailParticipants.innerHTML = participantsMarkup(participantNames(item));

  const actions = [];
  const url = safeUrl(item.url);
  if (url) {
    actions.push('<a class="detail-action primary" href="' + esc(url) + '" target="_blank" rel="noopener">Xem trên cổng trường' + icon('external') + '</a>');
  }
  [['checkin', 'Mã QR Check-in', detail.checkinUrl], ['checkout', 'Mã QR Check-out', detail.checkoutUrl]].forEach(([kind, label, rawLink]) => {
    const link = redirectUrlFor(redirectCodeFor(rawLink));
    if (!link) return;
    actions.push(
      '<button class="detail-action" type="button" data-detail-qr="' + esc(link) + '" data-detail-qr-kind="' + kind + '">' +
        icon(kind === 'checkin' ? 'arrowIn' : 'arrowOut', 'qr-action-icon') + label +
      '</button>'
    );
  });
  detailActions.innerHTML = actions.join('');
  detailDialog.scrollTop = 0;
}

function openDetail(index) {
  const item = state.items[index];
  if (!item) return;
  if (detailModal.hidden) detailLastFocus = document.activeElement;
  clearTimeout(detailCloseTimer);
  detailCloseTimer = null;
  detailModal.classList.remove('is-closing');
  renderDetail(item);
  detailModal.hidden = false;
  requestAnimationFrame(() => detailClose.focus());
}

function closeDetail() {
  if (detailModal.hidden || detailModal.classList.contains('is-closing')) return;
  detailModal.classList.add('is-closing');
  clearTimeout(detailCloseTimer);
  detailCloseTimer = setTimeout(() => {
    detailModal.hidden = true;
    detailModal.classList.remove('is-closing');
    detailItem = null;
    detailCloseTimer = null;
    if (detailLastFocus && document.contains(detailLastFocus) && typeof detailLastFocus.focus === 'function') {
      detailLastFocus.focus();
    }
    detailLastFocus = null;
  }, reducedMotion.matches ? 0 : 180);
}

function updateDetailStatus() {
  if (!detailItem || detailModal.hidden) return;
  const info = statusInfo(detailItem);
  detailStatus.className = 'pill detail-status status-' + info.kind;
  detailStatusText.textContent = info.text;
  detailTimer.textContent = detailTimerText(detailItem);
}

function refreshStatusLabels() {
  if (!grid) return;
  const now = Date.now();
  if (pruneExpiredItems(now)) {
    render({ animate: false });
    return;
  }
  grid.querySelectorAll('[data-status-index]').forEach((pill) => {
    const index = Number(pill.getAttribute('data-status-index'));
    const item = state.items[index];
    if (!item) return;
    const info = statusInfo(item, now);
    const text = pill.querySelector('[data-status-text]');
    if (text) text.textContent = info.text;
    pill.className = 'pill status-' + info.kind;
  });
  document.querySelectorAll('[data-deadline]').forEach((node) => {
    node.textContent = deadlineRemainingText(Number(node.getAttribute('data-deadline')), now);
  });
  updateDetailStatus();
}

function toggleParticipants(toggle) {
  const box = toggle.closest('.participants');
  if (!box) return;
  const revealed = box.classList.toggle('revealed');
  toggle.setAttribute('aria-expanded', String(revealed));
  toggle.setAttribute('aria-label', revealed ? 'Ẩn danh sách người tham gia' : 'Hiện danh sách người tham gia');
  const list = box.querySelector('.participant-list');
  if (list) list.setAttribute('aria-hidden', String(!revealed));
}

function cardHtml(item, index) {
  const detail = item.detail || {};
  const info = statusInfo(item);
  const names = participantNames(item);
  const thumb = safeUrl(imageUrl(item.thumbnail));
  const url = safeUrl(item.url);
  const points = detail.points ? String(detail.points).trim() : '';
  const thumbLabel = 'Mở chi tiết: ' + (item.title || 'hoạt động');

  const rows = [];
  const addRow = (iconName, label, value) => {
    if (!value) return;
    rows.push('<div class="info-row" style="--r:' + rows.length + '">' + icon(iconName, 'info-icon') + '<span class="info-label">' + label + '</span><span class="info-value">' + value + '</span></div>');
  };
  if (detail.timeRange) {
    addRow('clock', 'Thời gian', esc(detail.timeRange.start) + ' → ' + esc(detail.timeRange.end));
  }
  addRow('pin', 'Địa điểm', esc(detail.location));
  addRow('calendar', 'Hạn đăng ký', detail.registrationDeadline
    ? registrationDeadlineHtml(detail.registrationDeadline)
    : esc(detail.registrationWindow));

  const qrTiles = [];
  [['checkin', detail.checkinUrl], ['checkout', detail.checkoutUrl]].forEach(([kind, rawLink]) => {
    const link = redirectUrlFor(redirectCodeFor(rawLink));
    if (!link) return;
    qrTiles.push(
      '<button class="qr-tile" type="button" style="--q:' + qrTiles.length + '" data-kind="' + kind + '" data-qr-link="' + esc(link) + '" data-qr-kind="' + kind + '" data-qr-title="' + esc(item.title || '') + '" aria-label="Mở mã QR ' + QR_LABEL[kind] + '">' +
        '<img data-qr-src="' + esc(link) + '" data-qr-kind="' + kind + '" width="208" height="208" alt="" />' +
        '<span class="qr-copy"><strong><span class="qr-icon">' + icon(kind === 'checkin' ? 'arrowIn' : 'arrowOut') + '</span>' + QR_LABEL[kind] + '</strong><span>Nhấn để phóng to</span></span>' +
      '</button>'
    );
  });

  return (
    '<article class="card" style="--i:' + index + '">' +
      '<div class="thumb" role="button" tabindex="0" data-detail-index="' + index + '" aria-label="' + esc(thumbLabel) + '">' +
        '<div class="thumb-mark">' + icon('spark') + '</div>' +
        (thumb
          ? '<img class="thumb-bg" data-thumb src="' + esc(thumb) + '" alt="" aria-hidden="true" loading="lazy" decoding="async" />' +
            '<img class="thumb-img" data-thumb src="' + esc(thumb) + '" alt="" loading="lazy" decoding="async" />'
          : '') +
        '<div class="badges">' +
          '<span class="pill status-' + info.kind + '" data-status-index="' + index + '"><span class="dot"></span><span data-status-text>' + esc(info.text) + '</span></span>' +
          (points ? '<span class="pill points" title="Điểm tích lũy">' + icon('spark') + esc(points) + '</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="card-body">' +
        '<h2 class="card-title"><button type="button" class="title-link" data-detail-index="' + index + '">' + esc(item.title || 'Hoạt động') + '</button></h2>' +
        (rows.length ? '<div class="info">' + rows.join('') + '</div>' : '') +
        participantsMarkup(names) +
        (qrTiles.length ? '<div class="qr-group' + (qrTiles.length === 1 ? ' single' : '') + '">' + qrTiles.join('') + '</div>' : '') +
        '<div class="spacer"></div>' +
        '<a class="card-link" href="' + esc(url || '#') + '" target="_blank" rel="noopener">Xem trên cổng trường' + icon('external') + '</a>' +
      '</div>' +
    '</article>'
  );
}

function render(options) {
  const animate = !options || options.animate !== false;
  grid.classList.toggle('no-anim', !animate);
  pruneExpiredItems();
  if (!state.items.length) {
    closeDetail();
    renderState('empty');
    return;
  }
  const openId = detailItem && !detailModal.hidden ? detailItem.id : null;
  grid.innerHTML = state.items.map(cardHtml).join('');
  generateQRs();
  if (openId) {
    const index = state.items.findIndex((item) => item.id === openId);
    if (index >= 0) renderDetail(state.items[index]);
    else closeDetail();
  }
}

function qrDataUrl(link, kind, cellSize, quietModules) {
  const qr = qrcode(0, 'M');
  qr.addData(link);
  qr.make();

  const count = qr.getModuleCount();
  const cell = cellSize || 8;
  const quiet = quietModules == null ? QR_QUIET_MODULES : quietModules;
  const size = (count + quiet * 2) * cell;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D không khả dụng.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = QR_COLORS[kind] || QR_COLORS.checkin;
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) {
        ctx.fillRect((col + quiet) * cell, (row + quiet) * cell, cell, cell);
      }
    }
  }
  return canvas.toDataURL('image/png');
}

function generateQRs() {
  grid.querySelectorAll('img[data-qr-src]').forEach((img) => {
    const link = img.getAttribute('data-qr-src');
    if (!link) return;
    const tile = img.closest('.qr-tile');
    try {
      if (typeof qrcode !== 'function') throw new Error('QR library unavailable.');
      const kind = img.getAttribute('data-qr-kind') || 'checkin';
      img.src = qrDataUrl(link, kind, 8, QR_QUIET_MODULES);
      img.alt = 'Mã QR ' + (QR_LABEL[kind] || '');
    } catch {
      if (tile) tile.classList.add('failed');
    }
  });
}

function openQr(link, kind, title) {
  if (!link) return;
  const label = QR_LABEL[kind] || 'QR';
  let dataUrl;
  try {
    dataUrl = qrDataUrl(link, kind, 12, QR_QUIET_MODULES);
  } catch {
    toast('Không tạo được mã QR cho hoạt động này.', 'error');
    return;
  }

  const wasOpen = !qrModal.hidden;
  clearTimeout(modalTimer);
  modalTimer = null;
  qrModal.classList.remove('is-closing');
  if (!wasOpen) lastFocus = document.activeElement;
  qrModal.dataset.kind = kind || '';
  qrModalImg.src = dataUrl;
  qrModalImg.alt = 'Mã QR ' + label;
  qrModalTitle.textContent = title || ('Mã ' + label);
  qrModalKind.textContent = label;
  qrModalDot.className = 'dot';
  qrModalLink.href = link;
  qrModal.hidden = false;
  requestAnimationFrame(() => qrClose.focus());
}

function closeQr() {
  if (qrModal.hidden || qrModal.classList.contains('is-closing')) return;
  qrModal.classList.add('is-closing');
  clearTimeout(modalTimer);
  modalTimer = setTimeout(() => {
    qrModal.hidden = true;
    qrModal.classList.remove('is-closing');
    qrModalImg.removeAttribute('src');
    delete qrModal.dataset.kind;
    modalTimer = null;
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    lastFocus = null;
  }, reducedMotion.matches ? 0 : 180);
}

async function load(options) {
  const opts = options || {};
  const force = Boolean(opts.force);
  const silent = Boolean(opts.silent);
  if (state.loading) return;

  state.loading = true;
  clearTimeout(loadingRetryTimer);
  loadingRetryTimer = null;
  let keepLoading = false;
  const hadItems = state.items.length > 0;
  const scheduleRetry = (delay) => {
    clearTimeout(loadingRetryTimer);
    loadingRetryTimer = setTimeout(() => load({ silent: true }), delay);
  };
  const fail = (message, delay) => {
    if (hadItems) {
      toast(message, 'error', { force: force && !silent });
      return;
    }
    setLoadingStatus('Chờ chút, đang xử lý lỗi…');
    keepLoading = true;
    scheduleRetry(delay || 2500);
    toast(message, 'error');
  };

  if (grid) {
    grid.setAttribute('aria-busy', 'true');
    if (!hadItems) renderSkeleton();
  }
  if (refreshBtn) {
    refreshBtn.disabled = true;
    refreshBtn.classList.add('is-loading');
  }
  if (!hadItems) setLoadingStatus('Đang kết nối máy chủ…');

  try {
    const res = await fetch(apiUrl('/api/feed') + (force ? '?refresh=1' : ''), {
      cache: 'no-store',
      headers: { accept: 'application/json' }
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const isJson = contentType.includes('json');
    const data = isJson ? await res.json().catch(() => null) : null;

    if (res.status === 202) {
      if (hadItems) {
        scheduleRetry(Number(data && data.retryAfter) || 2000);
        return;
      }
      setLoadingStatus('Đang khởi động máy chủ…');
      keepLoading = true;
      scheduleRetry(Number(data && data.retryAfter) || 2000);
      return;
    }

    if (!res.ok) {
      if (data && data.code === 'NO_FEED') {
        fail('Phiên đăng nhập đã hết hạn. Chạy npm run login rồi làm mới.', 5000);
      } else if (data && data.code === 'RATE_LIMIT') {
        fail(data.error || 'Vui lòng đợi vài giây trước khi làm mới lại.', 3000);
      } else {
        fail((data && data.error) || 'Không tải được bảng tin.', 3000);
      }
      return;
    }

    if (!isJson || !data || !Array.isArray(data.items)) {
      fail('Dữ liệu bảng tin không hợp lệ.', 3000);
      return;
    }

    state.items = data.items;
    setFooterUpdated(data.updatedAt);
    render({ animate: !silent });
    if (force && !silent) toast('Đã làm mới bảng tin.', 'success');
  } catch {
    fail('Không kết nối được máy chủ. Đang thử lại…', 3000);
  } finally {
    if (!keepLoading) hideLoadingScreen();
    state.loading = false;
    if (grid) grid.removeAttribute('aria-busy');
    if (refreshBtn) {
      refreshBtn.disabled = false;
      refreshBtn.classList.remove('is-loading');
    }
  }
}

async function refreshFooterUpdated() {
  if (!footerUpdated) return;
  try {
    const res = await fetch(apiUrl('/api/status'), {
      cache: 'no-store',
      headers: { accept: 'application/json' },
    });
    const data = (res.headers.get('content-type') || '').includes('json')
      ? await res.json().catch(() => null)
      : null;
    const refresh = data && data.refresh;
    setFooterUpdated(refresh && (refresh.updatedAt || refresh.lastSuccessAt));
  } catch {}
}

async function refreshQueue() {
  try {
    const res = await fetch(apiUrl('/api/queue'), {
      cache: 'no-store',
      headers: { accept: 'application/json' },
    });
    const data = (res.headers.get('content-type') || '').includes('json')
      ? await res.json().catch(() => null)
      : null;
    if (!res.ok || !data || !data.ok || !data.queue) {
      if (footerQueue) footerQueue.hidden = true;
      if (queueValue) queueValue.textContent = '';
      return;
    }
    if (queueValue) queueValue.textContent = data.queue;
    if (footerQueue) footerQueue.hidden = false;
  } catch {
    if (footerQueue) footerQueue.hidden = true;
    if (queueValue) queueValue.textContent = '';
  }
}

const isActivities = Boolean(grid);

if (grid) {
  grid.addEventListener('click', (event) => {
    const tile = event.target.closest('[data-qr-link]');
    if (tile) {
      openQr(tile.getAttribute('data-qr-link'), tile.getAttribute('data-qr-kind'), tile.getAttribute('data-qr-title'));
      return;
    }
    const toggle = event.target.closest('.participant-toggle');
    if (toggle) {
      toggleParticipants(toggle);
      return;
    }
    const thumb = event.target.closest('[data-detail-index]');
    if (thumb) openDetail(Number(thumb.getAttribute('data-detail-index')));
  });

  grid.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const thumb = event.target.closest('[data-detail-index]');
    if (!thumb) return;
    event.preventDefault();
    openDetail(Number(thumb.getAttribute('data-detail-index')));
  });

  grid.addEventListener('error', (event) => {
    const img = event.target;
    if (!img || !img.matches || !img.matches('img[data-thumb]')) return;
    const thumb = img.closest('.thumb');
    if (!thumb) return;
    if (thumb.dataset.fallback !== '1') {
      thumb.dataset.fallback = '1';
      thumb.querySelectorAll('img[data-thumb]').forEach((node) => { node.src = 'assets/cover-default.webp'; });
      return;
    }
    thumb.classList.add('no-thumb');
    thumb.querySelectorAll('img[data-thumb]').forEach((node) => node.remove());
  }, true);
}

if (detailModal) {
  detailModal.addEventListener('click', (event) => {
    if (event.target.hasAttribute('data-detail-close')) {
      closeDetail();
      return;
    }
    const toggle = event.target.closest('.participant-toggle');
    if (toggle) {
      toggleParticipants(toggle);
      return;
    }
    const qr = event.target.closest('[data-detail-qr]');
    if (qr) openQr(qr.getAttribute('data-detail-qr'), qr.getAttribute('data-detail-qr-kind'), detailItem ? detailItem.title : '');
  });
}

if (detailHero) {
  detailHero.addEventListener('error', (event) => {
    if (event.target === detailHeroBg || event.target === detailHeroImg) detailHero.classList.add('no-thumb');
  }, true);
}

if (refreshBtn) refreshBtn.addEventListener('click', () => load({ force: true }));
if (qrClose && qrModal) {
  qrClose.addEventListener('click', closeQr);
  qrModal.addEventListener('click', (event) => {
    if (event.target.hasAttribute('data-close-modal')) closeQr();
  });
}
if (detailClose) detailClose.addEventListener('click', closeDetail);
if (qrModal || detailModal) {
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (qrModal && !qrModal.hidden) {
      closeQr();
      return;
    }
    if (detailModal && !detailModal.hidden) closeDetail();
  });
}

setupStarfield();
setUiEnabled(uiEnabled(), false);
if (uiToggle) {
  uiToggle.addEventListener('click', () => {
    if (uiEnabled()) setUiEnabled(false);
    else openUiWarning();
  });
}
if (uiWarningCancel) uiWarningCancel.addEventListener('click', () => uiWarning.close());
if (uiWarningConfirm) {
  uiWarningConfirm.addEventListener('click', () => {
    uiWarning.close();
    setUiEnabled(true);
  });
}

initNavIndicator();
loadContent();
if (isActivities) {
  stopLoadingTips = initLoadingTips();
  renderSkeleton();
  load();
  setInterval(refreshStatusLabels, 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshStatusLabels();
  });
  setInterval(() => {
    if (!document.hidden) load({ silent: true });
  }, 5 * 60 * 1000);
} else {
  hideLoadingScreen();
  initDonateWatermark();
  if (donateQr) {
    initDonateQr();
    loadLeaderboard();
  }
}
refreshQueue();
setInterval(refreshQueue, 10000);
refreshFooterUpdated();
setInterval(refreshFooterUpdated, 5 * 60 * 1000);

