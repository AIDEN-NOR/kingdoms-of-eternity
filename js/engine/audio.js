// Era-Adaptive Procedural Web Audio Music & SFX Engine (Medieval -> Orchestral -> Industrial -> Modern -> Electronic)

class SoundManager {
  constructor() {
    this.enabled = true;
    this.volume = 0.7;
    this.ctx = null;
    this.musicTimer = null;
    this.step = 0;
    this.epoch = 1;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setEpoch(ep) { this.epoch = ep; }
  toggle() { this.enabled = !this.enabled; return this.enabled; }

  tone(freq, dur = 0.14, type = 'triangle', vol = 0.04, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      g.gain.setValueAtTime(vol * this.volume, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    } catch {}
  }

  click() { this.tone(420, 0.05, 'triangle', 0.03, 280); }
  gold() { this.tone(660, 0.08, 'triangle', 0.04); setTimeout(() => this.tone(880, 0.14, 'triangle', 0.04), 65); }
  build() { this.tone(240, 0.11, 'sawtooth', 0.03, 175); setTimeout(() => this.tone(360, 0.16, 'triangle', 0.04), 85); }
  sword() { this.tone(520, 0.07, 'sawtooth', 0.045, 130); }
  shot() { this.tone(860, 0.08, 'sine', 0.03, 290); }
  cannon() { this.tone(135, 0.32, 'sawtooth', 0.06, 42); }
  laser() { this.tone(780, 0.28, 'sine', 0.05, 1280); setTimeout(() => this.tone(520, 0.25, 'triangle', 0.04), 80); }
  epochFanfare() {
    [293.66, 369.99, 440, 587.33, 739.99].forEach((n, i) =>
      setTimeout(() => this.tone(n, 0.36, 'triangle', 0.05), i * 95));
  }
  victory() { this.epochFanfare(); }
  defeat() {
    [261.63, 233.08, 196, 146.83].forEach((n, i) =>
      setTimeout(() => this.tone(n, 0.35, 'sawtooth', 0.035), i * 130));
  }

  startMusic() {
    if (this.musicTimer) return;
    const scales = {
      medieval: [293.66, 0, 349.23, 392, 440, 392, 349.23, 0, 261.63, 329.63, 392, 0],
      orchestral: [261.63, 329.63, 392, 523.25, 493.88, 392, 329.63, 0, 293.66, 349.23, 440, 0],
      industrial: [146.83, 146.83, 220, 146.83, 174.61, 0, 164.81, 146.83, 130.81, 0, 146.83, 0],
      modern: [220, 0, 261.63, 329.63, 392, 329.63, 293.66, 0, 196, 246.94, 293.66, 0],
      electronic: [220, 329.63, 440, 659.25, 587.33, 440, 329.63, 493.88, 392, 587.33, 440, 0]
    };
    this.musicTimer = setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const style = this.epoch <= 1 ? 'medieval' : this.epoch <= 3 ? 'orchestral'
        : this.epoch <= 5 ? 'industrial' : this.epoch === 6 ? 'modern' : 'electronic';
      const arr = scales[style];
      const n = arr[this.step % arr.length];
      const wave = style === 'electronic' ? 'sine' : style === 'industrial' ? 'sawtooth' : 'triangle';
      if (n) this.tone(n, 0.55, wave, 0.015);
      if (this.step % 4 === 0) this.tone(n ? n / 2 : 110, 0.9, 'sine', 0.018);
      this.step++;
    }, 580);
  }
}

export const SFX = new SoundManager();
