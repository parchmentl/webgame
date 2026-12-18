(function () {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem('minesMuted') === '1'; } catch (e) {}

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

  function noise(dur, vol, freq) {
    if (muted) return;
    const c = ac(), n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    src.buffer = buf;
    f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start();
  }

  const Sfx = {
    open() { tone(660, 520, 0.05, 'sine', 0.07); },
    cascade() { noise(0.16, 0.05, 2400); tone(520, 880, 0.14, 'sine', 0.06); },
    flag() { tone(880, 1240, 0.06, 'square', 0.06); },
    unflag() { tone(1240, 700, 0.06, 'square', 0.05); },
    chord() { tone(700, 700, 0.04, 'sine', 0.06); tone(940, 940, 0.04, 'sine', 0.06, 0.05); },
    boom() { noise(0.5, 0.3, 900); tone(180, 40, 0.5, 'sawtooth', 0.22); },
    win() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.16, i * 0.09)); },
    record() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.15, 'square', 0.1, i * 0.09)); },
    start() { tone(440, 880, 0.15, 'triangle', 0.14); },
    click() { tone(700, 700, 0.04, 'sine', 0.06); },
    pause() { tone(500, 320, 0.1, 'sine', 0.08); },
    setMuted(m) {
      muted = m;
      try { localStorage.setItem('minesMuted', m ? '1' : '0'); } catch (e) {}
    },
    isMuted() { return muted; },
    unlock() { if (!muted) ac(); }
  };
  window.MineSfx = Sfx;
})();