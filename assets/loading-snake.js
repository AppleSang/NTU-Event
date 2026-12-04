(function () {
  const canvas = document.getElementById('loadingSnakeCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const screen = document.getElementById('loadingScreen');
  const overlay = document.getElementById('loadingSnakeOverlay');
  const overlayTitle = document.getElementById('loadingSnakeTitle');
  const overlayText = document.getElementById('loadingSnakeText');
  const startButton = document.getElementById('loadingSnakeStart');
  const scoreEl = document.getElementById('loadingSnakeScore');

  const GRID = 18;
  const CELL = Math.floor(canvas.width / GRID);
  const STEP_MS = 150;
  const START_LENGTH = 3;

  let snake = [];
  let direction = { x: 1, y: 0 };
  let pendingDirection = { x: 1, y: 0 };
  let food = { x: 0, y: 0 };
  let score = 0;
  let running = false;
  let gameOver = false;
  let stopped = false;
  let timer = 0;
  let touchStart = null;

  function setScore() {
    if (scoreEl) scoreEl.textContent = String(score);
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
    ctx.fillStyle = color;
    ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
  }

  function draw() {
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

  function resetSnake() {
    const mid = Math.floor(GRID / 2);
    snake = [];
    for (let i = 0; i < START_LENGTH; i += 1) {
      snake.push({ x: mid - i, y: mid });
    }
    direction = { x: 1, y: 0 };
    pendingDirection = { x: 1, y: 0 };
    score = 0;
    gameOver = false;
    setScore();
    placeFood();
    draw();
  }

  function setDirection(next) {
    if (!running) return;
    if (next.x === -direction.x && next.y === -direction.y) return;
    pendingDirection = next;
  }

  function endGame() {
    running = false;
    gameOver = true;
    clearInterval(timer);
    if (overlay) overlay.hidden = false;
    if (overlayTitle) overlayTitle.textContent = 'Kết thúc';
    if (overlayText) overlayText.textContent = 'Bạn được ' + score + ' điểm. Thử lại nhé!';
    if (startButton) startButton.textContent = 'Chơi lại';
  }

  function tick() {
    if (!running) return;
    direction = pendingDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    if (head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID) return endGame();
    if (snake.some((part) => part.x === head.x && part.y === head.y)) return endGame();
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score += 10;
      setScore();
      placeFood();
    } else {
      snake.pop();
    }
    draw();
  }

  function startGame() {
    if (stopped) return;
    resetSnake();
    running = true;
    clearInterval(timer);
    timer = setInterval(tick, STEP_MS);
    if (overlay) overlay.hidden = true;
    if (startButton) startButton.textContent = 'Chơi lại';
  }

  function pauseGame() {
    if (!running) return;
    running = false;
    clearInterval(timer);
    if (overlay) overlay.hidden = false;
    if (overlayTitle) overlayTitle.textContent = 'Tạm dừng';
    if (overlayText) overlayText.textContent = 'Bấm chơi tiếp khi quay lại.';
    if (startButton) startButton.textContent = 'Chơi tiếp';
  }

  function stop() {
    stopped = true;
    running = false;
    clearInterval(timer);
    timer = 0;
  }

  document.addEventListener('keydown', (event) => {
    if (!running || stopped) return;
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

  canvas.addEventListener('touchstart', (event) => {
    if (!running || stopped) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });

  canvas.addEventListener('touchend', (event) => {
    if (!touchStart || !running || stopped) return;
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
    if (document.hidden) pauseGame();
  });

  if (startButton) {
    startButton.addEventListener('click', () => {
      if (stopped) return;
      if (gameOver) {
        startGame();
        return;
      }
      running = true;
      clearInterval(timer);
      timer = setInterval(tick, STEP_MS);
      if (overlay) overlay.hidden = true;
    });
  }

  if (screen && screen.classList.contains('is-hidden')) return;
  startGame();
  window.NTULoadingSnake = { stop };
})();
