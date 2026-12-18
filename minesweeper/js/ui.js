(function () {
  const E = window.MineEngine, Sfx = window.MineSfx;
  const VERSION = '1.0.0';
  const CHANGELOG = [
    { v: '1.0.0', date: '2026-12-17', items: ['霓虹扫雷首版：引擎/音效/界面模块化拆分', '三档难度（9×9·10 雷 / 16×16·40 雷 / 30×16·99 雷），移动端大师档自动转置为 16×30', '首点保护（首格及八邻必无雷）+ 零区洪泛展开与级联动画', '插旗（右键/长按/旗标模式）、双击数字快速开（chord）、键盘光标', '计时 + 最佳成绩按难度持久化 + 新纪录徽标；暂停遮罩防偷看', '触雷爆震 + 火花 + 全盘揭雷；通关自动插旗 + 扫光', 'WebAudio 合成音效 + 静音键（M）；页内结算层；版本面板与 NEW 徽标', '键盘 + 点按 + 长按三输入，移动端底部 chip 布局'] }
  ];
  const $ = id => document.getElementById(id);
  const boardEl = $('board'), sparksLayer = $('sparks');
  const menuOv = $('menuOv'), overOv = $('overOv'), pauseOv = $('pauseOv'), verOv = $('verOv');
  let cellEls = [];

  let S = E.create('casual');
  let selDiff = 'casual';
  let cursor = 0, flagMode = false, paused = false;
  let tAcc = 0, tStart = 0, running = false;
  let overToken = 0, press = null;
  let lastFlag = { i: -1, t: 0, src: '' };
  const bests = {};
  for (const id of Object.keys(E.DIFFS)) {
    const v = parseInt(localStorage.getItem('minesBest_' + id) || '', 10);
    bests[id] = isNaN(v) ? null : v;
  }

  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }
  function anyOv() { return [menuOv, overOv, pauseOv, verOv].some(o => !o.classList.contains('hidden')); }
  function elapsed() { return tAcc + (running ? (performance.now() - tStart) / 1000 : 0); }
  function fmt(s) {
    if (s == null) return '—';
    const t = Math.max(0, Math.floor(s));
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  }
  function startTimer() { if (!running && S.started && !S.over) { running = true; tStart = performance.now(); } }
  function stopTimer() { tAcc = elapsed(); running = false; }

  function buildBoard() {
    boardEl.style.gridTemplateColumns = 'repeat(' + S.cols + ',1fr)';
    boardEl.style.aspectRatio = S.cols + ' / ' + S.rows;
    boardEl.innerHTML = '';
    cellEls = [];
    for (let i = 0; i < S.cells.length; i++) {
      const el = document.createElement('div');
      el.className = 'cell';
      el.dataset.i = i;
      const g = document.createElement('span');
      g.className = 'glyph';
      el.appendChild(g);
      boardEl.appendChild(el);
      cellEls.push(el);
    }
    sizeCells();
  }

  function sizeCells() {
    const wr = $('boardWrap').getBoundingClientRect();
    const ar = S.cols / S.rows;
    const w = Math.max(120, Math.min(wr.width, wr.height * ar, 640));
    boardEl.style.width = w + 'px';
    boardEl.style.setProperty('--cs', (w / S.cols) + 'px');
  }

  function renderCell(i, anim) {
    const c = S.cells[i], el = cellEls[i];
    if (!el) return;
    let cls = 'cell';
    let txt = '';
    if (c.st === 1) {
      cls += ' cOpen';
      if (c.m) { cls += ' cMine'; if (i === S.exploded) cls += ' cBoom'; }
      else if (c.n > 0) { cls += ' n' + c.n; txt = String(c.n); }
    } else if (c.st === 2) {
      cls += ' cFlag';
      if (S.over && !S.won && !c.m) cls += ' cWrong';
    }
    if (i === cursor && !S.over) cls += ' cCursor';
    if (anim) cls += ' ' + anim;
    el.className = cls;
    el.firstChild.textContent = txt;
  }

  function renderAll() { for (let i = 0; i < S.cells.length; i++) renderCell(i); }

  function updateHud() {
    const left = S.mines - S.flags;
    const b = bests[S.diff.id];
    const safe = S.cells.length - S.mines;
    const prog = Math.round(S.opened / safe * 100);
    $('minesEl').textContent = left;
    $('timeEl').textContent = fmt(elapsed());
    $('bestEl').textContent = fmt(b);
    $('progEl').textContent = prog + '%';
    $('diffEl').textContent = S.diff.name;
    $('chipMines').textContent = left;
    $('chipTime').textContent = fmt(elapsed());
    $('chipBest').textContent = fmt(b);
    $('flagBtn').setAttribute('aria-pressed', String(flagMode));
    $('flagBtn').classList.toggle('on', flagMode);
    $('pauseBtn').textContent = paused ? '▶' : '⏸';
  }

  function syncDiffCards() {
    document.querySelectorAll('.diffCard').forEach(c => c.classList.toggle('sel', c.dataset.diff === selDiff));
    document.querySelectorAll('[data-best]').forEach(em => { em.textContent = fmt(bests[em.dataset.best]); });
  }

  function sparks(i) {
    const el = cellEls[i];
    const r = el.getBoundingClientRect(), br = sparksLayer.getBoundingClientRect();
    const cx = r.left - br.left + r.width / 2, cy = r.top - br.top + r.height / 2;
    for (let k = 0; k < 10; k++) {
      const s = document.createElement('div');
      s.className = 'spark';
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 60;
      s.style.left = cx + 'px'; s.style.top = cy + 'px';
      s.style.setProperty('--dx', Math.cos(a) * d + 'px');
      s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      s.addEventListener('animationend', () => s.remove());
      sparksLayer.appendChild(s);
    }
  }

  function revealMines() {
    let k = 0;
    for (let i = 0; i < S.cells.length; i++) {
      if (S.cells[i].m || S.cells[i].st === 2) {
        const idx = i, delay = k++ * 26;
        setTimeout(() => renderCell(idx, 'pop'), delay);
      }
    }
  }

  function applyOpen(ev) {
    ev.opened.forEach((idx, k) => {
      setTimeout(() => renderCell(idx, 'pop'), Math.min(k * 14, 260));
    });
    if (ev.opened.length > 3) Sfx.cascade(); else Sfx.open();
    updateHud();
    if (ev.hit) {
      stopTimer();
      boardEl.classList.add('shake');
      $('flash').classList.add('go');
      sparks(ev.opened[0]);
      Sfx.boom();
      setTimeout(() => { boardEl.classList.remove('shake'); $('flash').classList.remove('go'); }, 600);
      revealMines();
      const tok = ++overToken;
      setTimeout(() => { if (tok === overToken) finish(); }, 1000);
    } else if (ev.won) {
      stopTimer();
      boardEl.classList.add('sweep');
      renderAll();
      Sfx.win();
      const tok = ++overToken;
      setTimeout(() => { if (tok === overToken) finish(); }, 800);
    }
  }

  function finish() {
    const id = S.diff.id;
    const secs = Math.max(1, Math.ceil(elapsed()));
    const record = S.won && (bests[id] == null || secs < bests[id]);
    if (record) {
      bests[id] = secs;
      localStorage.setItem('minesBest_' + id, String(secs));
    }
    $('overTitle').textContent = S.won ? '🎉 排雷成功' : '💥 触雷了';
    $('overSub').textContent = S.won ? '全部安全格已翻开，雷区清零' : '踩中了地雷，再接再厉';
    $('recordBadge').classList.toggle('hidden', !record);
    $('overTime').textContent = fmt(secs);
    $('overBest').textContent = fmt(bests[id]);
    $('overProg').textContent = Math.round(S.opened / (S.cells.length - S.mines) * 100) + '%';
    $('overMines').textContent = S.mines;
    updateHud();
    syncDiffCards();
    show(overOv);
    if (record) setTimeout(() => Sfx.record(), 300);
  }

  function doOpen(i) {
    if (paused || S.over || anyOv()) return;
    Sfx.unlock();
    if (S.cells[i].st === 1) { doChord(i); return; }
    if (flagMode) { doFlag(i); return; }
    const ev = E.open(S, i);
    if (!ev.changed) return;
    cursor = i;
    startTimer();
    applyOpen(ev);
  }

  function doFlag(i) {
    if (paused || S.over || anyOv()) return;
    const ev = E.flag(S, i);
    if (!ev.changed) return;
    renderCell(i, 'pop');
    if (ev.flagged) Sfx.flag(); else Sfx.unflag();
    updateHud();
  }

  function doChord(i) {
    if (paused || S.over || anyOv()) return;
    const ev = E.chord(S, i);
    if (!ev.changed) return;
    Sfx.chord();
    startTimer();
    applyOpen(ev);
  }

  function setPaused(p) {
    if (p === paused) return;
    if (p && (!S.started || S.over || anyOv())) return;
    if (!p && !paused) return;
    paused = p;
    if (p) { stopTimer(); boardEl.classList.add('blind'); show(pauseOv); Sfx.pause(); }
    else { hide(pauseOv); boardEl.classList.remove('blind'); startTimer(); Sfx.click(); }
    updateHud();
  }

  function portraitMaster(id) {
    return id === 'master' && window.matchMedia('(max-width: 999px)').matches;
  }

  function start(diffId) {
    overToken++;
    const id = diffId || selDiff;
    S = E.create(id, undefined, portraitMaster(id));
    selDiff = S.diff.id;
    cursor = 0; flagMode = false; paused = false;
    tAcc = 0; running = false;
    boardEl.classList.remove('blind', 'shake', 'sweep');
    hide(menuOv); hide(overOv); hide(pauseOv); hide(verOv);
    buildBoard();
    renderAll();
    updateHud();
    Sfx.unlock(); Sfx.start();
  }

  function restart() { start(S.diff.id); }

  function openMenu() {
    overToken++;
    setPausedFalse();
    hide(overOv); hide(verOv);
    syncDiffCards();
    show(menuOv);
  }
  function setPausedFalse() {
    if (paused) { paused = false; hide(pauseOv); boardEl.classList.remove('blind'); }
  }

  function openVer() {
    localStorage.setItem('minesSeenVersion', VERSION);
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

  function moveCursor(dx, dy) {
    const x = cursor % S.cols, y = Math.floor(cursor / S.cols);
    const nx = Math.min(S.cols - 1, Math.max(0, x + dx));
    const ny = Math.min(S.rows - 1, Math.max(0, y + dy));
    const old = cursor;
    cursor = ny * S.cols + nx;
    renderCell(old); renderCell(cursor);
  }

  document.addEventListener('keydown', e => {
    const k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
    if (!verOv.classList.contains('hidden')) {
      if (k === 'Escape' || k === 'Enter') hide(verOv);
      return;
    }
    if (!menuOv.classList.contains('hidden')) { if (k === 'Enter') start(); return; }
    if (!overOv.classList.contains('hidden')) { if (k === 'Enter') restart(); return; }
    if (!pauseOv.classList.contains('hidden')) { if (k === 'Enter' || k === 'p' || k === 'P' || k === 'Escape') setPaused(false); return; }
    const map = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] };
    if (map[k]) { moveCursor(map[k][0], map[k][1]); return; }
    if (e.repeat) return;
    if (k === 'Enter' || k === ' ') doOpen(cursor);
    else if (k === 'f' || k === 'F') doFlag(cursor);
    else if (k === 'c' || k === 'C') doChord(cursor);
    else if (k === 'p' || k === 'P' || k === 'Escape') setPaused(!paused);
    else if (k === 'r' || k === 'R') restart();
    else if (k === 'm' || k === 'M') toggleMute();
  });

  function flagOnce(i, src) {
    const n = performance.now();
    if (lastFlag.i === i && lastFlag.src !== src && n - lastFlag.t < 700) return;
    lastFlag = { i, t: n, src };
    doFlag(i);
  }

  boardEl.addEventListener('pointerdown', e => {
    const el = e.target.closest('.cell');
    if (!el) return;
    press = { i: +el.dataset.i, t: performance.now() };
  });
  boardEl.addEventListener('pointerup', e => {
    const el = e.target.closest('.cell');
    const had = press;
    const dt = had ? performance.now() - had.t : 0;
    press = null;
    if (!el || !had) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const i = +el.dataset.i;
    if (dt >= 380) flagOnce(i, 'up');
    else doOpen(i);
  });
  boardEl.addEventListener('pointercancel', () => { press = null; });
  boardEl.addEventListener('contextmenu', e => {
    e.preventDefault();
    const el = e.target.closest('.cell');
    if (!el) return;
    flagOnce(+el.dataset.i, 'cm');
  });

  $('flagBtn').addEventListener('click', () => { flagMode = !flagMode; Sfx.click(); updateHud(); });
  $('pauseBtn').addEventListener('click', () => setPaused(!paused));
  $('restartBtn').addEventListener('click', () => { Sfx.unlock(); restart(); });
  $('resumeBtn').addEventListener('click', () => setPaused(false));
  $('pauseRestartBtn').addEventListener('click', restart);
  $('pauseMenuBtn').addEventListener('click', openMenu);
  $('againBtn').addEventListener('click', restart);
  $('overMenuBtn').addEventListener('click', openMenu);
  $('muteBtn').addEventListener('click', toggleMute);
  $('verBtn').addEventListener('click', openVer);
  $('menuVerBtn').addEventListener('click', openVer);
  $('verCloseBtn').addEventListener('click', () => hide(verOv));
  $('startBtn').addEventListener('click', () => start());
  document.querySelectorAll('.diffCard').forEach(c => {
    c.addEventListener('click', () => { selDiff = c.dataset.diff; Sfx.click(); syncDiffCards(); });
  });

  window.addEventListener('resize', sizeCells);
  document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
  setInterval(() => { if (running) updateHud(); }, 250);

  if (Sfx.isMuted()) {
    $('muteBtn').textContent = '🔇';
    $('muteBtn').setAttribute('aria-pressed', 'true');
  }
  if (localStorage.getItem('minesSeenVersion') !== VERSION) {
    $('newBadge').classList.remove('hidden');
    $('menuNewBadge').classList.remove('hidden');
  }
  $('verBtn').firstChild.textContent = 'v' + VERSION;
  syncDiffCards();
  buildBoard();
  renderAll();
  updateHud();

  window.Mine = {
    get S() { return S; },
    VERSION, bests,
    start, restart, openMenu, openVer, toggleMute,
    open: doOpen, flag: doFlag, chord: doChord,
    pause: () => setPaused(true), resume: () => setPaused(false),
    setDiff(id) { selDiff = id; syncDiffCards(); },
    setBoard(mines, opts) {
      opts = opts || {};
      for (const c of S.cells) { c.m = false; c.n = 0; c.st = 0; }
      for (const i of mines) S.cells[i].m = true;
      S.mines = mines.length;
      E.recount(S);
      S.started = true; S.over = false; S.won = false; S.exploded = -1;
      S.opened = 0; S.flags = 0;
      for (const i of (opts.open || [])) { S.cells[i].st = 1; S.opened++; }
      for (const i of (opts.flag || [])) { S.cells[i].st = 2; S.flags++; }
      overToken++;
      boardEl.classList.remove('shake', 'sweep', 'blind');
      renderAll();
      updateHud();
    },
    isOver() { return S.over; },
    isWon() { return S.won; },
    elapsed, fmt,
    get cursor() { return cursor; },
    get flagMode() { return flagMode; },
    get paused() { return paused; },
    get press() { return press; },
    get lastFlag() { return lastFlag; }
  };
})();