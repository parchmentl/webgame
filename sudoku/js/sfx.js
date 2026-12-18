(function () {
  let ctx = null, muted = false;
  try { muted = localStorage.getItem('sudokuMuted') === '1'; } catch (e) {}
  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f0, f1, dur, type, vol, delay) {
    if (muted) return;
    try {
      const c = ac(), t = c.currentTime + (delay || 0);
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
      g.gain.setValueAtTime(vol || .12, t);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t); o.stop(t + dur + .02);
    } catch (e) {}
  }
  const S = {
    unlock() { if (!muted) try { ac(); } catch (e) {} },
    isMuted() { return muted; },
    setMuted(m) {
      muted = m;
      try { localStorage.setItem('sudokuMuted', m ? '1' : '0'); } catch (e) {}
    },
    select() { tone(620, 620, .04, 'sine', .05); },
    place(v) { tone(300 + v * 42, 520 + v * 42, .09, 'triangle', .1); },
    erase() { tone(340, 180, .08, 'sine', .07); },
    note() { tone(880, 980, .04, 'square', .035); },
    error() { tone(150, 90, .22, 'sawtooth', .09); },
    undo() { tone(420, 260, .08, 'sine', .07); },
    hint() { tone(700, 1200, .14, 'sine', .09); },
    pause() { tone(500, 300, .12, 'sine', .07); },
    start() { tone(440, 660, .12, 'triangle', .09); tone(660, 880, .14, 'triangle', .08, .1); },
    click() { tone(760, 760, .04, 'sine', .05); },
    win() { [523, 659, 784, 1046].forEach((f, k) => tone(f, f, .22, 'triangle', .1, k * .12)); },
    record() { [1046, 1318, 1568].forEach((f, k) => tone(f, f, .18, 'sine', .09, k * .09)); }
  };
  window.SudokuSfx = S;
})();