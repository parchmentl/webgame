(function () {
  const E = window.HuarongEngine, Sfx = window.HuarongSfx;
  const VERSION = '1.0.0';
  const CHANGELOG = [
    { v: '1.0.0', date: '2026-12-18', items: ['霓虹华容道首版：engine/sfx/ui 模块化拆分', '六阵渐进（齐头并进→横刀立马），全阵 BFS 校验可解、par 为最优步数', '拖拽滑动 + 点选方向键 + 屏上十字键三输入，碰撞夹取防穿子', '步数按格计 + 无限悔一步 + 每局 3 次最优路提示', '计时 + 暂停遮罩防偷看 + 切后台自动暂停', '最佳步数/用时/三星按阵持久化 + 逐阵解锁 + 新纪录徽标', '曹操出口脱困动画 + 过关扫光 + 页内结算', 'WebAudio 合成音效 + 静音键（M）；版本面板与 NEW 徽标；≤999px 底部 chip 布局'] }
  ];
  const $ = id => document.getElementById(id);
  const boardEl = $('board'), wrapEl = $('boardWrap'), gateEl = $('gate');
  const menuOv = $('menuOv'), overOv = $('overOv'), verOv = $('verOv'), pauseOv = $('pauseOv');
  let pieces = [], S = null, layoutSel = 0, overToken = 0, hintMark = null, hintToken = 0, drag = null;
  let cs = 40, step = 42;

  let storedLayout = parseInt(localStorage.getItem('hrdLayout') || '', 10);
  let unlock = parseInt(localStorage.getItem('hrdUnlock') || '0', 10);
  if (isNaN(unlock) || unlock < 0 || unlock > 5) unlock = 0;
  if (!isNaN(storedLayout) && storedLayout >= 0 && storedLayout <= unlock) layoutSel = storedLayout;
  const bests = [];
  for (let i = 0; i < 6; i++) {
    try {
      const b = JSON.parse(localStorage.getItem('hrdBest_' + i) || 'null');
      bests.push(b && typeof b.moves === 'number' ? b : null);
    } catch (e) { bests.push(null); }
  }
  const fmt = s => String((s / 60) | 0).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }
  function anyOv() { return [menuOv, overOv, verOv, pauseOv].some(o => !o.classList.contains('hidden')); }
  function inProgress() { return !S.won && (S.moves > 0 || S.elapsed > 0 || S.hist.length > 0); }

  function buildBoard() {
    boardEl.innerHTML = '';
    pieces = [];
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('div');
      p.className = 'piece ' + E.KINDS[i];
      p.dataset.i = i;
      const lb = document.createElement('span');
      lb.className = 'lb';
      lb.textContent = E.NAMES[i];
      p.appendChild(lb);
      p.addEventListener('pointerdown', e => down(e, i));
      boardEl.appendChild(p);
      pieces.push(p);
    }
    layout();
  }
  function layout() {
    const wr = wrapEl.getBoundingClientRect();
    const w = Math.max(220, Math.min(wr.width - 4, (wr.height - 4) * 0.8, 460));
    const h = w * 1.25;
    boardEl.style.width = w + 'px';
    boardEl.style.height = h + 'px';
    cs = (w - 12 - 6) / 4;
    step = cs + 2;
    gateEl.style.left = (boardEl.offsetLeft + 8 + step) + 'px';
    gateEl.style.width = (2 * cs + 2) + 'px';
    gateEl.style.top = (boardEl.offsetTop + h - 1) + 'px';
    placeAll();
  }
  function baseXY(i) {
    const p = S.pos[i];
    return [6 + (p % 4) * step, 6 + ((p / 4) | 0) * step];
  }
  function placeAll() {
    for (let i = 0; i < 10; i++) {
      const [w, h] = E.SHAPES[i], el = pieces[i], [tx, ty] = baseXY(i);
      el.style.width = (w * cs + (w - 1) * 2) + 'px';
      el.style.height = (h * cs + (h - 1) * 2) + 'px';
      el.style.fontSize = (E.KINDS[i] === 'sold' ? cs * 0.34 : cs * 0.3) + 'px';
      if (S.won && i === 0) {
        el.classList.add('exit');
        el.style.transform = 'translate(' + tx + 'px,' + (ty + 2.6 * step) + 'px)';
        el.style.opacity = '0';
      } else {
        el.classList.remove('exit');
        el.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
        el.style.opacity = '1';
      }
    }
  }
  function refresh() {
    placeAll();
    for (let i = 0; i < 10; i++) {
      const el = pieces[i];
      el.classList.toggle('sel', i === S.sel && !S.won);
      el.classList.toggle('hint', !!hintMark && hintMark.id === i);
      if (hintMark && hintMark.id === i) el.dataset.hint = hintMark.arrow;
      else delete el.dataset.hint;
    }
    $('undoBtn').disabled = !S.hist.length || S.won;
    $('hintBtn').disabled = S.hints <= 0 || S.won;
    $('hintCnt').textContent = S.hints;
    updateHud();
  }
  function updateHud() {
    const b = bests[S.li], par = E.PAR[S.li];
    $('timeEl').textContent = fmt(S.elapsed);
    $('movesEl').textContent = S.moves;
    $('parEl').textContent = par;
    $('bestEl').textContent = b ? b.moves + ' 步' : '—';
    $('starsEl').textContent = b ? starStr(b.stars) : '☆☆☆';
    $('layEl').textContent = E.LAYOUTS[S.li].name;
    $('chipTime').textContent = fmt(S.elapsed);
    $('chipMoves').textContent = S.moves + ' 步';
    $('chipLayout').textContent = E.LAYOUTS[S.li].name;
  }
  function syncMenu() {
    const g = $('layGrid');
    g.innerHTML = '';
    for (let i = 0; i < 6; i++) {
      const locked = i > unlock;
      const card = document.createElement('button');
      card.className = 'layCard' + (i === layoutSel ? ' sel' : '') + (locked ? ' locked' : '');
      card.dataset.i = i;
      const nm = document.createElement('div'); nm.className = 'nm';
      nm.textContent = (locked ? '🔒 ' : '') + E.LAYOUTS[i].name;
      const cl = document.createElement('div'); cl.className = 'cl'; cl.textContent = '最优 ' + E.PAR[i] + ' 步';
      const bs = document.createElement('div'); bs.className = 'bs';
      bs.textContent = bests[i] ? bests[i].moves + ' 步 ' + starStr(bests[i].stars) : '未通关';
      card.append(nm, cl, bs);
      card.addEventListener('click', () => {
        if (locked) { Sfx.bump(); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); return; }
        layoutSel = i; Sfx.click(); syncMenu();
      });
      g.appendChild(card);
    }
    $('resumeBtn').classList.toggle('hidden', !inProgress());
  }
  function select(i) {
    if (S.won || S.paused || anyOv()) return;
    S.sel = i;
    Sfx.unlock(); Sfx.select();
    refresh();
  }
  function clearHint() { hintMark = null; hintToken++; }
  function commit(i, dx, dy, n) {
    const ev = E.move(S, i, dx, dy, n);
    if (!ev.changed) {
      Sfx.bump();
      const el = pieces[i];
      el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
      return false;
    }
    clearHint();
    Sfx.slide();
    refresh();
    if (ev.won) win();
    return true;
  }
  function moveSel(dx, dy) {
    if (S.won || S.paused || anyOv()) return;
    if (S.sel < 0) S.sel = 0;
    Sfx.unlock();
    commit(S.sel, dx, dy, 1);
  }
  function down(e, i) {
    if (S.won || S.paused || anyOv() || drag) return;
    e.preventDefault();
    Sfx.unlock();
    drag = {
      i, x0: e.clientX, y0: e.clientY, axis: null, off: 0,
      px: E.maxSlide(S, i, 1, 0), nx: E.maxSlide(S, i, -1, 0),
      py: E.maxSlide(S, i, 0, 1), ny: E.maxSlide(S, i, 0, -1)
    };
    pieces[i].classList.add('drag');
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }
  function onMove(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    const raw = drag.axis === 'x' ? dx : dy;
    const limP = (drag.axis === 'x' ? drag.px : drag.py) * step;
    const limN = (drag.axis === 'x' ? drag.nx : drag.ny) * step;
    drag.off = Math.max(-limN, Math.min(limP, raw));
    const [tx, ty] = baseXY(drag.i);
    const ox = drag.axis === 'x' ? drag.off : 0, oy = drag.axis === 'y' ? drag.off : 0;
    pieces[drag.i].style.transform = 'translate(' + (tx + ox) + 'px,' + (ty + oy) + 'px)';
  }
  function onUp() {
    if (!drag) return;
    const d = drag;
    drag = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    pieces[d.i].classList.remove('drag');
    const moved = Math.abs(d.off) > 4 || d.axis;
    if (!d.axis || Math.round(d.off / step) === 0) {
      if (!moved) select(d.i);
      else refresh();
      return;
    }
    const n = Math.round(d.off / step);
    const dx = d.axis === 'x' ? Math.sign(n) : 0, dy = d.axis === 'y' ? Math.sign(n) : 0;
    if (!commit(d.i, dx, dy, Math.abs(n))) refresh();
  }
  function undo() {
    if (anyOv() || !E.undo(S)) return;
    clearHint();
    Sfx.undo();
    refresh();
  }
  function hint() {
    if (anyOv()) return;
    const ev = E.hint(S);
    if (!ev) return;
    const arrow = ev.dy < 0 ? '▲' : ev.dy > 0 ? '▼' : ev.dx < 0 ? '◀' : '▶';
    hintMark = { id: ev.id, dx: ev.dx, dy: ev.dy, arrow };
    S.sel = ev.id;
    const tok = ++hintToken;
    setTimeout(() => { if (tok === hintToken) { hintMark = null; refresh(); } }, 2600);
    Sfx.hint();
    refresh();
  }
  function win() {
    const li = S.li, moves = S.moves, secs = S.elapsed;
    const stars = E.stars(moves, E.PAR[li]);
    const old = bests[li];
    const record = !old || moves < old.moves || (moves === old.moves && secs < old.time);
    if (record) {
      bests[li] = { moves, time: secs, stars: Math.max(stars, old ? old.stars : 0) };
      localStorage.setItem('hrdBest_' + li, JSON.stringify(bests[li]));
    } else if (stars > old.stars) {
      old.stars = stars;
      localStorage.setItem('hrdBest_' + li, JSON.stringify(old));
    }
    let unlockedNew = false;
    if (li < 5 && unlock < li + 1) { unlock = li + 1; localStorage.setItem('hrdUnlock', String(unlock)); unlockedNew = true; }
    boardEl.classList.add('sweep');
    placeAll();
    Sfx.win();
    if (unlockedNew) setTimeout(() => Sfx.unlocked(), 450);
    const tok = ++overToken;
    setTimeout(() => {
      if (tok !== overToken) return;
      $('overTitle').textContent = '曹操脱困';
      $('overSub').textContent = E.LAYOUTS[li].name + ' · 出口洞开，绝处逢生';
      $('recordBadge').classList.toggle('hidden', !record);
      $('overMoves').textContent = moves;
      $('overTime').textContent = fmt(secs);
      $('overStars').textContent = starStr(stars);
      $('overHint').textContent = S.hintsUsed;
      $('overBest').textContent = bests[li].moves + ' 步';
      $('nextBtn').classList.toggle('hidden', li >= 5);
      updateHud();
      show(overOv);
      if (record) setTimeout(() => Sfx.record(), 500);
    }, 750);
  }
  function start(li) {
    overToken++;
    clearHint();
    layoutSel = li;
    localStorage.setItem('hrdLayout', String(li));
    S = E.create(li);
    boardEl.classList.remove('sweep');
    hide(menuOv); hide(overOv); hide(verOv); hide(pauseOv); hide($('blind'));
    refresh();
    syncMenu();
    Sfx.unlock(); Sfx.start();
  }
  function restart() {
    overToken++;
    clearHint();
    S.pos = E.LAYOUTS[S.li].pos.slice();
    S.moves = 0; S.hints = 3; S.hintsUsed = 0;
    S.elapsed = 0; S.won = false; S.paused = false; S.hist = []; S.sel = -1;
    boardEl.classList.remove('sweep');
    hide(menuOv); hide(overOv); hide(verOv); hide(pauseOv); hide($('blind'));
    refresh();
    Sfx.unlock(); Sfx.start();
  }
  function pause() {
    if (S.won || S.paused || anyOv()) return;
    S.paused = true;
    show($('blind')); show(pauseOv);
    Sfx.pause();
  }
  function resume() {
    S.paused = false;
    hide($('blind')); hide(pauseOv);
    Sfx.click();
  }
  function openMenu() {
    overToken++;
    hide(overOv); hide(verOv);
    syncMenu();
    show(menuOv);
  }
  function openVer() {
    localStorage.setItem('hrdSeenVersion', VERSION);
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
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Backspace', 'Tab'].includes(k)) e.preventDefault();
    if (!verOv.classList.contains('hidden')) {
      if (k === 'Escape' || k === 'Enter') hide(verOv);
      return;
    }
    if (!pauseOv.classList.contains('hidden')) {
      if (k === 'Escape' || k === 'Enter' || k === 'p' || k === 'P') resume();
      return;
    }
    if (!menuOv.classList.contains('hidden')) {
      if (k === 'Enter') start(layoutSel);
      else if (k === 'Escape' && inProgress()) hide(menuOv);
      return;
    }
    if (!overOv.classList.contains('hidden')) {
      if (k === 'Enter') start(S.li);
      return;
    }
    if (e.repeat && !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(k)) return;
    const map = {
      ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
      w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0]
    };
    if (map[k]) { moveSel(map[k][0], map[k][1]); return; }
    if (k === 'Tab') { select(S.sel < 0 ? 0 : (S.sel + 1) % 10); return; }
    if (k === 'z' || k === 'Z' || k === 'u' || k === 'U') undo();
    else if (k === 'h' || k === 'H') hint();
    else if (k === 'r' || k === 'R') restart();
    else if (k === 'm' || k === 'M') toggleMute();
    else if (k === 'p' || k === 'P' || k === 'Escape') pause();
  });
  document.querySelectorAll('.dpBtn').forEach(b => b.addEventListener('click', () => moveSel(+b.dataset.dx, +b.dataset.dy)));
  $('undoBtn').addEventListener('click', undo);
  $('hintBtn').addEventListener('click', hint);
  $('pauseBtn').addEventListener('click', () => { Sfx.unlock(); S.paused ? resume() : pause(); });
  $('pauseResumeBtn').addEventListener('click', resume);
  $('restartBtn').addEventListener('click', () => { Sfx.unlock(); restart(); });
  $('menuBtn').addEventListener('click', openMenu);
  $('muteBtn').addEventListener('click', toggleMute);
  $('verBtn').addEventListener('click', openVer);
  $('menuVerBtn').addEventListener('click', openVer);
  $('verCloseBtn').addEventListener('click', () => hide(verOv));
  $('startBtn').addEventListener('click', () => start(layoutSel));
  $('resumeBtn').addEventListener('click', () => { hide(menuOv); Sfx.click(); });
  $('againBtn').addEventListener('click', () => start(S.li));
  $('nextBtn').addEventListener('click', () => start(Math.min(5, S.li + 1)));
  $('overMenuBtn').addEventListener('click', openMenu);
  window.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause);

  let last = performance.now(), accMs = 0;
  setInterval(() => {
    const now = performance.now(), delta = now - last;
    last = now;
    if (!S.paused && !S.won && !anyOv()) {
      accMs += delta;
      const add = Math.floor(accMs / 1000);
      if (add > 0) {
        accMs -= add * 1000;
        S.elapsed += add;
        updateHud();
      }
    }
  }, 250);

  if (Sfx.isMuted()) {
    $('muteBtn').textContent = '🔇';
    $('muteBtn').setAttribute('aria-pressed', 'true');
  }
  if (localStorage.getItem('hrdSeenVersion') !== VERSION) {
    show($('newBadge')); show($('menuNewBadge'));
  }
  $('verBtn').firstChild.textContent = 'v' + VERSION;
  S = E.create(layoutSel);
  buildBoard();
  refresh();
  syncMenu();

  window.Huarong = {
    get S() { return S; },
    VERSION, bests, fmt, starStr,
    get unlock() { return unlock; },
    get layoutSel() { return layoutSel; },
    get sel() { return S.sel; },
    start, restart, select, undo, hint, pause, resume, openMenu, openVer, toggleMute,
    move(i, dx, dy, n) { return commit(i, dx, dy, n || 1); },
    moveSel,
    maxSlide(i, dx, dy) { return E.maxSlide(S, i, dx, dy); },
    setLayout(li) { layoutSel = li; syncMenu(); },
    setBoard(arr) {
      S.pos = arr.slice();
      S.won = E.solved(S);
      overToken++;
      refresh();
    },
    isWon() { return S.won; },
    get elapsed() { return S.elapsed; },
    get moves() { return S.moves; },
    par: E.PAR
  };
})();