/**
 * Gentle, original Web Audio sanctuary ambience.
 * Never autoplays — strictly toggled by explicit user action ("Som do ambiente").
 * Synthesizes a hushed, warm harmonic chord pad inspired by a quiet sunlit chapel.
 */
class SanctuaryAmbientAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private lfo: OscillatorNode | null = null;
  private active = false;

  isPlaying(): boolean {
    return this.active;
  }

  async toggle(): Promise<boolean> {
    if (this.active) {
      this.stop();
      return false;
    }
    await this.start();
    return true;
  }

  async start(): Promise<void> {
    if (this.active) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 2.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);

    // Subtle slow breathing filter sweep
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(0.07, ctx.currentTime);
    lfoGain.gain.setValueAtTime(140, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // Open, serene warm chord (D3, A3, E4, F#4) — peaceful sunlit resonance
    const frequencies = [146.83, 220.0, 329.63, 369.99];
    const oscs: OscillatorNode[] = frequencies.map((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      oscGain.gain.setValueAtTime(idx < 2 ? 0.34 : 0.16, ctx.currentTime);
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      return osc;
    });

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.oscillators = oscs;
    this.lfo = lfo;
    this.active = true;
  }

  stop(): void {
    if (!this.active || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const gain = this.masterGain;
    const oscs = this.oscillators;
    const lfo = this.lfo;

    this.active = false;
    this.ctx = null;
    this.masterGain = null;
    this.oscillators = [];
    this.lfo = null;

    try {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      setTimeout(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            // already stopped
          }
        });
        try {
          lfo?.stop();
        } catch {
          // already stopped
        }
        ctx.close().catch(() => {});
      }, 950);
    } catch {
      ctx.close().catch(() => {});
    }
  }
}

export const ambientAudio = new SanctuaryAmbientAudio();
