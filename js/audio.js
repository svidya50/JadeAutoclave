export class AudioManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.musicTimer = null;
    this.noteIndex = 0;
    // Pentatonic jade-temple scale (Hz)
    this.scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  startMusic() {
    if (!this.enabled || this.musicTimer) return;
    this.ensureContext();
    this.musicTimer = setInterval(() => {
      if (!this.enabled) return;
      const freq = this.scale[this.noteIndex % this.scale.length];
      this.noteIndex += 1;
      this.playTone(freq, 0.45, "sine", 0.04);
    }, 650);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playTone(freq, duration, type = "sine", volume = 0.12) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playNoise(duration = 0.25, volume = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  playJump() {
    this.playTone(320, 0.12, "triangle", 0.1);
  }

  playLand() {
    this.playTone(110, 0.08, "sine", 0.08);
  }

  playValve() {
    this.playTone(540, 0.08, "square", 0.06);
    this.playNoise(0.28, 0.09);
  }

  playSteamVent() {
    this.playNoise(0.22, 0.07);
  }

  playAutoclaveStart() {
    this.playTone(440, 0.18, "triangle", 0.1);
  }

  playSterilizeComplete() {
    this.playTone(523.25, 0.2, "sine", 0.12);
    setTimeout(() => this.playTone(659.25, 0.3, "sine", 0.12), 120);
  }

  playHit() {
    this.playTone(140, 0.2, "sawtooth", 0.1);
  }
}
