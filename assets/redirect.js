const API_BASE = window.NTU_API_BASE !== undefined ? window.NTU_API_BASE : 'http://127.0.0.1:12345';
const BLOCKED_URL = 'https://www.youtube.com/watch?v=mE22IOUbBCc';
const apiUrl = (path) => API_BASE + path;
function redirectIfBlocked(res) {
  if (res && res.type === 'opaqueredirect') {
    window.location.replace(BLOCKED_URL);
    return true;
  }
  return false;
}
const params = new URLSearchParams(location.search);
const rawCode = params.get('code') || '';

function parseEventCode(value) {
  let code = String(value || '').trim();
  if (!code) return null;
  if (/^https?:\/\//i.test(code)) {
    try {
      code = new URL(code).searchParams.get('hdnk') || '';
    } catch {
      return null;
    }
  } else if (code.includes('hdnk=')) {
    code = code.slice(code.indexOf('hdnk=') + 'hdnk='.length);
  }
  try {
    code = decodeURIComponent(code);
  } catch {}
  code = code.replace(/\s+/g, '');
  if (code.startsWith('hdnk')) code = code.slice(4);
  if (!code) return null;

  const padded = code
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(code.length / 4) * 4, '=');

  let decoded = '';
  try {
    decoded = atob(padded);
  } catch {
    return null;
  }

  const match = /^(in|out)(\d+)$/.exec(decoded);
  if (!match) return null;
  return {
    code,
    kind: match[1] === 'out' ? 'checkout' : 'checkin',
    eventId: match[2],
  };
}

const codeInfo = parseEventCode(rawCode);
const kind = codeInfo ? codeInfo.kind : 'checkin';
const target = codeInfo
  ? 'https://qr-ntu.connections.com.vn/?hdnk=hdnk' + codeInfo.code
  : '';

const redirectEvent = document.getElementById('redirectEvent');
const redirectKind = document.getElementById('redirectKind');
const redirectTitle = document.getElementById('redirectTitle');
const redirectStatus = document.getElementById('redirectStatus');
const redirectMeter = document.getElementById('redirectMeter');
const redirectQueue = document.getElementById('redirectQueue');
const redirectError = document.getElementById('redirectError');
const welcomeOverlay = document.getElementById('welcomeOverlay');
const queueWarning = document.getElementById('queueWarning');
const warningQueue = document.getElementById('warningQueue');
const queueWarningClose = document.getElementById('queueWarningClose');

let eventTitle = '';
let titleAttempts = 0;
let welcomeDone = false;
let lastQueue = null;
let warningDismissed = false;
let warningWasFull = false;
let redirecting = false;
let fatal = false;
let queueTimer = 0;
let fallbackTimer = 0;

function applyEventTitle(title) {
  eventTitle = String(title || '').trim();
  redirectEvent.textContent = eventTitle || 'Hoạt động NTU';
  document.title = (kind === 'checkout' ? 'Check-out' : 'Check-in') +
    (eventTitle ? ' · ' + eventTitle : '') + ' · NTU-Event';
}

function goHomeSoon(message, heading) {
  if (fatal) return;
  fatal = true;
  clearInterval(queueTimer);
  clearTimeout(fallbackTimer);
  queueWarning.hidden = true;
  showError(message + ' Để quay lại trang chủ ấn nút bên dưới');
  redirectTitle.textContent = heading || 'Snake';
  redirectStatus.textContent = 'Vì link bị hỏng rồi nên không chuyển đi đâu cả, bạn lướt xuống dưới đi!';
  redirectKind.textContent = 'Mini Game';
  welcomeOverlay.classList.add('is-hidden');
  fallbackTimer = setTimeout(() => location.replace('index.html'), 567890);
}

async function loadEventTitle() {
  if (!codeInfo || eventTitle || fatal) return;
  if (titleAttempts >= 8) {
    goHomeSoon('Không lấy được thông tin sự kiện.');
    return;
  }
  titleAttempts += 1;
  try {
    const res = await fetch(apiUrl('/api/event?code=' + encodeURIComponent(codeInfo.code)), {
      cache: 'no-store',
      redirect: 'manual',
      headers: { accept: 'application/json' },
    });
    if (redirectIfBlocked(res)) return;
    const data = (res.headers.get('content-type') || '').includes('json')
      ? await res.json().catch(() => null)
      : null;
    if (fatal) return;
    if (data && data.title) {
      applyEventTitle(data.title);
      return;
    }
    if (res.status === 202 || res.status >= 500) {
      setTimeout(loadEventTitle, 2000);
      return;
    }
    goHomeSoon('Không tìm thấy sự kiện cho mã này.');
  } catch {
    if (fatal) return;
    if (titleAttempts >= 8) {
      goHomeSoon('Không kết nối được máy chủ để lấy thông tin sự kiện.');
      return;
    }
    setTimeout(loadEventTitle, 3000);
  }
}

