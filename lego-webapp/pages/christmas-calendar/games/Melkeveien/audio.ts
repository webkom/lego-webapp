import type { GameEvent } from './types';

/** Crisp retro Web Audio SFX synthesizer for Melkeveien */
export class JumpAudio {
  private ctx: AudioContext | null = null;
  muted = false;

  private ensure(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType = 'square',
    gainVal = 0.08,
    delay = 0,
  ) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
    g.gain.setValueAtTime(gainVal, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  playEvent(ev: GameEvent) {
    switch (ev) {
      case 'jump':
        this.tone(240, 480, 0.09, 'triangle', 0.08);
        break;
      case 'crack':
        this.tone(260, 110, 0.08, 'sawtooth', 0.08);
        this.tone(170, 70, 0.09, 'square', 0.06, 0.03);
        break;
      case 'trampoline':
        this.tone(260, 880, 0.19, 'square', 0.09);
        break;
      case 'milk':
        this.tone(660, 320, 0.06, 'triangle', 0.06);
        break;
      case 'enemy_pop':
        this.tone(360, 740, 0.1, 'square', 0.09);
        break;
      case 'bead':
        this.tone(620, 960, 0.08, 'triangle', 0.07);
        break;
      case 'rocket':
        this.tone(120, 420, 0.28, 'sawtooth', 0.09);
        break;
      case 'cape':
        this.tone(420, 780, 0.2, 'triangle', 0.09);
        break;
      case 'shield':
      case 'magnet':
        this.tone(520, 880, 0.14, 'sine', 0.08);
        break;
      case 'milk_wave':
        this.tone(320, 740, 0.2, 'triangle', 0.1);
        this.tone(520, 1080, 0.22, 'sine', 0.09, 0.06);
        break;
      case 'boss_warn':
        this.tone(180, 140, 0.22, 'sawtooth', 0.12);
        this.tone(180, 120, 0.28, 'sawtooth', 0.12, 0.24);
        break;
      case 'boss_hit':
        this.tone(200, 90, 0.08, 'square', 0.09);
        break;
      case 'boss_defeat':
        [392, 523, 659, 784, 1046].forEach((f, i) => {
          this.tone(f, f * 1.05, 0.16, 'square', 0.1, i * 0.07);
        });
        break;
      case 'boom':
        this.tone(140, 42, 0.24, 'sawtooth', 0.13);
        break;
      case 'fall':
        this.tone(540, 110, 0.48, 'triangle', 0.11);
        break;
      case 'hurt':
        this.tone(220, 75, 0.18, 'sawtooth', 0.12);
        break;
      case 'gameover':
        this.tone(320, 110, 0.35, 'sawtooth', 0.1);
        break;
      case 'win':
        [523, 659, 784, 1046, 1318].forEach((f, i) => {
          this.tone(f, f * 1.02, 0.18, 'triangle', 0.11, i * 0.08);
        });
        break;
    }
  }

  playUpgrade() {
    this.tone(523, 784, 0.09, 'triangle', 0.09);
    this.tone(784, 1046, 0.12, 'triangle', 0.09, 0.07);
  }

  dispose() {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
