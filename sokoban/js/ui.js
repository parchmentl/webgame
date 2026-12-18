(function () {
  const E = window.SokobanEngine, Sfx = window.SokobanSfx;
  const VERSION = '2.0.0';
  const CHANGELOG = [
    { v: '2.0.0', date: '2026-12-18', items: ['霓虹仓库重构：engine/sfx/ui 模块化拆分', '十关渐进手工关卡，全部经 BFS 求解器校验可解', '标准步数三星评级 + 最佳步数按关持久化 + 新纪录徽标', '逐关解锁进度持久化；选关菜单星级/最佳/锁定一览', '无限撤销快照栈 + 死局（角死锁）提示横幅', 'DOM 棋盘 + 箱子/玩家滑动动画、归位酸绿辉光、过关扫光', '键盘 + 滑动 + 屏上十字键三输入；≤999px 底部 chip 布局', 'WebAudio 合成音效 + 静音键（M）；页内结算层；版本面板与 NEW 徽标'] },
    { v: '1.0.1', date: '2026-11-16', items: ['旧版四关：canvas 固定格宽、仅键盘、alert 结算（第 2/4 关箱目标失衡不可通关，已下架重做）'] }
  ];
  const $ = id => document.getElementById(id);
  const boardEl = $('board'), wrapEl = $('boardWrap');
  const menuOv = $('menuOv'), overOv = $('overOv'), verOv = $('verOv');
  let tileEls = [], boxEls = [], playerEl = null;
  let S = E.create(0);
  let selLevel = 0, cs = 32, overToken = 0, swipe = null;

  let unlocked = parseInt(localStorage.getItem('sokobanUnlock') || '0', 10);
  if (isNaN(unlocked)) unlocked = 0;
  const bests = E.LEVELS.map((_, i) => {
    const v = parseInt(localStorage.getItem('sokobanBest_' + i) || '', 10);
    return isNaN(v) ? null : v;
  });
  for (let i = 0; i < 4; i++) localStorage.removeItem('sokoban_best_' + i);

  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }
  function anyOv() { return [menuOv, overOv, verOv].some(o => !o.classList.contains('hidden')); }
  function stars(moves, par) { return moves <= par ? 3 : moves <= Math.ceil(par * 1.6) ? 2 : 1; }
  function starStr(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }

  function buildLevel() {
    boardEl.style.gridTemplateColumns = 'repeat(' + S.cols + ',1fr)';
    boardEl.innerHTML = '';
    tileEls = [];
    for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++) {
      const t = document.createElement('div');
      const k = r + ',' + c;
      t.className = 'tile ' + (S.walls.has(k) ? 'tWall' : S.targets.has(k) ? 'tTarget' : 'tFloor');
      boardEl.appendChild(t);
      tileEls.push(t);
    }
    boxEls = S.boxes.map(() => {
      const b = document.createElement('div');
      b.className = 'piece box';
      boardEl.appendChild(b);
      return b;
    });
    playerEl = document.createElement('div');
    playerEl.className = 'piece player';
    boardEl.appendChild(playerEl);
    layout();
    placePieces();
  }

  function layout() {
    const wr = wrapEl.getBoundingClientRect();
    const ar = S.cols / S.rows;
    const w = Math.max(150, Math.min(wr.width - 4, (wr.height - 4) * ar, 560));
    cs = (w - 12 - 3 * (S.cols - 1)) / S.cols;
    const h = 12 + S.rows * cs + 3 * (S.rows - 1);
    boardEl.style.width = w + 'px';
    boardEl.style.height = h + 'px';
    boardEl.style.setProperty('--cs', cs + 'px');
    for (const el of boxEls) { el.style.width = cs + 'px'; el.style.height = cs + 'px'; }
    if (playerEl) { playerEl.style.width = cs + 'px'; playerEl.style.height = cs + 'px'; }
    placePieces();
  }

  function pos(r, c) { return 'translate(' + (6 + c * (cs + 3)) + 'px,' + (6 + r * (cs + 3)) + 'px)'; }

  function placePieces() {
    S.boxes.forEach((b, i) => {
      const el = boxEls[i];
      if (!el) return;
      el.style.transform = pos(b.r, b.c);
      el.classList.toggle('bOn', E.onTarget(S, b));
    });
    if (playerEl) playerEl.style.transform = pos(S.player.r, S.player.c);
  }

  function updateHud() {
    const b = bests[S.idx];
    $('lvlEl').textContent = (S.idx + 1) + '/' + E.LEVELS.length + ' ' + S.name;
    $('movesEl').textContent = S.moves;
    $('pushesEl').textContent = S.pushes;
    $('parEl').textContent = S.par;
    $('bestEl').textContent = b == null ? '—' : b;
    $('chipMoves').textContent = S.moves;
    $('chipBest').textContent = b == null ? '—' : b;
    $('chipLvl').textContent = (S.idx + 1) + '/' + E.LEVELS.length;
    $('undoBtn').disabled = !S.hist.length || S.won;
  }

  function syncMenu() {
    const g = $('lvlGrid');
    g.innerHTML = '';
    E.LEVELS.forEach((L, i) => {
      const card = document.createElement('button');
      const locked = i > unlocked;
      card.className = 'lvlCard' + (i === selLevel ? ' sel' : '') + (locked ? ' locked' : '');
      card.dataset.i = i;
      const no = document.createElement('div'); no.className = 'no'; no.textContent = locked ? '🔒' : (i + 1);
      const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = L.name;
      const st = document.createElement('div'); st.className = 'st';
      st.textContent = bests[i] == null ? '···' : starStr(stars(bests[i], L.par));
      const bs = document.createElement('div'); bs.className = 'bs';
      bs.textContent = bests[i] == null ? '未通关' : bests[i] + ' 步';
      card.append(no, nm, st, bs);
      card.addEventListener('click', () => {
        if (locked) { Sfx.lock(); return; }
        selLevel = i; Sfx.click(); syncMenu();
      });
      g.appendChild(card);
    });
    $('resumeBtn').classList.toggle('hidden', !(S.moves > 0 && !S.won));
  }

  function move(dr, dc) {
    if (S.won || anyOv()) return;
    Sfx.unlock();
    const ev = E.step(S, dr, dc);
    if (!ev.changed) return;
    placePieces();
    if (ev.pushed) {
      const el = boxEls[ev.bi];
      el.classList.remove('pulse');
      void el.offsetWidth;
      el.classList.add('pulse');
      if (E.onTarget(S, S.boxes[ev.bi])) Sfx.goal(); else Sfx.push();
    } else Sfx.step();
    $('toast').classList.toggle('hidden', !ev.dead);
    if (ev.dead) Sfx.dead();
    updateHud();
    if (ev.won) win();
  }

  function win() {
    const i = S.idx, st = stars(S.moves, S.par);
    const record = bests[i] == null || S.moves < bests[i];
    if (record) {
      bests[i] = S.moves;
      localStorage.setItem('sokobanBest_' + i, String(S.moves));
    }
    if (i + 1 > unlocked && i + 1 < E.LEVELS.length) {
      unlocked = i + 1;
      localStorage.setItem('sokobanUnlock', String(unlocked));
    }
    boardEl.classList.add('sweep');
    Sfx.win();
    const tok = ++overToken;
    setTimeout(() => {
      if (tok !== overToken) return;
      const last = i === E.LEVELS.length - 1;
      $('overTitle').textContent = last ? '🏆 全部通关' : '🎉 过关';
      $('overSub').textContent = last ? '十关仓库全部清空，三星收藏家' : '第 ' + (i + 1) + ' 关「' + S.name + '」所有箱子已归位';
      const spans = $('overStars').children;
      for (let k = 0; k < 3; k++) spans[k].classList.toggle('on', k < st);
      $('recordBadge').classList.toggle('hidden', !record);
      $('overMoves').textContent = S.moves;
      $('overPushes').textContent = S.pushes;
      $('overPar').textContent = S.par;
      $('overBest').textContent = bests[i];
      $('nextBtn').classList.toggle('hidden', last);
      updateHud();
      show(overOv);
      for (let k = 0; k < st; k++) setTimeout(() => Sfx.star(), 200 + k * 160);
      if (record) setTimeout(() => Sfx.record(), 700);
    }, 650);
  }

  function undo() {
    if (anyOv() || !E.undo(S)) return;
    placePieces();
    hide($('toast'));
    Sfx.undo();
    updateHud();
  }

  function start(idx) {
    overToken++;
    selLevel = idx;
    S = E.create(idx);
    boardEl.classList.remove('sweep');
    hide(menuOv); hide(overOv); hide(verOv); hide($('toast'));
    buildLevel();
    updateHud();
    Sfx.unlock(); Sfx.start();
  }

  function restart() { start(S.idx); }

  function openMenu() {
    overToken++;
    hide(overOv); hide(verOv);
    syncMenu();
    show(menuOv);
  }

  function openVer() {
    localStorage.setItem('sokobanSeenVersion', VERSION);
    hide($('newBadge')); hide($('menuNewBadge'));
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
      if (c.v === VERSION) {
        const cur = document.createElement('span');
        cur.className = 'cur'; cur.textContent = '当前';
        h.appendChild(cur);
      }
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

  document.addEventListener('keydown', e => {
    const k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
    if (!verOv.classList.contains('hidden')) {
      if (k === 'Escape' || k === 'Enter') hide(verOv);
      return;
    }
    if (!menuOv.classList.contains('hidden')) {
      if (k === 'Enter') start(selLevel);
      else if (k === 'Escape' && S.moves > 0 && !S.won) hide(menuOv);
      return;
    }
    if (!overOv.classList.contains('hidden')) {
      if (k === 'Enter') { if (S.idx + 1 < E.LEVELS.length) start(S.idx + 1); else openMenu(); }
      return;
    }
    const map = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], w: [-1, 0], s: [1, 0], a: [0, -1], d: [0, 1], W: [-1, 0], S: [1, 0], A: [0, -1], D: [0, 1] };
    if (map[k]) { move(map[k][0], map[k][1]); return; }
    if (e.repeat) return;
    if (k === 'z' || k === 'Z' || k === 'u' || k === 'U') undo();
    else if (k === 'r' || k === 'R') restart();
    else if (k === 'm' || k === 'M') toggleMute();
    else if (k === 'Escape') openMenu();
  });

  wrapEl.addEventListener('pointerdown', e => {
    swipe = { x: e.clientX, y: e.clientY };
  });
  wrapEl.addEventListener('pointerup', e => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) move(0, dx > 0 ? 1 : -1);
    else move(dy > 0 ? 1 : -1, 0);
  });
  wrapEl.addEventListener('pointercancel', () => { swipe = null; });

  document.querySelectorAll('.dbtn').forEach(b => {
    b.addEventListener('click', () => {
      const [dr, dc] = b.dataset.d.split(',').map(Number);
      move(dr, dc);
    });
  });
  $('undoBtn').addEventListener('click', undo);
  $('restartBtn').addEventListener('click', () => { Sfx.unlock(); restart(); });
  $('menuBtn').addEventListener('click', openMenu);
  $('muteBtn').addEventListener('click', toggleMute);
  $('verBtn').addEventListener('click', openVer);
  $('menuVerBtn').addEventListener('click', openVer);
  $('verCloseBtn').addEventListener('click', () => hide(verOv));
  $('startBtn').addEventListener('click', () => start(selLevel));
  $('resumeBtn').addEventListener('click', () => { hide(menuOv); Sfx.click(); });
  $('nextBtn').addEventListener('click', () => start(S.idx + 1));
  $('againBtn').addEventListener('click', restart);
  $('overMenuBtn').addEventListener('click', openMenu);

  window.addEventListener('resize', layout);

  if (Sfx.isMuted()) {
    $('muteBtn').textContent = '🔇';
    $('muteBtn').setAttribute('aria-pressed', 'true');
  }
  if (localStorage.getItem('sokobanSeenVersion') !== VERSION) {
    show($('newBadge')); show($('menuNewBadge'));
  }
  $('verBtn').firstChild.textContent = 'v' + VERSION;
  selLevel = Math.min(unlocked, E.LEVELS.length - 1);
  buildLevel();
  updateHud();
  syncMenu();

  window.Sokoban = {
    get S() { return S; },
    VERSION, bests, stars,
    get unlocked() { return unlocked; },
    get selLevel() { return selLevel; },
    start, restart, undo, move, openMenu, openVer, toggleMute,
    setLevel(i) { start(i); },
    setBoard(boxes, player) {
      S.boxes = boxes.map(b => ({ r: b[0], c: b[1] }));
      S.player = { r: player[0], c: player[1] };
      S.won = E.solved(S);
      overToken++;
      buildLevel();
      updateHud();
    },
    isWon() { return S.won; },
    get moves() { return S.moves; },
    get pushes() { return S.pushes; }
  };
})();