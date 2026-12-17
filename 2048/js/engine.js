(function () {
  const SIZE = 4, WIN = 2048;
  const DIFFS = {
    casual: { id: 'casual', name: '休闲', desc: '4 块罕见 · 悔棋 5 次', four: 0.05, undo: 5, mult: 1 },
    normal: { id: 'normal', name: '标准', desc: '经典概率 · 悔棋 3 次', four: 0.10, undo: 3, mult: 1.5 },
    master: { id: 'master', name: '大师', desc: '4 块频发 · 悔棋 1 次', four: 0.20, undo: 1, mult: 2 }
  };
  const VEC = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } };

  function gridOf(S) {
    const g = [];
    for (let y = 0; y < SIZE; y++) g.push(new Array(SIZE).fill(null));
    for (const t of S.tiles) g[t.y][t.x] = t;
    return g;
  }

  function spawn(S, rng) {
    rng = rng || Math.random;
    const g = gridOf(S), free = [];
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++)
        if (!g[y][x]) free.push({ x, y });
    if (!free.length) return null;
    const p = free[Math.floor(rng() * free.length)];
    const t = { id: S.nextId++, x: p.x, y: p.y, v: rng() < S.diff.four ? 4 : 2 };
    S.tiles.push(t);
    return t;
  }

  function create(diffId, rng) {
    const diff = DIFFS[diffId] || DIFFS.normal;
    const S = {
      diff, tiles: [], nextId: 1, score: 0, moves: 0,
      over: false, won: false, continued: false, undoLeft: diff.undo
    };
    spawn(S, rng); spawn(S, rng);
    return S;
  }

  function canMove(S) {
    const g = gridOf(S);
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const t = g[y][x];
        if (!t) return true;
        if (x + 1 < SIZE && g[y][x + 1] && g[y][x + 1].v === t.v) return true;
        if (y + 1 < SIZE && g[y + 1][x] && g[y + 1][x].v === t.v) return true;
      }
    return false;
  }

  function move(S, dir, rng) {
    if (S.over) return { moved: false };
    const v = VEC[dir];
    if (!v) return { moved: false };
    const g = gridOf(S);
    const xs = [0, 1, 2, 3], ys = [0, 1, 2, 3];
    if (v.x === 1) xs.reverse();
    if (v.y === 1) ys.reverse();
    const moves = [], merges = [], merged = new Set();
    let gained = 0, moved = false;
    for (const y of ys) for (const x of xs) {
      const t = g[y][x];
      if (!t) continue;
      let cx = x, cy = y;
      for (;;) {
        const nx = cx + v.x, ny = cy + v.y;
        if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE || g[ny][nx]) break;
        cx = nx; cy = ny;
      }
      const nx = cx + v.x, ny = cy + v.y;
      const target = (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE) ? g[ny][nx] : null;
      if (target && target.v === t.v && !merged.has(target.id)) {
        g[y][x] = null;
        S.tiles.splice(S.tiles.indexOf(t), 1);
        target.v *= 2;
        merged.add(target.id);
        gained += target.v;
        moves.push({ id: t.id, fx: x, fy: y, tx: nx, ty: ny });
        merges.push({ id: target.id, x: nx, y: ny, v: target.v, from: [t.id, target.id] });
        moved = true;
        if (target.v === WIN) S.won = true;
      } else if (cx !== x || cy !== y) {
        g[y][x] = null; g[cy][cx] = t;
        t.x = cx; t.y = cy;
        moves.push({ id: t.id, fx: x, fy: y, tx: cx, ty: cy });
        moved = true;
      }
    }
    if (!moved) return { moved: false };
    S.moves++;
    const pts = Math.round(gained * S.diff.mult);
    S.score += pts;
    const sp = spawn(S, rng);
    S.over = !canMove(S);
    return { moved: true, moves, merges, gained: pts, spawn: sp, over: S.over };
  }

  function clone(S) {
    return {
      diff: S.diff, tiles: S.tiles.map(t => ({ id: t.id, x: t.x, y: t.y, v: t.v })),
      nextId: S.nextId, score: S.score, moves: S.moves,
      over: S.over, won: S.won, continued: S.continued, undoLeft: S.undoLeft
    };
  }

  const E = { SIZE, WIN, DIFFS, VEC, create, move, canMove, spawn, gridOf, clone };
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  if (typeof window !== 'undefined') window.Engine2048 = E;
})();