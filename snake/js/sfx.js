(function () {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem('snakeMuted') === '1'; } catch (e) {}

  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(f0, f1, dur, type, vol, delay) {
    if (muted) return;
    const c = ac(), t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol) {
    if (muted) return;
    const c = ac(), n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf;
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    src.connect(g); g.connect(c.destination);
    src.start();
  }

  const Sfx = {
    eat() { tone(520, 880, 0.12, 'square', 0.16); tone(880, 1320, 0.1, 'square', 0.1, 0.06); },
    turn() { tone(320, 320, 0.03, 'sine', 0.04); },
    die() { tone(300, 55, 0.5, 'sawtooth', 0.2); noise(0.4, 0.14); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.18, i * 0.12)); },
    start() { tone(440, 880, 0.15, 'triangle', 0.16); },
    pause() { tone(600, 300, 0.12, 'sine', 0.1); },
    click() { tone(700, 700, 0.04, 'sine', 0.07); },
    record() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.15, 'square', 0.13, i * 0.09)); },
    setMuted(m) {
      muted = m;
      try { localStorage.setItem('snakeMuted', m ? '1' : '0'); } catch (e) {}
    },
    isMuted() { return muted; },
    unlock() { if (!muted) ac(); }
  };
  window.SnakeSfx = Sfx;
})();