applyEventTitle('');
redirectKind.textContent = kind === 'checkout' ? 'Check-out' : 'Check-in';

function showError(message) {
  redirectError.hidden = false;
  redirectError.textContent = message;
}

function hideError() {
  redirectError.hidden = true;
  redirectError.textContent = '';
}

function updateQueueView(queue) {
  const first = Number.parseInt(String(queue || '').split('/')[0], 10);
  if (!Number.isFinite(first) || first < 0) return null;
  lastQueue = queue;
  redirectQueue.textContent = queue;
  redirectMeter.style.width = first === 0 ? '100%' : Math.min(92, 24 + first * 6) + '%';

  if (first === 0) {
    redirectTitle.textContent = 'Đã đến lượt của bạn';
    redirectStatus.textContent = 'Đang chuyển bạn đến trang điểm danh…';
    queueWarning.hidden = true;
    warningWasFull = false;
  } else if (first > 1) {
    redirectTitle.textContent = 'Đang chờ đến lượt';
    redirectStatus.textContent = 'Hàng chờ hiện đang đầy. Bạn vui lòng đợi thêm, trang sẽ tự chuyển khi đến lượt.';
    if (welcomeDone && !warningDismissed) {
      warningQueue.textContent = String(first);
      queueWarning.hidden = false;
    }
    if (!warningWasFull) {
      warningDismissed = false;
      warningWasFull = true;
    }
  } else {
    redirectTitle.textContent = 'Đang chờ đến lượt';
    redirectStatus.textContent = 'Bạn đang ở vị trí tiếp theo. Vui lòng chờ trong giây lát.';
    queueWarning.hidden = true;
    warningWasFull = false;
  }
  return first;
}

function maybeRedirect() {
  if (fatal || !welcomeDone || redirecting || !target) return;
  const queue = lastQueue;
  if (queue === null) return;
  const first = Number.parseInt(String(queue).split('/')[0], 10);
  if (first === 0) {
    redirecting = true;
    queueWarning.hidden = true;
    location.replace(target);
  }
}

async function refreshQueue() {
  if (fatal) return;
  try {
    const res = await fetch(apiUrl('/api/queue'), {
      cache: 'no-store',
      redirect: 'manual',
      headers: { accept: 'application/json' },
    });
    if (redirectIfBlocked(res)) return;
    const data = (res.headers.get('content-type') || '').includes('json')
      ? await res.json().catch(() => null)
      : null;
    if (fatal) return;
    if (!res.ok || !data || !data.ok || !data.queue) throw new Error('Queue unavailable.');
    hideError();
    const first = updateQueueView(String(data.queue));
    if (first === null) throw new Error('Invalid queue value.');
    maybeRedirect();
  } catch {
    if (fatal) return;
    redirectQueue.textContent = '—';
    goHomeSoon('Không lấy được hàng chờ.', 'Không thể kết nối hàng chờ');
  }
}

setTimeout(() => {
  welcomeDone = true;
  welcomeOverlay.classList.add('is-hidden');
  if (lastQueue !== null) {
    const first = Number.parseInt(String(lastQueue).split('/')[0], 10);
    if (first > 1 && !warningDismissed) {
      warningQueue.textContent = String(first);
      queueWarning.hidden = false;
      warningWasFull = true;
    }
  }
  maybeRedirect();
}, 5000);

queueWarningClose?.addEventListener('click', () => {
  queueWarning.hidden = true;
  warningDismissed = true;
});

if (!target) {
  goHomeSoon('Liên kết điểm danh không hợp lệ hoặc bị thiếu.');
} else {
  loadEventTitle();
  refreshQueue();
  queueTimer = setInterval(refreshQueue, 5000);
}

/* Snake game */
const canvas = document.getElementById('snakeCanvas');
const ctx = canvas?.getContext('2d');
const overlay = document.getElementById('snakeOverlay');
const overlayTitle = document.getElementById('snakeOverlayTitle');
const overlayText = document.getElementById('snakeOverlayText');
const startButton = document.getElementById('snakeStart');
const scoreEl = document.getElementById('snakeScore');

