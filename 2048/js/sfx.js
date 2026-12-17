(function () {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem('2048Muted') === '1'; } catch (e) {}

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

  function whoosh(dur, vol) {
    if (muted) return;
    const c = ac(), n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    src.buffer = buf;
    f.type = 'bandpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start();
  }

  const Sfx = {
    slide() { whoosh(0.09, 0.06); },
    merge(v) {
      const k = Math.min(11, Math.log2(v));
      tone(280 + k * 55, 420 + k * 70, 0.12, 'triangle', 0.16);
      tone(560 + k * 90, 840 + k * 110, 0.09, 'sine', 0.08, 0.04);
    },
    spawn() { tone(900, 900, 0.03, 'sine', 0.04); },
    undo() { tone(500, 260, 0.12, 'sine', 0.1); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.18, i * 0.11)); },
    over() { tone(320, 70, 0.5, 'sawtooth', 0.16); },
    record() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.15, 'square', 0.12, i * 0.09)); },
    start() { tone(440, 880, 0.15, 'triangle', 0.15); },
    click() { tone(700, 700, 0.04, 'sine', 0.07); },
    setMuted(m) {
      muted = m;
      try { localStorage.setItem('2048Muted', m ? '1' : '0'); } catch (e) {}
    },
    isMuted() { return muted; },
    unlock() { if (!muted) ac(); }
  };
  window.Sfx2048 = Sfx;
})();