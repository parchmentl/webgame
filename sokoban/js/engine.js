(function () {
  const LEVELS = [
    { name: '初推', par: 5, map: [
      '#####',
      '#@  #',
      '# $ #',
      '# . #',
      '#####'
    ] },
    { name: '并排', par: 13, map: [
      '#######',
      '#  @  #',
      '# $$$ #',
      '# ... #',
      '#     #',
      '#######'
    ] },
    { name: '回廊', par: 8, map: [
      '########',
      '#      #',
      '# .$@  #',
      '# .$   #',
      '#      #',
      '########'
    ] },
    { name: '十字', par: 12, map: [
      '#######',
      '#  .  #',
      '#  $  #',
      '#.$@$.#',
      '#  $  #',
      '#  .  #',
      '#######'
    ] },
    { name: '绕墙', par: 28, map: [
      '########',
      '#   #  #',
      '# $ # .#',
      '# @$  .#',
      '#   #  #',
      '########'
    ] },
    { name: '错位', par: 29, map: [
      '#########',
      '#       #',
      '# $$..  #',
      '# @     #',
      '# $ .   #',
      '#       #',
      '#########'
    ] },
    { name: '上下', par: 20, map: [
      '########',
      '#  ..  #',
      '#  $$  #',
      '#      #',
      '#  $$  #',
      '#  ..  #',
      '#  @   #',
      '########'
    ] },
    { name: '窄桥', par: 23, map: [
      '#########',
      '#   #   #',
      '# $   . #',
      '#   #   #',
      '## ### ##',
      '#   #   #',
      '# @ $ . #',
      '#   #   #',
      '#########'
    ] },
    { name: '四隅', par: 31, map: [
      '#######',
      '#.   .#',
      '# $ $ #',
      '#  @  #',
      '# $ $ #',
      '#.   .#',
      '#######'
    ] },
    { name: '归位', par: 39, map: [
      '#########',
      '#  ...  #',
      '#  $$$  #',
      '#   #   #',
      '#  $ .  #',
      '#  @    #',
      '#########'
    ] }
  ];

  const K = (r, c) => r + ',' + c;

  function create(idx) {
    const L = LEVELS[idx] || LEVELS[0];
    const walls = new Set(), targets = new Set(), boxes = [];
    let player = { r: 1, c: 1 };
    const rows = L.map.length, cols = L.map[0].length;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = L.map[r][c];
      if (ch === '#') walls.add(K(r, c));
      if (ch === '.' || ch === '*' || ch === '+') targets.add(K(r, c));
      if (ch === '$' || ch === '*') boxes.push({ r, c });
      if (ch === '@' || ch === '+') player = { r, c };
    }
    return { idx, name: L.name, par: L.par, rows, cols, walls, targets, boxes, player, moves: 0, pushes: 0, won: false, hist: [] };
  }

  function boxAt(S, r, c) {
    for (let i = 0; i < S.boxes.length; i++) if (S.boxes[i].r === r && S.boxes[i].c === c) return i;
    return -1;
  }

  function onTarget(S, b) { return S.targets.has(K(b.r, b.c)); }

  function solved(S) { return S.boxes.every(b => onTarget(S, b)); }

  function cornered(S, r, c) {
    const w = (rr, cc) => S.walls.has(K(rr, cc));
    return (w(r - 1, c) || w(r + 1, c)) && (w(r, c - 1) || w(r, c + 1));
  }

  function deadlock(S) {
    return S.boxes.some(b => !onTarget(S, b) && cornered(S, b.r, b.c));
  }

  function snap(S) {
    return { p: { r: S.player.r, c: S.player.c }, b: S.boxes.map(b => ({ r: b.r, c: b.c })), m: S.moves, u: S.pushes };
  }

  function step(S, dr, dc) {
    if (S.won) return { changed: false };
    const nr = S.player.r + dr, nc = S.player.c + dc;
    if (S.walls.has(K(nr, nc))) return { changed: false };
    const bi = boxAt(S, nr, nc);
    let pushed = false;
    if (bi >= 0) {
      const br = nr + dr, bc = nc + dc;
      if (S.walls.has(K(br, bc)) || boxAt(S, br, bc) >= 0) return { changed: false };
      S.hist.push(snap(S));
      S.boxes[bi].r = br; S.boxes[bi].c = bc;
      S.pushes++; pushed = true;
    } else {
      S.hist.push(snap(S));
    }
    S.player.r = nr; S.player.c = nc;
    S.moves++;
    S.won = solved(S);
    return { changed: true, pushed, bi, won: S.won, dead: deadlock(S) };
  }

  function undo(S) {
    if (!S.hist.length || S.won) return false;
    const s = S.hist.pop();
    S.player = s.p; S.boxes = s.b; S.moves = s.m; S.pushes = s.u;
    return true;
  }

  const E = { LEVELS, create, step, undo, deadlock, solved, boxAt, onTarget };
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  if (typeof window !== 'undefined') window.SokobanEngine = E;
})();