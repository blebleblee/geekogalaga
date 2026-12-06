import type { AudioEvent } from './types';

class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08,
    delay = 0,
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public play(event: AudioEvent): void {
    if (this.muted) return;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    switch (event) {
      case 'shoot':
        this.playTone(940, 260, 0.085, 'square', 0.055);
        break;
      case 'dual_shoot':
        this.playTone(1080, 320, 0.09, 'square', 0.055);
        this.playTone(760, 220, 0.09, 'triangle', 0.05);
        break;
      case 'hit':
        this.playTone(460, 220, 0.06, 'triangle', 0.06);
        break;
      case 'shield_hit':
        this.playTone(1240, 880, 0.09, 'sine', 0.07);
        break;
      case 'enemy_destroy':
        this.playTone(340, 75, 0.16, 'sawtooth', 0.075);
        this.playTone(540, 140, 0.11, 'square', 0.04, 0.02);
        break;
      case 'boss_destroy':
        this.playTone(220, 48, 0.42, 'sawtooth', 0.1);
        this.playTone(330, 80, 0.34, 'square', 0.07, 0.06);
        this.playTone(620, 960, 0.22, 'triangle', 0.06, 0.16);
        break;
      case 'player_hit':
        this.playTone(190, 42, 0.36, 'sawtooth', 0.1);
        this.playTone(130, 36, 0.32, 'square', 0.06, 0.05);
        break;
      case 'tractor_beam':
        this.playTone(260, 520, 0.25, 'sine', 0.065);
        this.playTone(520, 280, 0.25, 'sine', 0.065, 0.25);
        break;
      case 'capture':
        this.playTone(480, 160, 0.32, 'sawtooth', 0.085);
        break;
      case 'rescue':
        [523, 659, 784, 1046].forEach((freq, idx) => {
          this.playTone(freq, freq * 1.02, 0.12, 'triangle', 0.08, idx * 0.08);
        });
        break;
      case 'powerup':
        this.playTone(587, 880, 0.1, 'triangle', 0.075);
        this.playTone(880, 1174, 0.13, 'triangle', 0.075, 0.08);
        break;
      case 'support_wipe':
        // Rising 8-bit emerald laser sweep + crisp arcade chime
        this.playTone(180, 1180, 0.34, 'sawtooth', 0.085);
        [523, 659, 784, 1046].forEach((freq, idx) => {
          this.playTone(freq, freq * 1.03, 0.12, 'square', 0.06, 0.06 + idx * 0.065);
        });
        break;
      case 'premium_wipe':
        // Legendary golden VIP 24/7 Sev-1 sub-boom + triumphant 8-bit arpeggio!
        this.playTone(140, 42, 0.48, 'sawtooth', 0.11);
        this.playTone(220, 1560, 0.42, 'square', 0.07, 0.03);
        [587, 740, 880, 1174, 1480].forEach((freq, idx) => {
          this.playTone(freq, freq * 1.02, 0.16, 'square', 0.07, 0.08 + idx * 0.065);
        });
        break;
      case 'freeze':
        // Descending retro crystalline time-stop warble
        [1046, 880, 698, 523, 392].forEach((freq, idx) => {
          this.playTone(freq, freq * 0.85, 0.11, 'triangle', 0.075, idx * 0.05);
        });
        break;
      case 'wave_clear':
        [440, 554, 659, 880].forEach((freq, idx) => {
          this.playTone(freq, freq, 0.14, 'square', 0.055, idx * 0.09);
        });
        break;
      case 'boss_warning':
        this.playTone(180, 130, 0.22, 'sawtooth', 0.08);
        this.playTone(180, 130, 0.22, 'sawtooth', 0.08, 0.28);
        break;
      case 'game_over':
        [392, 349, 311, 220].forEach((freq, idx) => {
          this.playTone(freq, freq * 0.92, 0.22, 'sawtooth', 0.075, idx * 0.16);
        });
        break;
    }
  }
}

export const arcadeAudio = new ArcadeAudio();
