(function () {
  const DIFFS = {
    casual: { id: 'casual', name: '休闲', desc: '9×9 · 10 雷', cols: 9, rows: 9, mines: 10 },
    normal: { id: 'normal', name: '标准', desc: '16×16 · 40 雷', cols: 16, rows: 16, mines: 40 },
    master: { id: 'master', name: '大师', desc: '30×16 · 99 雷', cols: 30, rows: 16, mines: 99 }
  };

  function create(diffId, rng, transpose) {
    const d = DIFFS[diffId] || DIFFS.casual;
    let cols = d.cols, rows = d.rows;
    if (transpose) { const t = cols; cols = rows; rows = t; }
    const S = {
      diff: d, cols, rows, mines: d.mines, cells: [],
      started: false, over: false, won: false, exploded: -1, opened: 0, flags: 0
    };
    for (let i = 0; i < cols * rows; i++) S.cells.push({ m: false, n: 0, st: 0 });
    return S;
  }

  function nb(S, i) {
    const x = i % S.cols, y = Math.floor(i / S.cols), out = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < S.cols && ny < S.rows) out.push(ny * S.cols + nx);
      }
    return out;
  }

  function recount(S) {
    for (let i = 0; i < S.cells.length; i++)
      S.cells[i].n = S.cells[i].m ? 0 : nb(S, i).filter(j => S.cells[j].m).length;
  }

  function place(S, safe, rng) {
    rng = rng || Math.random;
    const ban = new Set([safe].concat(nb(S, safe)));
    const pool = [];
    for (let i = 0; i < S.cells.length; i++) if (!ban.has(i)) pool.push(i);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    for (let k = 0; k < S.mines; k++) S.cells[pool[k]].m = true;
    recount(S);
    S.started = true;
  }

  function flood(S, i, out) {
    const q = [i];
    while (q.length) {
      const c = q.shift();
      const cell = S.cells[c];
      if (cell.st !== 0) continue;
      cell.st = 1; S.opened++; out.push(c);
      if (cell.n === 0) for (const j of nb(S, c)) if (S.cells[j].st === 0) q.push(j);
    }
  }

  function checkWin(S) {
    if (S.opened === S.cells.length - S.mines) {
      S.won = true; S.over = true;
      for (const c of S.cells) if (c.m && c.st !== 2) { c.st = 2; S.flags++; }
    }
  }

  function open(S, i, rng) {
    if (S.over || i < 0 || i >= S.cells.length) return { changed: false };
    if (S.cells[i].st !== 0) return { changed: false };
    if (!S.started) place(S, i, rng);
    const opened = [];
    if (S.cells[i].m) {
      S.over = true; S.won = false; S.exploded = i;
      S.cells[i].st = 1; S.opened++;
      return { changed: true, opened: [i], hit: true, over: true, won: false };
    }
    flood(S, i, opened);
    checkWin(S);
    return { changed: true, opened, hit: false, over: S.over, won: S.won };
  }

  function flag(S, i) {
    if (S.over || i < 0 || i >= S.cells.length || S.cells[i].st === 1) return { changed: false };
    const c = S.cells[i];
    if (c.st === 0) { c.st = 2; S.flags++; } else { c.st = 0; S.flags--; }
    return { changed: true, flagged: c.st === 2 };
  }

  function chord(S, i, rng) {
    const c = S.cells[i];
    if (S.over || c.st !== 1 || c.n === 0) return { changed: false };
    const around = nb(S, i);
    if (around.filter(j => S.cells[j].st === 2).length !== c.n) return { changed: false };
    const opened = [];
    let hit = false;
    for (const j of around) {
      if (S.cells[j].st !== 0) continue;
      if (S.cells[j].m) {
        S.over = true; S.won = false; S.exploded = j;
        S.cells[j].st = 1; S.opened++; opened.push(j); hit = true;
        break;
      }
      flood(S, j, opened);
    }
    if (!hit) checkWin(S);
    return { changed: true, opened, hit, over: S.over, won: S.won };
  }

  const E = { DIFFS, create, nb, recount, place, open, flag, chord, checkWin };
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  if (typeof window !== 'undefined') window.MineEngine = E;
})();