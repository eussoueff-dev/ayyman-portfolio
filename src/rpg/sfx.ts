/**
 * Synthesized GBA-style chiptune sound effects using the Web Audio API.
 * Zero external audio files; gracefully no-ops when muted or unavailable.
 */

type ToneWave = OscillatorType;

class ChiptuneSfx {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(value: boolean): void {
    this.enabled = value;
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.playConfirm();
    }
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    wave: ToneWave = "square",
    gainPeak = 0.06,
    delay = 0,
    endFreq?: number,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playBlip(): void {
    this.tone(660, 0.032, "square", 0.025, 0, 720);
  }

  public playConfirm(): void {
    this.tone(784, 0.06, "square", 0.05, 0);
    this.tone(1046.5, 0.09, "square", 0.05, 0.055);
  }

  public playCancel(): void {
    this.tone(523.25, 0.055, "square", 0.045, 0);
    this.tone(392, 0.08, "square", 0.045, 0.05);
  }

  public playStep(inGrass = false): void {
    if (inGrass) {
      this.tone(240, 0.04, "triangle", 0.035, 0, 140);
    } else {
      this.tone(175, 0.028, "triangle", 0.022, 0, 120);
    }
  }

  public playItemGet(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, i === notes.length - 1 ? 0.24 : 0.085, "square", 0.055, i * 0.085);
    });
  }

  public playEncounter(): void {
    const notes = [440, 554.37, 659.25, 880, 659.25, 880];
    notes.forEach((n, i) => {
      this.tone(n, 0.065, "square", 0.05, i * 0.055);
    });
  }

  public playTeleport(): void {
    this.tone(330, 0.14, "triangle", 0.055, 0, 990);
    this.tone(660, 0.14, "square", 0.035, 0.08, 1320);
  }

  public playBike(active: boolean): void {
    if (active) {
      this.tone(880, 0.06, "triangle", 0.05, 0);
      this.tone(1174.66, 0.09, "triangle", 0.05, 0.06);
    } else {
      this.tone(784, 0.07, "triangle", 0.045, 0, 523.25);
    }
  }
}

export const sfx = new ChiptuneSfx();