const GRID = 18;
const CELL = canvas ? Math.floor(canvas.width / GRID) : 20;
const STEP_MS = 140;
const START_LENGTH = 3;

let snake = [];
let direction = { x: 1, y: 0 };
let pendingDirection = { x: 1, y: 0 };
let food = { x: 0, y: 0 };
let score = 0;
let running = false;
let gameOver = false;
let gameTimer = 0;
let touchStart = null;

function resetSnake() {
  const mid = Math.floor(GRID / 2);
  snake = [];
  for (let i = 0; i < START_LENGTH; i += 1) {
    snake.push({ x: mid - i, y: mid });
  }
  direction = { x: 1, y: 0 };
  pendingDirection = { x: 1, y: 0 };
  score = 0;
  scoreEl.textContent = '0';
  placeFood();
  draw();
}

function placeFood() {
  const free = [];
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      if (!snake.some((part) => part.x === x && part.y === y)) free.push({ x, y });
    }
  }
  food = free.length ? free[Math.floor(Math.random() * free.length)] : { x: 0, y: 0 };
}

function drawCell(x, y, color) {
  if (!ctx) return;
  ctx.fillStyle = color;
  ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
}

function draw() {
  if (!ctx) return;
  ctx.fillStyle = '#9bbc0f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(33, 59, 24, 0.12)';
  for (let x = 0; x <= GRID; x += 1) ctx.fillRect(x * CELL, 0, 1, canvas.height);
  for (let y = 0; y <= GRID; y += 1) ctx.fillRect(0, y * CELL, canvas.width, 1);
  drawCell(food.x, food.y, '#213b18');
  snake.forEach((part, index) => {
    drawCell(part.x, part.y, index === 0 ? '#0f380f' : '#306230');
  });
}

function setDirection(next) {
  if (!running) return;
  if (next.x === -direction.x && next.y === -direction.y) return;
  pendingDirection = next;
}

function tick() {
  if (!running) return;
  direction = pendingDirection;
  const head = {
    x: (snake[0].x + direction.x + GRID) % GRID,
    y: (snake[0].y + direction.y + GRID) % GRID,
  };
  if (snake.some((part) => part.x === head.x && part.y === head.y)) return endGame();
  snake.unshift(head);
  if (head.x === food.x && head.y === food.y) {
    score += 10;
    scoreEl.textContent = String(score);
    placeFood();
  } else {
    snake.pop();
  }
  draw();
}

function startGame() {
  resetSnake();
  running = true;
  gameOver = false;
  overlay.hidden = true;
  clearInterval(gameTimer);
  gameTimer = setInterval(tick, STEP_MS);
}

function endGame() {
  running = false;
  gameOver = true;
  clearInterval(gameTimer);
  overlay.hidden = false;
  overlayTitle.textContent = 'Kết thúc';
  overlayText.textContent = 'Bạn được ' + score + ' điểm. Thử lại nhé!';
  startButton.textContent = 'Chơi lại';
}

document.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'ArrowUp' || key === 'w' || key === 'W') {
    event.preventDefault();
    setDirection({ x: 0, y: -1 });
  } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
    event.preventDefault();
    setDirection({ x: 0, y: 1 });
  } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
    event.preventDefault();
    setDirection({ x: -1, y: 0 });
  } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
    event.preventDefault();
    setDirection({ x: 1, y: 0 });
  }
});

canvas?.addEventListener('touchstart', (event) => {
  const touch = event.changedTouches[0];
  if (!touch) return;
  touchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });

canvas?.addEventListener('touchend', (event) => {
  if (!touchStart) return;
  const touch = event.changedTouches[0];
  if (!touch) return;
  const dx = touch.clientX - touchStart.x;
  const dy = touch.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    setDirection({ x: dx > 0 ? 1 : -1, y: 0 });
  } else {
    setDirection({ x: 0, y: dy > 0 ? 1 : -1 });
  }
}, { passive: true });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && running) {
    running = false;
    clearInterval(gameTimer);
    overlay.hidden = false;
    overlayTitle.textContent = 'Tạm dừng';
    overlayText.textContent = 'Bấm chơi tiếp khi quay lại.';
    startButton.textContent = 'Chơi tiếp';
  }
});

startButton?.addEventListener('click', () => {
  if (running) return;
  if (gameOver) {
    startGame();
    return;
  }
  running = true;
  overlay.hidden = true;
  startButton.textContent = 'Chơi lại';
  clearInterval(gameTimer);
  gameTimer = setInterval(tick, STEP_MS);
});

resetSnake();
