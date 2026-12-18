(function () {
  const DIFFS = {
    casual: { name: '休闲', clues: 40 },
    normal: { name: '标准', clues: 32 },
    master: { name: '大师', clues: 26 }
  };
  const ROW = [], COL = [], BOX = [], PEERS = [];
  for (let i = 0; i < 81; i++) {
    ROW[i] = (i / 9) | 0; COL[i] = i % 9;
    BOX[i] = (((i / 9) | 0) / 3 | 0) * 3 + ((i % 9) / 3 | 0);
  }
  for (let i = 0; i < 81; i++) {
    const s = [];
    for (let j = 0; j < 81; j++) {
      if (j !== i && (ROW[j] === ROW[i] || COL[j] === COL[i] || BOX[j] === BOX[i])) s.push(j);
    }
    PEERS[i] = s;
  }
  const bits = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function masksOf(g) {
    const r = Array(9).fill(0), c = Array(9).fill(0), b = Array(9).fill(0);
    for (let i = 0; i < 81; i++) if (g[i]) { const m = 1 << g[i]; r[ROW[i]] |= m; c[COL[i]] |= m; b[BOX[i]] |= m; }
    return { r, c, b };
  }
  function countSolutions(g, cap) {
    const { r, c, b } = masksOf(g);
    const work = g.slice();
    const empt = [];
    for (let i = 0; i < 81; i++) if (!work[i]) empt.push(i);
    let count = 0;
    function bt() {
      if (count >= cap) return;
      let best = -1, bestUsed = 0, bestN = 10;
      for (const i of empt) {
        if (work[i]) continue;
        const used = r[ROW[i]] | c[COL[i]] | b[BOX[i]];
        const n = 9 - bits(used);
        if (n === 0) return;
        if (n < bestN) { bestN = n; best = i; bestUsed = used; if (n === 1) break; }
      }
      if (best < 0) { count++; return; }
      for (let v = 1; v <= 9; v++) {
        const m = 1 << v;
        if (bestUsed & m) continue;
        work[best] = v; r[ROW[best]] |= m; c[COL[best]] |= m; b[BOX[best]] |= m;
        bt();
        work[best] = 0; r[ROW[best]] ^= m; c[COL[best]] ^= m; b[BOX[best]] ^= m;
        if (count >= cap) return;
      }
    }
    bt();
    return count;
  }
  function fullGrid() {
    const g = Array(81).fill(0);
    const { r, c, b } = masksOf(g);
    function fill(i) {
      if (i === 81) return true;
      for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
        const m = 1 << v;
        if ((r[ROW[i]] | c[COL[i]] | b[BOX[i]]) & m) continue;
        g[i] = v; r[ROW[i]] |= m; c[COL[i]] |= m; b[BOX[i]] |= m;
        if (fill(i + 1)) return true;
        g[i] = 0; r[ROW[i]] ^= m; c[COL[i]] ^= m; b[BOX[i]] ^= m;
      }
      return false;
    }
    fill(0);
    return g;
  }
  function generate(diff) {
    const solution = fullGrid();
    const puzzle = solution.slice();
    let clues = 81;
    const target = (DIFFS[diff] || DIFFS.normal).clues;
    for (const i of shuffle(Array.from({ length: 81 }, (_, k) => k))) {
      if (clues <= target) break;
      const v = puzzle[i];
      puzzle[i] = 0;
      if (countSolutions(puzzle, 2) !== 1) puzzle[i] = v; else clues--;
    }
    return { puzzle, solution };
  }
  function solved(S) { return S.board.every((v, i) => v === S.solution[i]); }
  function create(diff) {
    const d = DIFFS[diff] ? diff : 'normal';
    const { puzzle, solution } = generate(d);
    return {
      diff: d, puzzle, solution, board: puzzle.slice(), notes: Array(81).fill(0),
      sel: puzzle.indexOf(0), mistakes: 0, hints: 3, hintsUsed: 0,
      elapsed: 0, won: false, paused: false, hist: []
    };
  }
  function snap(S) { S.hist.push({ board: S.board.slice(), notes: S.notes.slice() }); }
  function conflicts(board, i) {
    const v = board[i];
    if (!v) return [];
    return PEERS[i].filter(p => board[p] === v);
  }
  function place(S, i, v) {
    if (S.won || S.paused || i == null || i < 0 || S.puzzle[i]) return { changed: false };
    if (v === S.board[i]) return { changed: false };
    snap(S);
    S.board[i] = v;
    S.notes[i] = 0;
    const ev = { changed: true, wrong: false, won: false };
    if (v) {
      if (v !== S.solution[i]) { S.mistakes++; ev.wrong = true; }
      else for (const p of PEERS[i]) S.notes[p] &= ~(1 << v);
    }
    if (solved(S)) { S.won = true; ev.won = true; }
    return ev;
  }
  function note(S, i, v) {
    if (S.won || S.paused || i == null || i < 0 || S.puzzle[i] || S.board[i]) return false;
    snap(S);
    S.notes[i] ^= 1 << v;
    return true;
  }
  function undo(S) {
    if (S.won || S.paused || !S.hist.length) return false;
    const h = S.hist.pop();
    S.board = h.board; S.notes = h.notes;
    return true;
  }
  function hint(S) {
    if (S.won || S.paused || S.hints <= 0) return null;
    const bad = j => !S.puzzle[j] && S.board[j] !== S.solution[j];
    let i = S.sel;
    if (i == null || i < 0 || !bad(i)) {
      const cands = [];
      for (let j = 0; j < 81; j++) if (bad(j)) cands.push(j);
      if (!cands.length) return null;
      i = cands[(Math.random() * cands.length) | 0];
    }
    snap(S);
    S.board[i] = S.solution[i];
    S.notes[i] = 0;
    for (const p of PEERS[i]) S.notes[p] &= ~(1 << S.solution[i]);
    S.hints--; S.hintsUsed++; S.sel = i;
    const ev = { i, won: false };
    if (solved(S)) { S.won = true; ev.won = true; }
    return ev;
  }
  function remaining(S, v) { return 9 - S.board.filter(x => x === v).length; }
  const E = { DIFFS, ROW, COL, BOX, PEERS, generate, countSolutions, create, place, note, undo, hint, conflicts, remaining, solved };
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  if (typeof window !== 'undefined') window.SudokuEngine = E;
})();