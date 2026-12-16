(function () {
  const E = window.SnakeEngine, Sfx = window.SnakeSfx;
  const VERSION = '2.0.0';
  const CHANGELOG = [
    { v: '2.0.0', date: '2026-12-16', items: ['霓虹视觉重构：引擎/音效/界面模块化拆分', '三档难度（休闲/标准/大师），速度曲线与得分倍率各异', '最高分按难度持久化，新纪录结算徽标', 'WebAudio 合成音效 + 静音键（M）', '暂停层（P/Esc/失焦自动暂停）、页内结算层', '版本面板与 NEW 徽标', '键盘 + 滑动 + 屏上方向键三输入，移动端底部 chip 布局'] },
    { v: '1.1.0', date: '2026-11-01', items: ['经典单文件版：20×20 网格、吃食物加速、撞墙/撞己结束、填满通关'] }
  ];
  const $ = id => document.getElementById(id);
  const canvas = $('board'), ctx = canvas.getContext('2d');
  const menuOv = $('menuOv'), pauseOv = $('pauseOv'), overOv = $('overOv'), verOv = $('verOv');

  let S = E.create('normal');
  let selDiff = 'normal';
  let running = false, started = false, paused = false;
  let elapsed = 0, acc = 0, lastTs = 0, deathAt = 0, overToken = 0;
  let particles = [];
  let size = 0, cell = 0;
  const bests = {};
  for (const id of Object.keys(E.DIFFS)) {
    const v = parseInt(localStorage.getItem('snakeBest_' + id) || '0', 10);
    bests[id] = isNaN(v) ? 0 : v;
  }

  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }
  function fmtTime(ms) {
    const s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function resize() {
    const wrap = $('boardWrap');
    size = Math.max(200, Math.min(wrap.clientWidth, wrap.clientHeight, 640));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = size / E.GRID;
  }

  function updateHud() {
    const b = bests[S.diff.id];
    $('scoreEl').textContent = S.score;
    $('bestEl').textContent = b;
    $('lenEl').textContent = S.snake.length;
    $('speedEl').textContent = (1000 / S.speed).toFixed(1) + ' 格/秒';
    $('diffEl').textContent = S.diff.name;
    $('chipScore').textContent = S.score;
    $('chipBest').textContent = b;
    $('chipLen').textContent = S.snake.length;
  }

  function syncDiffCards() {
    document.querySelectorAll('.diffCard').forEach(c => {
      c.classList.toggle('sel', c.dataset.diff === selDiff);
    });
    document.querySelectorAll('[data-best]').forEach(em => {
      em.textContent = bests[em.dataset.best];
    });
  }

  function spawnParticles(gx, gy) {
    const x = gx * cell + cell / 2, y = gy * cell + cell / 2;
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2, v = 0.06 + Math.random() * 0.14;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 420, max: 420, color: i % 2 ? '#ff2d78' : '#a3e635' });
    }
  }

  function applyEvent(ev) {
    if (!ev) return;
    if (ev.die) { finish(false); return; }
    if (ev.eat) {
      Sfx.eat();
      spawnParticles(S.snake[0].x, S.snake[0].y);
      updateHud();
      if (ev.win) finish(true);
    }
  }

  function finish(win) {
    running = false;
    paused = false;
    hide(pauseOv);
    $('pauseBtn').disabled = true;
    deathAt = performance.now();
    const id = S.diff.id, record = S.score > bests[id];
    if (record) {
      bests[id] = S.score;
      localStorage.setItem('snakeBest_' + id, String(S.score));
    }
    $('overTitle').textContent = win ? '🏆 通关！' : '游戏结束';
    $('overReason').textContent = win ? '你填满了整个棋盘，蛇神降临！'
      : S.reason === 'wall' ? '撞上了墙壁' : '咬到了自己';
    $('recordBadge').classList.toggle('hidden', !record);
    $('overScore').textContent = S.score;
    $('overLen').textContent = S.snake.length;
    $('overEaten').textContent = S.eaten;
    $('overTime').textContent = fmtTime(elapsed);
    $('overBest').textContent = bests[id];
    updateHud();
    syncDiffCards();
    if (win) Sfx.win(); else Sfx.die();
    if (record) setTimeout(() => Sfx.record(), 350);
    const tok = ++overToken;
    setTimeout(() => { if (tok === overToken) show(overOv); }, 900);
  }

  function start(diffId) {
    overToken++;
    S = E.create(diffId || selDiff);
    selDiff = S.diff.id;
    running = true; started = true; paused = false;
    elapsed = 0; acc = 0; lastTs = 0; particles = [];
    hide(menuOv); hide(pauseOv); hide(overOv); hide(verOv);
    $('pauseBtn').disabled = false;
    $('pauseBtn').textContent = '暂停';
    Sfx.unlock(); Sfx.start();
    updateHud();
  }

  function restart() { start(S.diff.id); }

  function togglePause() {
    if (!started || S.dead || S.won || !running && !paused) return;
    paused = !paused;
    $('pauseBtn').textContent = paused ? '继续' : '暂停';
    if (paused) { show(pauseOv); Sfx.pause(); } else hide(pauseOv);
  }

  function openMenu() {
    overToken++;
    running = false; paused = false; started = false;
    hide(pauseOv); hide(overOv); hide(verOv);
    $('pauseBtn').disabled = true;
    $('pauseBtn').textContent = '暂停';
    syncDiffCards();
    show(menuOv);
  }

  function openVer() {
    if (running && !paused) togglePause();
    localStorage.setItem('snakeSeenVersion', VERSION);
    $('newBadge').classList.add('hidden');
    $('menuNewBadge').classList.add('hidden');
    const box = $('verCards');
    box.innerHTML = '';
    for (const c of CHANGELOG) {
      const card = document.createElement('div');
      card.className = 'verCard' + (c.v === VERSION ? ' current' : '');
      const h = document.createElement('h4');
      h.textContent = 'v' + c.v;
      const t = document.createElement('time');
      t.textContent = c.date;
      h.appendChild(t);
      const ul = document.createElement('ul');
      for (const it of c.items) {
        const li = document.createElement('li');
        li.textContent = it;
        ul.appendChild(li);
      }
      card.appendChild(h); card.appendChild(ul);
      box.appendChild(card);
    }
    show(verOv);
  }

  function toggleMute() {
    Sfx.setMuted(!Sfx.isMuted());
    const m = Sfx.isMuted();
    $('muteBtn').textContent = m ? '🔇' : '🔊';
    $('muteBtn').setAttribute('aria-pressed', String(m));
    if (!m) Sfx.click();
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function lerpColor(t) {
    const a = [34, 211, 238], b = [59, 130, 246];
    const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
    return 'rgb(' + c.join(',') + ')';
  }

  function draw(ts) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#070b16';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(34,211,238,.055)';
    ctx.lineWidth = 1;
    for (let i = 1; i < E.GRID; i++) {
      const p = i * cell;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
    }
    if (S.food) {
      const fx = S.food.x * cell + cell / 2, fy = S.food.y * cell + cell / 2;
      const r = cell * 0.32 * (1 + 0.12 * Math.sin(ts / 180));
      ctx.save();
      ctx.shadowColor = '#ff2d78'; ctx.shadowBlur = 14;
      const g = ctx.createRadialGradient(fx, fy, r * 0.2, fx, fy, r);
      g.addColorStop(0, '#ff8fb3'); g.addColorStop(1, '#ff2d78');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(fx, fy, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const n = S.snake.length;
    for (let i = n - 1; i >= 0; i--) {
      const s = S.snake[i];
      const x = s.x * cell + 1.5, y = s.y * cell + 1.5, w = cell - 3;
      if (i === 0) {
        ctx.save();
        ctx.shadowColor = '#a3e635'; ctx.shadowBlur = 12;
        ctx.fillStyle = S.dead ? '#f43f5e' : '#a3e635';
        rr(x, y, w, w, w * 0.3); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#05070f';
        const d = S.dir, px = -d.y, py = d.x;
        const cx = x + w / 2 + d.x * w * 0.18, cy = y + w / 2 + d.y * w * 0.18;
        const er = Math.max(1.4, w * 0.09);
        ctx.beginPath(); ctx.arc(cx + px * w * 0.2, cy + py * w * 0.2, er, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx - px * w * 0.2, cy - py * w * 0.2, er, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = S.dead ? 'rgba(244,63,94,.55)' : lerpColor(i / Math.max(1, n - 1));
        rr(x, y, w, w, w * 0.26); ctx.fill();
      }
    }
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (S.dead && ts - deathAt < 420) {
      ctx.fillStyle = 'rgba(244,63,94,' + (0.32 * (1 - (ts - deathAt) / 420)).toFixed(3) + ')';
      ctx.fillRect(0, 0, size, size);
    }
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(100, ts - lastTs);
    lastTs = ts;
    if (running && !paused && !S.dead && !S.won) {
      elapsed += dt; acc += dt;
      let guard = 0;
      while (acc >= S.speed && guard++ < 8) {
        acc -= S.speed;
        applyEvent(E.step(S));
        if (S.dead || S.won) break;
      }
    }
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0);
    draw(ts);
    requestAnimationFrame(loop);
  }

  function turn(name) {
    if (!running || paused) return;
    if (E.setDir(S, name)) Sfx.turn();
  }

  document.addEventListener('keydown', e => {
    const k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
    if (!verOv.classList.contains('hidden')) {
      if (k === 'Escape' || k === 'Enter') hide(verOv);
      return;
    }
    if (!menuOv.classList.contains('hidden')) {
      if (k === 'Enter') start();
      return;
    }
    if (!overOv.classList.contains('hidden')) {
      if (k === 'Enter') restart();
      return;
    }
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
    if (map[k]) { turn(map[k]); return; }
    if (e.repeat) return;
    if (k === 'p' || k === 'P' || k === 'Escape') togglePause();
    else if (k === 'r' || k === 'R') restart();
    else if (k === 'm' || k === 'M') toggleMute();
  });

  let touchStart = null;
  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    Sfx.unlock();
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: false });
  canvas.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  canvas.addEventListener('touchend', e => {
    e.preventDefault();
    if (!touchStart) return;
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 'right' : 'left');
    else turn(dy > 0 ? 'down' : 'up');
  }, { passive: false });

  document.querySelectorAll('.dbtn').forEach(b => {
    b.addEventListener('pointerdown', e => { e.preventDefault(); Sfx.unlock(); turn(b.dataset.dir); });
  });

  document.querySelectorAll('.diffCard').forEach(c => {
    c.addEventListener('click', () => { selDiff = c.dataset.diff; Sfx.click(); syncDiffCards(); });
  });
  $('startBtn').addEventListener('click', () => start());
  $('pauseBtn').addEventListener('click', togglePause);
  $('restartBtn').addEventListener('click', () => { Sfx.unlock(); restart(); });
  $('resumeBtn').addEventListener('click', togglePause);
  $('pauseRestartBtn').addEventListener('click', restart);
  $('pauseMenuBtn').addEventListener('click', openMenu);
  $('againBtn').addEventListener('click', restart);
  $('overMenuBtn').addEventListener('click', openMenu);
  $('muteBtn').addEventListener('click', toggleMute);
  $('verBtn').addEventListener('click', openVer);
  $('menuVerBtn').addEventListener('click', openVer);
  $('verCloseBtn').addEventListener('click', () => hide(verOv));
  window.addEventListener('resize', resize);
  window.addEventListener('blur', () => { if (running && !paused) togglePause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && running && !paused) togglePause(); });

  if (Sfx.isMuted()) {
    $('muteBtn').textContent = '🔇';
    $('muteBtn').setAttribute('aria-pressed', 'true');
  }
  if (localStorage.getItem('snakeSeenVersion') !== VERSION) {
    $('newBadge').classList.remove('hidden');
    $('menuNewBadge').classList.remove('hidden');
  }
  $('verBtn').firstChild.textContent = 'v' + VERSION;
  syncDiffCards();
  resize();
  updateHud();
  requestAnimationFrame(loop);

  window.Snake = {
    get S() { return S; },
    VERSION, bests,
    start, restart, openMenu, openVer, toggleMute,
    pause: togglePause,
    setDiff(id) { selDiff = id; syncDiffCards(); },
    turn,
    stepOnce() { applyEvent(E.step(S)); },
    setState(o) { Object.assign(S, o); S.queue = []; updateHud(); },
    isRunning() { return running && !paused; },
    isOver() { return S.dead || S.won; },
    elapsed() { return elapsed; }
  };
})();