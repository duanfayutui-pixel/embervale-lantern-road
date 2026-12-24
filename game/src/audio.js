// Procedural sound: soft wind, birdsong chirps, chimes and a festival
// arpeggio, all synthesized so the game ships no audio files.

export class ValleyAudio {
  constructor() {
    this.context = null;
    this.muted = false;
    this.nextBird = 0;
  }

  start() {
    if (this.context) {
      this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
    this.startWind();
  }

  startWind() {
    const ctx = this.context;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.025 * white) / 1.025;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.055;
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.07;
    const swellGain = ctx.createGain();
    swellGain.gain.value = 0.025;
    swell.connect(swellGain).connect(gain.gain);
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    swell.start();
  }

  tone(frequency, seconds = 0.35, volume = 0.16, delay = 0, type = "sine") {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  chime() { this.tone(880, 0.5, 0.14); this.tone(1318, 0.65, 0.1, 0.09); }
  beacon() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.9, 0.15, i * 0.14, "triangle")); }
  bell() { this.tone(392, 1.8, 0.22, 0, "triangle"); this.tone(587, 1.4, 0.1, 0.03, "triangle"); }
  step() { this.tone(95 + Math.random() * 25, 0.09, 0.035, 0, "triangle"); }
  hoof() { this.tone(140, 0.08, 0.05, 0, "square"); this.tone(115, 0.08, 0.04, 0.11, "square"); }

  update(time, dayPhase) {
    if (!this.context || this.muted || dayPhase > 0.78) return;
    if (time > this.nextBird) {
      this.nextBird = time + 2.5 + Math.random() * 5;
      const base = 2100 + Math.random() * 900;
      this.tone(base, 0.16, 0.035);
      this.tone(base * 1.18, 0.2, 0.03, 0.17);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
