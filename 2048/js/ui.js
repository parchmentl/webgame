(function () {
  const E = window.Engine2048, Sfx = window.Sfx2048;
  const VERSION = '2.0.0';
  const CHANGELOG = [
    { v: '2.0.0', date: '2026-12-17', items: ['霓虹视觉重构：引擎/音效/界面模块化拆分，方块滑动/合并/生成动画与得分飘字', '三档难度（4 块概率/悔棋次数/得分倍率各异）', '2048 通关判定 + 继续挑战；最高分按难度持久化 + 新纪录徽标', '限次悔棋（Z/按钮，快照回退）', 'WebAudio 合成音效 + 静音键（M）', '页内结算层取代 alert；版本面板与 NEW 徽标', '键盘 + 滑动 + 屏上方向键三输入，移动端底部 chip 布局', '4096+ 独立炽彩配色（修复旧版灰底回落）'] },
    { v: '1.1.0', date: '2026-11-01', items: ['经典米色单文件版：4×4 滑动合并、alert 结束、顶栏时钟'] }
  ];
  const $ = id => document.getElementById(id);
  const tilesLayer = $('tiles'), floatsLayer = $('floats');
  const menuOv = $('menuOv'), winOv = $('winOv'), overOv = $('overOv'), verOv = $('verOv');
  const tileEls = new Map();

  let S = E.create('normal');
  let selDiff = 'normal';
  let history = [];
  let busy = false, winShown = false, overToken = 0;
  const bests = {};
  for (const id of Object.keys(E.DIFFS)) {
    const v = parseInt(localStorage.getItem('2048Best_' + id) || '0', 10);
    bests[id] = isNaN(v) ? 0 : v;
  }

  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }
  function anyOv() { return [menuOv, winOv, overOv, verOv].some(o => !o.classList.contains('hidden')); }
  function vclass(v) { return v <= 2048 ? 'v' + v : 'vsuper'; }
  function dclass(v) {
    const n = String(v).length;
    return n >= 5 ? ' d5' : n === 4 ? ' d4' : n === 3 ? ' d3' : '';
  }
  function maxTile() { return S.tiles.reduce((m, t) => Math.max(m, t.v), 0); }

  for (let i = 0; i < 16; i++) $('bg').appendChild(document.createElement('div'));

  function addTileEl(t, anim) {
    const el = document.createElement('div');
    el.className = 'tile';
    el.style.transform = 'translate(' + t.x * 100 + '%,' + t.y * 100 + '%)';
    const inn = document.createElement('div');
    inn.className = 'tileIn ' + vclass(t.v) + dclass(t.v) + (anim ? ' ' + anim : '');
    inn.textContent = t.v;
    el.appendChild(inn);
    tilesLayer.appendChild(el);
    tileEls.set(t.id, el);
    return el;
  }

  function renderAll() {
    tilesLayer.innerHTML = '';
    floatsLayer.innerHTML = '';
    tileEls.clear();
    for (const t of S.tiles) addTileEl(t);
  }

  function updateHud() {
    const b = bests[S.diff.id];
    $('scoreEl').textContent = S.score;
    $('bestEl').textContent = b;
    $('movesEl').textContent = S.moves;
    $('undoEl').textContent = S.undoLeft;
    $('diffEl').textContent = S.diff.name;
    $('chipScore').textContent = S.score;
    $('chipBest').textContent = b;
    $('chipMoves').textContent = S.moves;
    $('undoBtn').textContent = '悔棋 ×' + S.undoLeft;
    $('undoBtn').disabled = S.undoLeft <= 0 || !history.length || S.over;
  }

  function syncDiffCards() {
    document.querySelectorAll('.diffCard').forEach(c => c.classList.toggle('sel', c.dataset.diff === selDiff));
    document.querySelectorAll('[data-best]').forEach(em => { em.textContent = bests[em.dataset.best]; });
  }

  function floatText(x, y, txt) {
    const f = document.createElement('div');
    f.className = 'float';
    f.style.left = x * 25 + '%';
    f.style.top = y * 25 + '%';
    f.textContent = txt;
    f.addEventListener('animationend', () => f.remove());
    floatsLayer.appendChild(f);
  }

  function applyMove(ev) {
    for (const m of ev.moves) {
      const el = tileEls.get(m.id);
      if (el) el.style.transform = 'translate(' + m.tx * 100 + '%,' + m.ty * 100 + '%)';
    }
    for (const mg of ev.merges) {
      setTimeout(() => {
        const src = tileEls.get(mg.from[0]);
        if (src) { src.remove(); tileEls.delete(mg.from[0]); }
        const te = tileEls.get(mg.id);
        if (te) {
          const inn = te.firstChild;
          inn.className = 'tileIn ' + vclass(mg.v) + dclass(mg.v) + ' pulse';
          inn.textContent = mg.v;
        }
      }, 130);
      floatText(mg.x, mg.y, '+' + Math.round(mg.v * S.diff.mult));
      Sfx.merge(mg.v);
    }
    if (ev.spawn) addTileEl(ev.spawn, 'spawn');
    Sfx.slide();
    updateHud();
    if (S.won && !winShown) {
      winShown = true;
      $('winScore').textContent = S.score;
      $('winMoves').textContent = S.moves;
      $('winBest').textContent = bests[S.diff.id];
      setTimeout(() => { if (winShown && !S.over) show(winOv); }, 350);
      Sfx.win();
    }
    if (ev.over) {
      const tok = ++overToken;
      setTimeout(() => { if (tok === overToken) finish(); }, 450);
    }
  }

  function finish() {
    const id = S.diff.id, record = S.score > bests[id];
    if (record) {
      bests[id] = S.score;
      localStorage.setItem('2048Best_' + id, String(S.score));
    }
    $('recordBadge').classList.toggle('hidden', !record);
    $('overScore').textContent = S.score;
    $('overBest').textContent = bests[id];
    $('overMoves').textContent = S.moves;
    $('overMax').textContent = maxTile();
    updateHud();
    syncDiffCards();
    show(overOv);
    Sfx.over();
    if (record) setTimeout(() => Sfx.record(), 300);
  }

  function doMove(dir) {
    if (busy || S.over || anyOv()) return;
    const snap = E.clone(S);
    const ev = E.move(S, dir);
    if (!ev.moved) return;
    history.push(snap);
    if (history.length > 12) history.shift();
    busy = true;
    setTimeout(() => { busy = false; }, 140);
    applyMove(ev);
  }

  function undo() {
    if (busy || S.over || anyOv() || !history.length || S.undoLeft <= 0) return;
    const left = S.undoLeft - 1;
    S = history.pop();
    S.undoLeft = left;
    winShown = S.won;
    renderAll();
    updateHud();
    Sfx.undo();
  }

  function start(diffId) {
    overToken++;
    S = E.create(diffId || selDiff);
    selDiff = S.diff.id;
    history = [];
    winShown = false;
    busy = false;
    hide(menuOv); hide(winOv); hide(overOv); hide(verOv);
    renderAll();
    updateHud();
    Sfx.unlock(); Sfx.start();
  }

  function restart() { start(S.diff.id); }

  function continueGame() {
    S.continued = true;
    hide(winOv);
    Sfx.click();
  }

  function openMenu() {
    overToken++;
    hide(winOv); hide(overOv); hide(verOv);
    syncDiffCards();
    show(menuOv);
  }

  function openVer() {
    localStorage.setItem('2048SeenVersion', VERSION);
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

  document.addEventListener('keydown', e => {
    const k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
    if (!verOv.classList.contains('hidden')) {
      if (k === 'Escape' || k === 'Enter') hide(verOv);
      return;
    }
    if (!menuOv.classList.contains('hidden')) { if (k === 'Enter') start(); return; }
    if (!winOv.classList.contains('hidden')) { if (k === 'Enter') continueGame(); return; }
    if (!overOv.classList.contains('hidden')) { if (k === 'Enter') restart(); return; }
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
    if (map[k]) { doMove(map[k]); return; }
    if (e.repeat) return;
    if (k === 'z' || k === 'Z') undo();
    else if (k === 'r' || k === 'R') restart();
    else if (k === 'm' || k === 'M') toggleMute();
  });

  let touchStart = null;
  const board = $('board');
  board.addEventListener('touchstart', e => {
    e.preventDefault();
    Sfx.unlock();
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: false });
  board.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  board.addEventListener('touchend', e => {
    e.preventDefault();
    if (!touchStart) return;
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 'right' : 'left');
    else doMove(dy > 0 ? 'down' : 'up');
  }, { passive: false });

  document.querySelectorAll('.dbtn').forEach(b => {
    b.addEventListener('pointerdown', e => { e.preventDefault(); Sfx.unlock(); doMove(b.dataset.dir); });
  });
  document.querySelectorAll('.diffCard').forEach(c => {
    c.addEventListener('click', () => { selDiff = c.dataset.diff; Sfx.click(); syncDiffCards(); });
  });
  $('startBtn').addEventListener('click', () => start());
  $('undoBtn').addEventListener('click', undo);
  $('restartBtn').addEventListener('click', () => { Sfx.unlock(); restart(); });
  $('continueBtn').addEventListener('click', continueGame);
  $('winNewBtn').addEventListener('click', restart);
  $('againBtn').addEventListener('click', restart);
  $('overMenuBtn').addEventListener('click', openMenu);
  $('muteBtn').addEventListener('click', toggleMute);
  $('verBtn').addEventListener('click', openVer);
  $('menuVerBtn').addEventListener('click', openVer);
  $('verCloseBtn').addEventListener('click', () => hide(verOv));

  if (Sfx.isMuted()) {
    $('muteBtn').textContent = '🔇';
    $('muteBtn').setAttribute('aria-pressed', 'true');
  }
  if (localStorage.getItem('2048SeenVersion') !== VERSION) {
    $('newBadge').classList.remove('hidden');
    $('menuNewBadge').classList.remove('hidden');
  }
  $('verBtn').firstChild.textContent = 'v' + VERSION;
  syncDiffCards();
  renderAll();
  updateHud();

  window.Game2048 = {
    get S() { return S; },
    VERSION, bests,
    start, restart, openMenu, openVer, toggleMute, undo, continueGame,
    move: doMove,
    setDiff(id) { selDiff = id; syncDiffCards(); },
    setState(matrix, score) {
      S.tiles = [];
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++)
          if (matrix[y][x]) S.tiles.push({ id: S.nextId++, x, y, v: matrix[y][x] });
      if (typeof score === 'number') S.score = score;
      S.over = !E.canMove(S);
      if (maxTile() >= E.WIN) S.won = true;
      renderAll();
      updateHud();
      if (S.over) {
        const tok = ++overToken;
        setTimeout(() => { if (tok === overToken) finish(); }, 450);
      }
    },
    isOver() { return S.over; },
    isWon() { return S.won; },
    maxTile
  };
})();