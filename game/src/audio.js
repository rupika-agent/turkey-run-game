// All sound is synthesized with WebAudio — no audio files, nothing fetched.
// A tiny synth: short oscillator blips with envelopes, plus a gobble made of
// fast pitch wobbles and a little win jingle.
export function createAudio() {
  let ctx = null;
  let muted = false;
  const audio = {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    // Browsers need a user gesture before audio starts; call on first input.
    unlock() {
      if (!ctx) {
        try {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (err) {
          ctx = null;
        }
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    blip(freq, dur, type, vol, slideTo) {
      if (muted || !ctx) return;
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol || 0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    pickup() {
      this.blip(660, 0.09, 'sine', 0.12, 990);
    },
    goldenPickup() {
      this.blip(660, 0.1, 'sine', 0.12, 990);
      setTimeout(() => this.blip(990, 0.12, 'sine', 0.12, 1320), 70);
    },
    gobble() {
      // "gobble-gobble": three quick low wobbles.
      if (muted || !ctx) return;
      for (let i = 0; i < 3; i++) {
        setTimeout(() => this.blip(180, 0.12, 'square', 0.07, 90), i * 110);
      }
    },
    spotted() {
      this.blip(220, 0.25, 'sawtooth', 0.1, 440);
    },
    thud() {
      this.blip(120, 0.15, 'triangle', 0.16, 60);
    },
    knifeWhistle() {
      this.blip(1200, 0.28, 'sine', 0.05, 300);
    },
    caught() {
      this.blip(392, 0.18, 'sawtooth', 0.12, 196);
      setTimeout(() => this.blip(311, 0.3, 'sawtooth', 0.12, 155), 160);
    },
    stageClear() {
      [523, 659, 784].forEach((f, i) => setTimeout(() => this.blip(f, 0.16, 'triangle', 0.12), i * 110));
    },
    escaped() {
      [523, 659, 784, 1047, 1319].forEach((f, i) =>
        setTimeout(() => this.blip(f, 0.22, 'triangle', 0.12), i * 130),
      );
    },
  };
  return audio;
}
