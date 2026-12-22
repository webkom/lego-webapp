import type { SoundEvent } from './types';

// Punchy, tactile Web Audio synthesizer with a master compressor bus,
// organic pitch jitter, layered sub-bass thuds, and crystalline arcade accents.
export class SmashAudio {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  public muted = false;

  private ensure(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, ctx.currentTime);
      comp.knee.setValueAtTime(18, ctx.currentTime);
      comp.ratio.setValueAtTime(6, ctx.currentTime);
      comp.attack.setValueAtTime(0.003, ctx.currentTime);
      comp.release.setValueAtTime(0.12, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.84, ctx.currentTime);
      master.connect(comp);
      comp.connect(ctx.destination);

      this.ctx = ctx;
      this.bus = master;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.bus ? { ctx: this.ctx, out: this.bus } : null;
  }

  private jitter(base: number, pct = 0.05) {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  private tone(
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainVal: number,
    delay = 0,
    attack = 0.004,
  ) {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(24, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(24, freqEnd),
      now + duration,
    );
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  private noise(
    duration: number,
    gainVal: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd = freqStart,
    delay = 0,
    q = 1,
  ) {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.36));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        now + duration,
      );
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
  }

  public play(event: SoundEvent) {
    switch (event) {
      case 'hit_light':
        this.tone('sine', this.jitter(150), 52, 0.075, 0.24);
        this.tone('triangle', this.jitter(340), 120, 0.06, 0.14);
        this.noise(0.055, 0.16, 'bandpass', this.jitter(1900), 900, 0, 1.4);
        break;
      case 'hit_heavy':
        this.tone('sine', this.jitter(165), 38, 0.19, 0.34);
        this.tone('sawtooth', this.jitter(220), 64, 0.14, 0.15);
        this.noise(0.14, 0.24, 'lowpass', 2200, 480);
        break;
      case 'smash_charge':
        this.tone('sine', this.jitter(310, 0.03), 580, 0.14, 0.08);
        this.tone('triangle', this.jitter(620, 0.03), 920, 0.12, 0.05, 0.02);
        break;
      case 'smash_release':
        this.noise(0.11, 0.18, 'bandpass', 750, 2600, 0, 1.8);
        this.tone('triangle', 260, 560, 0.09, 0.12);
        break;
      case 'smash_hit':
        this.tone('sine', 190, 34, 0.28, 0.42);
        this.tone('triangle', 540, 145, 0.18, 0.22);
        this.tone('sine', 1180, 880, 0.16, 0.12, 0.01);
        this.noise(0.22, 0.32, 'lowpass', 2800, 520);
        break;
      case 'tipper':
        this.tone('sine', 180, 46, 0.18, 0.3);
        this.tone('sine', 1480, 1980, 0.18, 0.16);
        this.tone('triangle', 2217, 2640, 0.22, 0.12, 0.015);
        this.noise(0.13, 0.2, 'highpass', 2800, 1600);
        break;
      case 'kill_spark':
        this.tone('sine', 240, 28, 0.36, 0.46);
        this.tone('sawtooth', 960, 95, 0.28, 0.2);
        this.tone('sine', 1760, 420, 0.22, 0.16, 0.025);
        this.noise(0.32, 0.38, 'bandpass', 3200, 600, 0, 0.8);
        break;
      case 'spike':
        this.tone('sine', 420, 42, 0.24, 0.38);
        this.tone('sawtooth', 620, 88, 0.18, 0.16);
        this.noise(0.18, 0.28, 'lowpass', 2400, 420);
        break;
      case 'shield':
        this.tone('sine', this.jitter(580), 340, 0.08, 0.16);
        this.tone('triangle', 840, 620, 0.06, 0.07);
        break;
      case 'parry':
        this.tone('sine', 1046, 1568, 0.14, 0.22);
        this.tone('triangle', 1568, 2093, 0.2, 0.15, 0.035);
        this.noise(0.06, 0.1, 'highpass', 3400);
        break;
      case 'shield_break':
        this.noise(0.28, 0.3, 'highpass', 2200, 800);
        this.tone('sawtooth', 540, 84, 0.34, 0.22);
        this.tone('triangle', 1320, 440, 0.24, 0.14, 0.04);
        break;
      case 'orb':
        this.tone('sine', this.jitter(880), 1320, 0.12, 0.14);
        this.tone('triangle', 1760, 2100, 0.14, 0.08, 0.04);
        break;
      case 'super':
        this.tone('sine', 880, 1760, 0.16, 0.2);
        this.tone('sawtooth', 70, 980, 0.72, 0.18, 0.02);
        this.tone('triangle', 220, 1760, 0.66, 0.16, 0.08);
        this.noise(0.7, 0.24, 'bandpass', 400, 5200, 0.04, 1.1);
        break;
      case 'super_hit':
        this.tone('sine', 190, 24, 0.7, 0.55);
        this.tone('sawtooth', 700, 60, 0.4, 0.2);
        this.tone('square', 90, 30, 0.5, 0.16, 0.05);
        this.noise(0.6, 0.45, 'lowpass', 3600, 160);
        this.noise(0.25, 0.2, 'bandpass', 5200, 1400, 0, 0.8);
        break;
      case 'splash':
        this.noise(0.3, 0.26, 'lowpass', this.jitter(1500), 320);
        this.noise(0.16, 0.12, 'bandpass', 2400, 900, 0.03, 1.2);
        break;
      case 'dodge':
        this.noise(0.08, 0.14, 'bandpass', 1800, 700, 0, 1.6);
        this.tone('sine', this.jitter(360), 190, 0.07, 0.08);
        break;
      case 'wavedash':
        this.noise(0.12, 0.18, 'bandpass', 2600, 1100, 0, 2.2);
        this.tone('triangle', this.jitter(440), 210, 0.08, 0.09);
        break;
      case 'grab':
        this.tone('triangle', this.jitter(290), 510, 0.07, 0.16);
        this.noise(0.04, 0.09, 'bandpass', 1400);
        break;
      case 'throw':
        this.tone('sine', 190, 460, 0.12, 0.2);
        this.noise(0.09, 0.16, 'bandpass', 900, 2100);
        break;
      case 'jump':
        this.tone('sine', this.jitter(220), 470, 0.085, 0.12);
        break;
      case 'double_jump':
        this.tone('sine', this.jitter(330), 690, 0.1, 0.14);
        this.tone('triangle', 520, 820, 0.08, 0.06, 0.02);
        break;
      case 'projectile':
        this.noise(0.07, 0.12, 'bandpass', 1600, 900);
        this.tone('triangle', this.jitter(520), 260, 0.08, 0.12);
        break;
      case 'shotgun':
        this.tone('sine', 175, 36, 0.18, 0.36);
        this.noise(0.16, 0.36, 'lowpass', 3200, 500);
        this.tone('square', 280, 90, 0.06, 0.12);
        break;
      case 'reflect':
        this.tone('sine', 780, 1560, 0.09, 0.2);
        this.tone('triangle', 1560, 2340, 0.11, 0.14, 0.02);
        break;
      case 'heal':
        this.tone('sine', 523, 659, 0.1, 0.14, 0);
        this.tone('sine', 659, 880, 0.14, 0.14, 0.07);
        break;
      case 'stun':
        this.noise(0.045, 0.22, 'highpass', 2600);
        this.tone('sine', 1680, 1120, 0.16, 0.16, 0.015);
        this.tone('triangle', 2240, 1480, 0.18, 0.1, 0.03);
        break;
      case 'counter':
        this.tone('sine', 740, 1320, 0.11, 0.2);
        this.tone('sine', 210, 48, 0.22, 0.32, 0.05);
        this.noise(0.16, 0.22, 'lowpass', 2200, 600, 0.05);
        break;
      case 'ko':
        this.tone('sine', 210, 28, 0.48, 0.44);
        this.noise(0.45, 0.36, 'lowpass', 1800, 260);
        this.tone('triangle', 580, 110, 0.32, 0.14, 0.04);
        break;
      case 'tick':
        this.tone('triangle', 494, 494, 0.08, 0.15);
        break;
      case 'go':
        this.tone('triangle', 587, 880, 0.16, 0.18);
        this.tone('sine', 880, 1175, 0.24, 0.16, 0.05);
        break;
      case 'win':
        this.tone('triangle', 523, 523, 0.12, 0.16, 0);
        this.tone('triangle', 659, 659, 0.12, 0.16, 0.1);
        this.tone('triangle', 784, 784, 0.12, 0.16, 0.2);
        this.tone('triangle', 1046, 1046, 0.36, 0.22, 0.3);
        this.tone('sine', 1319, 1319, 0.36, 0.12, 0.3);
        break;
    }
  }
}
