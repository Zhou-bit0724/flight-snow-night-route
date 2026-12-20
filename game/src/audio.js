// Synthesized sound: twin-engine hum that follows airspeed, ring chimes that
// climb with the combo, lantern sparkle, hazard thuds and a soft wind bed.
// Everything is WebAudio oscillators and filtered noise — no audio files.

export class FlightAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.windGain = null;
  }

  // Browsers only allow audio after a gesture; called on launch/click.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    const ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(ctx.destination);

    // Engine: two detuned saws through a low-pass, pitch tied to speed.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    filter.connect(this.engineGain).connect(this.master);
    this.engineOsc = [0, 7].map((detune) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 58;
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start();
      return osc;
    });
    this.engineFilter = filter;

    // Wind: looped noise buffer through a band-pass.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 700;
    band.Q.value = 0.6;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    noise.connect(band).connect(this.windGain).connect(this.master);
    noise.start();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.9;
  }

  // Called every frame while flying; silent on menus.
  update(speedKmh, boosting, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const level = flying ? 0.05 + Math.min(0.05, speedKmh / 9000) : 0;
    this.engineGain.gain.setTargetAtTime(level, t, 0.15);
    this.windGain.gain.setTargetAtTime(flying ? (boosting ? 0.07 : 0.03) : 0, t, 0.2);
    const pitch = 46 + speedKmh * 0.16 + (boosting ? 14 : 0);
    for (const osc of this.engineOsc) osc.frequency.setTargetAtTime(pitch, t, 0.12);
    this.engineFilter.frequency.setTargetAtTime(320 + speedKmh * 1.1, t, 0.15);
  }

  tone(freq, delay, length, type = 'sine', volume = 0.16) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(this.master);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }

  ringChime(combo, perfect) {
    const base = 523 * Math.pow(2, Math.min(combo, 8) / 12);
    this.tone(base, 0, 0.35, 'sine', 0.18);
    this.tone(base * 1.5, 0.07, 0.4, 'sine', 0.14);
    if (perfect) this.tone(base * 2, 0.14, 0.55, 'triangle', 0.16);
  }

  graze() { this.tone(392, 0, 0.22, 'triangle', 0.1); }
  miss() { this.tone(196, 0, 0.3, 'sine', 0.1); }
  lantern() {
    this.tone(880, 0, 0.25, 'sine', 0.12);
    this.tone(1318, 0.08, 0.35, 'sine', 0.1);
  }
  thud() {
    this.tone(64, 0, 0.45, 'sine', 0.34);
    this.tone(96, 0.02, 0.3, 'triangle', 0.2);
  }
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, i * 0.13, 0.6, 'triangle', 0.16));
  }
  click() { this.tone(660, 0, 0.08, 'triangle', 0.08); }
}
