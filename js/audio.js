// Upbeat Sunlit Tropical Party Groove + Accelerating Fuse Heartbeat, Cooking Charge, Curve Pass, Deflect & KA-BOOM!
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class TickBoomAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this.danger = 0; // 0 .. 1 speeds up groove dramatically as bomb nears detonation!
    this.nextBeat = 0;
    this.step = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const c = this.ctx;
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -12;
      this.comp.ratio.value = 4;
      this.master = c.createGain();
      this.master.gain.value = this.muted ? 0 : 0.92;
      this.master.connect(this.comp);
      this.comp.connect(c.destination);

      this.musicBus = c.createGain();
      this.musicBus.gain.value = 0.20;
      this.musicBus.connect(this.master);

      this.sfx = c.createGain();
      this.sfx.gain.value = 1.0;
      this.sfx.connect(this.master);

      const len = c.sampleRate * 1.5;
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.92, this.ctx.currentTime, 0.03);
    return this.muted;
  }

  setDanger(v) {
    this.danger = Math.max(0, Math.min(1, v));
  }

  _tone(freq, t, dur, { type = 'sine', gain = 0.18, attack = 0.004, glide = null, dest = null } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(25, glide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || this.sfx);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  _noise(t, dur, { type = 'bandpass', freq = 1400, q = 1.6, gain = 0.22, sweep = null, dest = null } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(50, sweep), t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(dest || this.sfx);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }

  startMusic() {
    if (!this.ctx || this.started) return;
    this.started = true;
    this.nextBeat = this.ctx.currentTime + 0.08;
    this.step = 0;
    this.timer = setInterval(() => this._schedule(), 40);
  }

  _schedule() {
    const c = this.ctx;
    const bpm = 116 + this.danger * 34;
    const spb = 60 / bpm / 2;
    const chords = [
      { bass: 48, notes: [64, 67, 71] },
      { bass: 50, notes: [65, 69, 72] },
      { bass: 45, notes: [60, 64, 67] },
      { bass: 43, notes: [62, 67, 71] },
    ];
    while (this.nextBeat < c.currentTime + 0.18) {
      const t = this.nextBeat;
      const bar = Math.floor(this.step / 8) % 4;
      const sub = this.step % 8;
      const ch = chords[bar];
      const bus = this.musicBus;

      if (sub === 0 || sub === 3 || sub === 6) {
        this._tone(NOTE(ch.bass + (sub === 6 ? 7 : 0)), t, spb * 1.1, { type: 'triangle', gain: 0.34, dest: bus });
      }
      if (sub === 2 || sub === 5) {
        ch.notes.forEach((n) => this._tone(NOTE(n), t, spb * 0.85, { type: 'sine', gain: 0.085, dest: bus }));
      }
      if (sub === 0 || sub === 4) {
        this._tone(92, t, 0.09, { type: 'sine', gain: 0.24, glide: 48, dest: bus });
      }
      if (sub % 2 === 1) {
        this._noise(t, 0.025, { type: 'highpass', freq: 7000, gain: 0.05, dest: bus });
      }
      this.nextBeat += spb;
      this.step++;
    }
  }

  fuseTick(urgency = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = 680 + urgency * 760;
    this._tone(f, t, 0.045, { type: 'triangle', gain: 0.18 + urgency * 0.22, glide: f * 0.72 });
  }

  cookStep(mult = 2) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const n = 67 + mult * 3;
    this._tone(NOTE(n), t, 0.18, { type: 'triangle', gain: 0.24 });
    this._tone(NOTE(n + 12), t, 0.14, { type: 'sine', gain: 0.11 });
  }

  passWhoosh(isCurve = false, mult = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(isCurve ? 420 : 320, t, 0.14, { type: 'triangle', gain: 0.32, glide: isCurve ? 960 : 660 });
    this._noise(t, 0.15, { type: 'bandpass', freq: isCurve ? 2200 : 1400, sweep: 3800, gain: 0.24 });
    if (mult >= 3) {
      [76, 80, 83, 88].forEach((n, i) => this._tone(NOTE(n), t + 0.02 + i * 0.032, 0.28, { type: 'sine', gain: 0.14 }));
    }
  }

  catchPlop() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(240, t, 0.09, { type: 'sine', gain: 0.34, glide: 420 });
  }

  fakeJuke() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(520, t, 0.08, { type: 'triangle', gain: 0.26, glide: 780 });
    this._tone(680, t + 0.07, 0.09, { type: 'triangle', gain: 0.22, glide: 480 });
  }

  deflectBoomerang() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(260, t, 0.18, { type: 'triangle', gain: 0.72, glide: 820 });
    this._noise(t, 0.16, { type: 'bandpass', freq: 2400, sweep: 680, gain: 0.50 });
    [76, 83, 88, 95].forEach((n, i) => this._tone(NOTE(n), t + 0.03 + i * 0.035, 0.32, { type: 'sine', gain: 0.16 }));
  }

  kaboom() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // Playful giant party balloon-bomb blast + cartoon comic boing!
    this._tone(135, t, 0.45, { type: 'sine', gain: 0.82, glide: 38 });
    this._noise(t, 0.42, { type: 'lowpass', freq: 1800, sweep: 320, gain: 0.62 });
    this._tone(420, t + 0.10, 0.28, { type: 'triangle', gain: 0.26, glide: 180 });
  }

  fireworkPop() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(165, t, 0.26, { type: 'sine', gain: 0.50, glide: 52 });
    this._noise(t, 0.30, { type: 'highpass', freq: 2400, sweep: 6200, gain: 0.26 });
    [84, 88, 91].forEach((n, i) => this._tone(NOTE(n), t + 0.03 + i * 0.035, 0.36, { type: 'sine', gain: 0.10 }));
  }

  coinTick(idx = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [76, 79, 81, 84, 86, 88, 91, 93, 96];
    this._tone(NOTE(notes[Math.min(notes.length - 1, idx)]), t, 0.14, { type: 'sine', gain: 0.12 });
  }

  starStamp(idx = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const n = [72, 76, 84][Math.min(2, idx)];
    this._tone(NOTE(n), t, 0.45, { type: 'triangle', gain: 0.26 });
    this._tone(NOTE(n + 12), t, 0.32, { type: 'sine', gain: 0.14 });
  }

  victory(won) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (won) {
      [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => {
        this._tone(NOTE(n), t + i * 0.06, 0.58, { type: 'triangle', gain: 0.22 });
      });
      setTimeout(() => this.fireworkPop(), 220);
      setTimeout(() => this.fireworkPop(), 560);
    } else {
      [64, 62, 60, 55].forEach((n, i) => {
        this._tone(NOTE(n), t + i * 0.14, 0.34, { type: 'triangle', gain: 0.15 });
      });
    }
  }
}
