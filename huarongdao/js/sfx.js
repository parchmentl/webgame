(function () {
  let ctx = null, muted = localStorage.getItem('hrdMuted') === '1';
  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f, t0, dur, type, g) {
    if (muted) return;
    const c = ac(), o = c.createOscillator(), v = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, c.currentTime + t0);
    v.gain.setValueAtTime(0.0001, c.currentTime + t0);
    v.gain.exponentialRampToValueAtTime(g || 0.16, c.currentTime + t0 + 0.012);
    v.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(v); v.connect(c.destination);
    o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.02);
  }
  const api = {
    unlock() { if (!muted) ac(); },
    isMuted() { return muted; },
    setMuted(m) { muted = m; localStorage.setItem('hrdMuted', m ? '1' : '0'); },
    select() { tone(660, 0, 0.07, 'triangle', 0.1); },
    slide() { tone(240, 0, 0.09, 'triangle', 0.14); tone(360, 0.05, 0.09, 'triangle', 0.1); },
    bump() { tone(110, 0, 0.1, 'square', 0.08); },
    undo() { tone(440, 0, 0.07, 'sine', 0.12); tone(330, 0.06, 0.09, 'sine', 0.1); },
    hint() { tone(880, 0, 0.09, 'sine', 0.12); tone(1174, 0.08, 0.12, 'sine', 0.1); },
    pause() { tone(330, 0, 0.1, 'sine', 0.12); tone(220, 0.09, 0.14, 'sine', 0.1); },
    start() { tone(523, 0, 0.09, 'triangle', 0.14); tone(659, 0.08, 0.09, 'triangle', 0.14); tone(784, 0.16, 0.14, 'triangle', 0.14); },
    click() { tone(700, 0, 0.05, 'triangle', 0.08); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.2, 'triangle', 0.16)); },
    record() { [1046, 1318, 1568].forEach((f, i) => tone(f, i * 0.09, 0.16, 'sine', 0.12)); },
    unlocked() { tone(659, 0, 0.1, 'triangle', 0.14); tone(880, 0.1, 0.16, 'triangle', 0.14); }
  };
  window.HuarongSfx = api;
})();