(function () {
  const GRID = 20;
  const DIFFS = {
    casual: { id: 'casual', name: '休闲', desc: '慢速起步 · 加速平缓', start: 460, min: 170, step: 4, mult: 1 },
    normal: { id: 'normal', name: '标准', desc: '经典速度 · 稳步加速', start: 380, min: 110, step: 4, mult: 1.5 },
    master: { id: 'master', name: '大师', desc: '高速起步 · 极限反应', start: 300, min: 70, step: 5, mult: 2 }
  };
  const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

  function speedFor(diff, eaten) {
    return Math.max(diff.min, diff.start - eaten * diff.step);
  }

  function randomFood(S, rng) {
    rng = rng || Math.random;
    const free = [];
    for (let y = 0; y < GRID; y++)
      for (let x = 0; x < GRID; x++)
        if (!S.snake.some(s => s.x === x && s.y === y)) free.push({ x, y });
    return free.length ? free[Math.floor(rng() * free.length)] : null;
  }

  function create(diffId, rng) {
    const diff = DIFFS[diffId] || DIFFS.normal;
    const S = {
      diff, snake: [{ x: 10, y: 10 }], dir: { x: 1, y: 0 }, queue: [],
      food: null, score: 0, eaten: 0, ticks: 0,
      speed: diff.start, dead: false, won: false, reason: null
    };
    S.food = randomFood(S, rng);
    return S;
  }

  function setDir(S, name) {
    const d = DIRS[name];
    if (!d || S.dead || S.won) return false;
    const last = S.queue.length ? S.queue[S.queue.length - 1] : S.dir;
    if (d.x === -last.x && d.y === -last.y) return false;
    if (d.x === last.x && d.y === last.y) return false;
    if (S.queue.length >= 2) return false;
    S.queue.push({ x: d.x, y: d.y });
    return true;
  }

  function step(S) {
    if (S.dead || S.won) return null;
    if (S.queue.length) S.dir = S.queue.shift();
    const head = { x: S.snake[0].x + S.dir.x, y: S.snake[0].y + S.dir.y };
    if (head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID) {
      S.dead = true; S.reason = 'wall';
      return { die: 'wall' };
    }
    const eat = !!S.food && head.x === S.food.x && head.y === S.food.y;
    const body = eat ? S.snake : S.snake.slice(0, -1);
    if (body.some(s => s.x === head.x && s.y === head.y)) {
      S.dead = true; S.reason = 'self';
      return { die: 'self' };
    }
    S.snake.unshift(head);
    S.ticks++;
    if (!eat) { S.snake.pop(); return { move: true }; }
    S.eaten++;
    S.score += Math.round(10 * S.diff.mult);
    S.speed = speedFor(S.diff, S.eaten);
    const f = randomFood(S);
    if (!f) { S.won = true; S.food = null; return { eat: true, win: true }; }
    S.food = f;
    return { eat: true };
  }

  const E = { GRID, DIFFS, DIRS, create, step, setDir, speedFor, randomFood };
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  if (typeof window !== 'undefined') window.SnakeEngine = E;
})();