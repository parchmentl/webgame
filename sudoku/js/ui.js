(function () {
  const E = window.SudokuEngine, Sfx = window.SudokuSfx;
  const VERSION = '1.0.0';
  const CHANGELOG = [
    { v: '1.0.0', date: '2026-12-18', items: ['霓虹数独首版：engine/sfx/ui 模块化拆分', '三档难度（休闲 40 / 标准 32 / 大师 26 提示数），挖洞逐格唯一解校验', '候选数笔记模式 + 落子自动清理同伴笔记', '错误计数 + 冲突红标 + 同行列宫/同数字高亮', '每局 3 次提示、无限撤销、擦除、重开本局', '计时 + 暂停遮罩防偷看 + 切后台自动暂停', '最佳用时按难度持久化 + 新纪录徽标', '键盘光标 + 点选 + 屏上数字键盘三输入；≤999px 底部 chip 布局', 'WebAudio 合成音效 + 静音键（M）；页内结算层；版本面板与 NEW 徽标'] }
  ];
  const $ = id => document.getElementById(id);
  const boardEl = $('board'), wrapEl = $('boardWrap');
  const menuOv = $('menuOv'), overOv = $('overOv'), verOv = $('verOv'), pauseOv = $('pauseOv');
  let cells = [], S = null, diffSel = 'normal', notesMode = false, overToken = 0;

  let storedDiff = localStorage.getItem('sudokuDiff');
  if (storedDiff && E.DIFFS[storedDiff]) diffSel = storedDiff;
  const bests = {};
  for (const d of Object.keys(E.DIFFS)) {
    const v = parseInt(localStorage.getItem('sudokuBest_' + d) || '', 10);
    bests[d] = isNaN(v) ? null : v;
  }
  const fmt = s => String((s / 60) | 0).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }
  function anyOv() { return [menuOv, overOv, verOv, pauseOv].some(o => !o.classList.contains('hidden')); }
  function inProgress() { return !S.won && (S.elapsed > 0 || S.hist.length > 0); }

  function buildBoard() {
    boardEl.innerHTML = '';
    cells = [];
    for (let i = 0; i < 81; i++) {
      const c = document.createElement('div');
      c.className = 'cell' + (E.COL[i] % 3 === 2 && E.COL[i] !== 8 ? ' bR' : '') + (E.ROW[i] % 3 === 2 && E.ROW[i] !== 8 ? ' bB' : '');
      c.dataset.i = i;
      c.addEventListener('click', () => select(i));
      boardEl.appendChild(c);
      cells.push(c);
    }
    layout();
  }
  function layout() {
    const wr = wrapEl.getBoundingClientRect();
    const w = Math.max(200, Math.min(wr.width - 4, wr.height - 4, 560));
    boardEl.style.width = w + 'px';
    boardEl.style.height = w + 'px';
    boardEl.style.setProperty('--cs', ((w - 12 - 16) / 9) + 'px');
  }
  function refresh() {
    const sv = S.sel >= 0 ? S.board[S.sel] : 0;
    for (let i = 0; i < 81; i++) {
      const el = cells[i], v = S.board[i];
      let cls = 'cell';
      if (E.COL[i] % 3 === 2 && E.COL[i] !== 8) cls += ' bR';
      if (E.ROW[i] % 3 === 2 && E.ROW[i] !== 8) cls += ' bB';
      if (S.puzzle[i]) cls += ' given';
      if (i === S.sel) cls += ' sel';
      else if (S.sel >= 0 && (E.ROW[i] === E.ROW[S.sel] || E.COL[i] === E.COL[S.sel] || E.BOX[i] === E.BOX[S.sel])) cls += ' peer';
      if (v && v === sv && i !== S.sel) cls += ' same';
      if (v && v !== S.solution[i]) cls += ' wrong';
      el.className = cls;
      if (v) el.innerHTML = '<span class="val">' + v + '</span>';
      else if (S.notes[i]) {
        let h = '<span class="notes">';
        for (let n = 1; n <= 9; n++) h += '<i class="' + (S.notes[i] & (1 << n) ? 'on' : '') + '">' + n + '</i>';
        el.innerHTML = h + '</span>';
      } else el.innerHTML = '';
    }
    for (const b of document.querySelectorAll('.numBtn')) {
      const v = +b.dataset.v, rem = E.remaining(S, v);
      b.querySelector('.cnt').textContent = rem;
      b.disabled = rem <= 0 || S.won;
    }
    $('undoBtn').disabled = !S.hist.length || S.won;
    $('hintBtn').disabled = S.hints <= 0 || S.won;
    $('hintCnt').textContent = S.hints;
    $('notesBtn').classList.toggle('on', notesMode);
    $('notesBtn').setAttribute('aria-pressed', String(notesMode));
    updateHud();
  }
  function updateHud() {
    const b = bests[S.diff];
    $('timeEl').textContent = fmt(S.elapsed);
    $('mistEl').textContent = S.mistakes;
    $('hintEl').textContent = S.hints;
    $('bestEl').textContent = b == null ? '—' : fmt(b);
    $('diffEl').textContent = E.DIFFS[S.diff].name;
    $('chipTime').textContent = fmt(S.elapsed);
    $('chipMiss').textContent = S.mistakes;
    $('chipDiff').textContent = E.DIFFS[S.diff].name;
  }
  function syncMenu() {
    const g = $('diffGrid');
    g.innerHTML = '';
    for (const d of Object.keys(E.DIFFS)) {
      const card = document.createElement('button');
      card.className = 'diffCard' + (d === diffSel ? ' sel' : '');
      card.dataset.d = d;
      const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = E.DIFFS[d].name;
      const cl = document.createElement('div'); cl.className = 'cl'; cl.textContent = E.DIFFS[d].clues + ' 提示数';
      const bs = document.createElement('div'); bs.className = 'bs';
      bs.textContent = bests[d] == null ? '未通关' : '最佳 ' + fmt(bests[d]);
      card.append(nm, cl, bs);
      card.addEventListener('click', () => { diffSel = d; Sfx.click(); syncMenu(); });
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
  function input(v) {
    if (S.won || S.paused || anyOv() || S.sel < 0) return;
    Sfx.unlock();
    if (notesMode && v > 0 && !S.board[S.sel] && !S.puzzle[S.sel]) {
      if (E.note(S, S.sel, v)) { Sfx.note(); refresh(); }
      return;
    }
    const ev = E.place(S, S.sel, v);
    if (!ev.changed) return;
    refresh();
    if (ev.wrong) {
      Sfx.error();
      const el = cells[S.sel];
      el.classList.remove('shake');
      void el.offsetWidth;
      el.classList.add('shake');
    } else if (v) Sfx.place(v); else Sfx.erase();
    if (ev.won) win();
  }
  function undo() {
    if (anyOv() || !E.undo(S)) return;
    Sfx.undo();
    refresh();
  }
  function hint() {
    if (anyOv()) return;
    const ev = E.hint(S);
    if (!ev) return;
    Sfx.hint();
    refresh();
    if (ev.won) win();
  }
  function win() {
    const secs = S.elapsed, d = S.diff;
    const record = bests[d] == null || secs < bests[d];
    if (record) {
      bests[d] = secs;
      localStorage.setItem('sudokuBest_' + d, String(secs));
    }
    boardEl.classList.add('sweep');
    Sfx.win();
    const tok = ++overToken;
    setTimeout(() => {
      if (tok !== overToken) return;
      $('overTitle').textContent = '🎉 完成';
      $('overSub').textContent = E.DIFFS[d].name + '难度数独填满，九宫归一';
      $('recordBadge').classList.toggle('hidden', !record);
      $('overTime').textContent = fmt(secs);
      $('overMiss').textContent = S.mistakes;
      $('overHint').textContent = S.hintsUsed;
      $('overBest').textContent = fmt(bests[d]);
      updateHud();
      show(overOv);
      if (record) setTimeout(() => Sfx.record(), 500);
    }, 650);
  }
  function start(diff) {
    overToken++;
    diffSel = diff;
    localStorage.setItem('sudokuDiff', diff);
    S = E.create(diff);
    notesMode = false;
    boardEl.classList.remove('sweep');
    hide(menuOv); hide(overOv); hide(verOv); hide(pauseOv); hide($('blind'));
    refresh();
    syncMenu();
    Sfx.unlock(); Sfx.start();
  }
  function restart() {
    overToken++;
    S.board = S.puzzle.slice();
    S.notes = Array(81).fill(0);
    S.mistakes = 0; S.hints = 3; S.hintsUsed = 0;
    S.elapsed = 0; S.won = false; S.paused = false; S.hist = [];
    S.sel = S.puzzle.indexOf(0);
    notesMode = false;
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
    localStorage.setItem('sudokuSeenVersion', VERSION);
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
  function toggleNotes() {
    notesMode = !notesMode;
    Sfx.click();
    refresh();
  }

  document.addEventListener('keydown', e => {
    const k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Backspace'].includes(k)) e.preventDefault();
    if (!verOv.classList.contains('hidden')) {
      if (k === 'Escape' || k === 'Enter') hide(verOv);
      return;
    }
    if (!pauseOv.classList.contains('hidden')) {
      if (k === 'Escape' || k === 'Enter' || k === 'p' || k === 'P') resume();
      return;
    }
    if (!menuOv.classList.contains('hidden')) {
      if (k === 'Enter') start(diffSel);
      else if (k === 'Escape' && inProgress()) hide(menuOv);
      return;
    }
    if (!overOv.classList.contains('hidden')) {
      if (k === 'Enter') start(S.diff);
      return;
    }
    if (k >= '1' && k <= '9') { input(+k); return; }
    if (e.repeat) return;
    const cur = S.sel < 0 ? 0 : S.sel;
    const r = E.ROW[cur], c = E.COL[cur];
    const map = {
      ArrowUp: [Math.max(0, r - 1), c], ArrowDown: [Math.min(8, r + 1), c],
      ArrowLeft: [r, Math.max(0, c - 1)], ArrowRight: [r, Math.min(8, c + 1)],
      w: [Math.max(0, r - 1), c], s: [Math.min(8, r + 1), c],
      a: [r, Math.max(0, c - 1)], d: [r, Math.min(8, c + 1)]
    };
    if (map[k]) { select(map[k][0] * 9 + map[k][1]); return; }
    if (k === '0' || k === 'Backspace' || k === 'Delete') input(0);
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'h' || k === 'H') hint();
    else if (k === 'z' || k === 'Z' || k === 'u' || k === 'U') undo();
    else if (k === 'r' || k === 'R') restart();
    else if (k === 'm' || k === 'M') toggleMute();
    else if (k === 'p' || k === 'P' || k === 'Escape') pause();
  });
  document.querySelectorAll('.numBtn').forEach(b => b.addEventListener('click', () => input(+b.dataset.v)));
  $('eraseBtn').addEventListener('click', () => input(0));
  $('notesBtn').addEventListener('click', toggleNotes);
  $('hintBtn').addEventListener('click', hint);
  $('undoBtn').addEventListener('click', undo);
  $('pauseBtn').addEventListener('click', () => { Sfx.unlock(); S.paused ? resume() : pause(); });
  $('pauseResumeBtn').addEventListener('click', resume);
  $('restartBtn').addEventListener('click', () => { Sfx.unlock(); restart(); });
  $('menuBtn').addEventListener('click', openMenu);
  $('muteBtn').addEventListener('click', toggleMute);
  $('verBtn').addEventListener('click', openVer);
  $('menuVerBtn').addEventListener('click', openVer);
  $('verCloseBtn').addEventListener('click', () => hide(verOv));
  $('startBtn').addEventListener('click', () => start(diffSel));
  $('resumeBtn').addEventListener('click', () => { hide(menuOv); Sfx.click(); });
  $('againBtn').addEventListener('click', () => start(S.diff));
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
  if (localStorage.getItem('sudokuSeenVersion') !== VERSION) {
    show($('newBadge')); show($('menuNewBadge'));
  }
  $('verBtn').firstChild.textContent = 'v' + VERSION;
  S = E.create(diffSel);
  buildBoard();
  refresh();
  syncMenu();

  window.Sudoku = {
    get S() { return S; },
    VERSION, bests, fmt,
    get diffSel() { return diffSel; },
    get notesMode() { return notesMode; },
    get sel() { return S.sel; },
    start, restart, select, undo, hint, pause, resume, openMenu, openVer, toggleMute, toggleNotes,
    placeAt(i, v) { S.sel = i; input(v); },
    erase() { input(0); },
    setDiff(d) { diffSel = d; syncMenu(); },
    setBoard(arr) {
      S.board = arr.slice();
      S.won = E.solved(S);
      overToken++;
      refresh();
    },
    isWon() { return S.won; },
    get elapsed() { return S.elapsed; },
    get mistakes() { return S.mistakes; }
  };
})();