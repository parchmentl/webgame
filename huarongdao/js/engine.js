(function () {
  const W = 4, H = 5, GOAL = 13;
  const SHAPES = [[2, 2], [2, 1], [1, 2], [1, 2], [1, 2], [1, 2], [1, 1], [1, 1], [1, 1], [1, 1]];
  const KINDS = ['cao', 'guan', 'vert', 'vert', 'vert', 'vert', 'sold', 'sold', 'sold', 'sold'];
  const NAMES = ['曹操', '关羽', '张飞', '赵云', '马超', '黄忠', '兵', '兵', '兵', '兵'];
  const LAYOUTS = [
    { name: '齐头并进', pos: [1, 13, 0, 3, 12, 15, 8, 9, 10, 11] },
    { name: '兵分三路', pos: [1, 13, 0, 3, 8, 11, 9, 10, 16, 19] },
    { name: '指挥若定', pos: [1, 9, 0, 3, 12, 15, 8, 11, 13, 14] },
    { name: '层层设防', pos: [1, 13, 0, 3, 8, 11, 9, 10, 17, 18] },
    { name: '水泄不通', pos: [1, 9, 0, 3, 8, 11, 13, 14, 17, 18] },
    { name: '横刀立马', pos: [1, 9, 0, 3, 8, 11, 13, 14, 16, 19] }
  ];
  const PAR = [85, 99, 100, 101, 114, 116];
  const DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0]];

  const enc = (x, y) => y * W + x;
  function cellsOf(i, p) {
    const [w, h] = SHAPES[i], x = p % W, y = (p / W) | 0, out = [];
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) out.push(enc(x + dx, y + dy));
    return out;
  }
  function occupancy(st) {
    const g = new Uint8Array(W * H);
    for (let i = 0; i < 10; i++) for (const c of cellsOf(i, st[i])) g[c] = i + 1;
    return g;
  }
  function stepOk(st, g, i, dx, dy) {
    const [w, h] = SHAPES[i], x = st[i] % W, y = (st[i] / W) | 0;
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx + w > W || ny + h > H) return false;
    for (let cy = 0; cy < h; cy++) for (let cx = 0; cx < w; cx++) {
      const c = enc(nx + cx, ny + cy), o = g[c];
      if (o && o !== i + 1) return false;
    }
    return true;
  }
  function keyOf(st) {
    const v = [st[2], st[3], st[4], st[5]].sort((a, b) => a - b);
    const s = [st[6], st[7], st[8], st[9]].sort((a, b) => a - b);
    return st[0] + '|' + st[1] + '|' + v.join(',') + '|' + s.join(',');
  }
  function bfs(start, wantPath) {
    const seen = new Map([[keyOf(start), 0]]);
    const nodes = [{ st: start, prev: -1, mv: null, d: 0 }];
    let head = 0;
    while (head < nodes.length) {
      const ni = head++, nd = nodes[ni];
      if (nd.st[0] === GOAL) {
        if (!wantPath) return nd.d;
        const path = [];
        for (let k = ni; k > 0; k = nodes[k].prev) path.push(nodes[k].mv);
        return { dist: nd.d, first: path[path.length - 1] };
      }
      const g = occupancy(nd.st);
      for (let i = 0; i < 10; i++) for (const [dx, dy] of DIRS) {
        if (!stepOk(nd.st, g, i, dx, dy)) continue;
        const ns = nd.st.slice();
        ns[i] = enc(ns[i] % W + dx, ((ns[i] / W) | 0) + dy);
        const k = keyOf(ns);
        if (seen.has(k)) continue;
        seen.set(k, nodes.length);
        nodes.push({ st: ns, prev: ni, mv: [i, dx, dy], d: nd.d + 1 });
      }
      if (nodes.length > 300000) return wantPath ? null : -1;
    }
    return wantPath ? null : -1;
  }
  function parOf(li) { return bfs(LAYOUTS[li].pos.slice(), false); }
  function stars(moves, par) { return moves <= par ? 3 : moves <= Math.ceil(par * 1.3) ? 2 : 1; }

  function create(li) {
    return {
      li, pos: LAYOUTS[li].pos.slice(), moves: 0, hints: 3, hintsUsed: 0,
      elapsed: 0, won: false, paused: false, sel: -1, hist: []
    };
  }
  function maxSlide(S, i, dx, dy) {
    const st = S.pos, g = occupancy(st);
    let n = 0, cur = st.slice();
    while (n < 4 && stepOk(cur, occupancy(cur), i, dx, dy)) {
      cur[i] = enc(cur[i] % W + dx, ((cur[i] / W) | 0) + dy);
      n++;
    }
    return n;
  }
  function move(S, i, dx, dy, n) {
    if (S.won || S.paused || i < 0 || i > 9) return { changed: false };
    const lim = maxSlide(S, i, dx, dy);
    const k = Math.min(n || 1, lim);
    if (k <= 0) return { changed: false };
    S.hist.push({ pos: S.pos.slice(), moves: S.moves });
    for (let t = 0; t < k; t++) S.pos[i] = enc(S.pos[i] % W + dx, ((S.pos[i] / W) | 0) + dy);
    S.moves += k;
    S.sel = i;
    if (S.pos[0] === GOAL) S.won = true;
    return { changed: true, cells: k, won: S.won };
  }
  function undo(S) {
    if (S.won || S.paused || !S.hist.length) return false;
    const h = S.hist.pop();
    S.pos = h.pos; S.moves = h.moves;
    return true;
  }
  function hint(S) {
    if (S.won || S.paused || S.hints <= 0) return null;
    const r = bfs(S.pos.slice(), true);
    if (!r || !r.first) return null;
    S.hints--; S.hintsUsed++;
    return { id: r.first[0], dx: r.first[1], dy: r.first[2], dist: r.dist };
  }
  function solved(S) { return S.pos[0] === GOAL; }

  const api = { W, H, GOAL, SHAPES, KINDS, NAMES, LAYOUTS, PAR, DIRS, enc, cellsOf, occupancy, stepOk, keyOf, parOf, stars, create, maxSlide, move, undo, hint, solved };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HuarongEngine = api;
})();