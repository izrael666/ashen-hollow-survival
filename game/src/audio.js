// Sound effects for Ashen Hollow, synthesized with WebAudio: no audio
// files, no network. Every effect is one short oscillator envelope, and
// the M key (or the mute button) silences them all.
class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // The context is created on the first real interaction, so browsers that
  // block autoplay never throw here.
  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch {
      return false;
    }
  }

  unlock() {
    if (this.ensure() && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One blip: a sine/triangle/square tone sliding from `from` to `to`.
  tone(from, to, dur, type = 'sine', vol = 0.12, delay = 0) {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is garnish: never let a failed blip break the game.
    }
  }

  chop() {
    this.tone(190, 90, 0.09, 'triangle', 0.16);
    this.tone(90, 50, 0.08, 'square', 0.05, 0.02);
  }

  pickup() {
    this.tone(520, 780, 0.12, 'sine', 0.12);
  }

  craft() {
    this.tone(330, 330, 0.07, 'triangle', 0.12);
    this.tone(440, 440, 0.07, 'triangle', 0.12, 0.08);
    this.tone(660, 660, 0.12, 'triangle', 0.12, 0.16);
  }

  eat() {
    this.tone(300, 520, 0.14, 'sine', 0.12);
  }

  bite() {
    this.tone(220, 60, 0.22, 'sawtooth', 0.18);
  }

  swing() {
    this.tone(700, 260, 0.1, 'sine', 0.07);
  }

  kill() {
    this.tone(160, 40, 0.3, 'square', 0.14);
    this.tone(520, 900, 0.18, 'sine', 0.1, 0.05);
  }

  place() {
    this.tone(140, 90, 0.12, 'triangle', 0.14);
  }

  howl() {
    this.tone(420, 640, 0.9, 'sine', 0.07);
    this.tone(640, 380, 0.9, 'sine', 0.05, 0.5);
  }

  click() {
    this.tone(800, 800, 0.04, 'square', 0.06);
  }

  dawn() {
    this.tone(392, 392, 0.15, 'sine', 0.1);
    this.tone(523, 523, 0.15, 'sine', 0.1, 0.14);
    this.tone(659, 659, 0.25, 'sine', 0.1, 0.28);
  }
}

export const sfx = new Sfx();
