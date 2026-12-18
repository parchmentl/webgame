(function () {
  let muted = false;
  try { muted = localStorage.getItem('sokobanMuted') === '1'; } catch (e) {}
  let ctx = null;
  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f0, f1, dur, type, vol, delay) {
    if (muted) return;
    const c = ac(), t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq) {
    if (muted) return;
    const c = ac(), t = c.currentTime;
    const n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start(t);
  }
  const Sfx = {
    unlock() { if (!muted) ac(); },
    isMuted() { return muted; },
    setMuted(m) {
      muted = m;
      try { localStorage.setItem('sokobanMuted', m ? '1' : '0'); } catch (e) {}
    },
    step() { tone(340, 300, 0.06, 'triangle', 0.12); },
    push() { noise(0.09, 0.25, 500); tone(140, 90, 0.1, 'square', 0.1); },
    goal() { tone(660, 990, 0.14, 'sine', 0.2); tone(990, 1320, 0.16, 'sine', 0.14, 0.08); },
    undo() { tone(300, 420, 0.08, 'triangle', 0.14); },
    restart() { tone(520, 260, 0.12, 'sawtooth', 0.12); },
    dead() { tone(220, 110, 0.25, 'sawtooth', 0.16); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.2, i * 0.09)); },
    star() { tone(1320, 1760, 0.12, 'sine', 0.16); },
    record() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.14, 'sine', 0.18, i * 0.08)); },
    start() { tone(392, 523, 0.12, 'triangle', 0.16); tone(523, 659, 0.12, 'triangle', 0.14, 0.1); },
    click() { tone(880, 660, 0.05, 'square', 0.08); },
    lock() { tone(180, 140, 0.09, 'square', 0.1); }
  };
  window.SokobanSfx = Sfx;
})();