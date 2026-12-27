/**
 * Retro 8-bit Chiptune SFX Synthesizer (Web Audio API) + English TTS (Web Speech API)
 */
class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  public sfxEnabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.sfxEnabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0,
    slideTo?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playClick(): void {
    this.playTone(540, 0.045, 'square', 0.05, 0, 720);
  }

  public playSlash(): void {
    this.playTone(320, 0.07, 'sawtooth', 0.09, 0, 110);
    this.playTone(620, 0.09, 'square', 0.07, 0.04, 880);
  }

  public playCrit(): void {
    this.playTone(523, 0.07, 'square', 0.09, 0);
    this.playTone(659, 0.07, 'square', 0.09, 0.06);
    this.playTone(784, 0.09, 'square', 0.1, 0.12);
    this.playTone(1046, 0.18, 'square', 0.1, 0.18);
  }

  public playUltimate(): void {
    this.playTone(220, 0.12, 'sawtooth', 0.11, 0, 660);
    this.playTone(440, 0.12, 'square', 0.1, 0.08, 880);
    this.playTone(880, 0.16, 'square', 0.11, 0.16, 1320);
    this.playTone(1320, 0.24, 'triangle', 0.12, 0.28, 440);
  }

  public playMonsterHit(): void {
    this.playTone(170, 0.14, 'sawtooth', 0.11, 0, 65);
    this.playTone(120, 0.16, 'square', 0.08, 0.05, 55);
  }

  public playHeal(): void {
    this.playTone(392, 0.08, 'triangle', 0.1, 0);
    this.playTone(523, 0.08, 'triangle', 0.1, 0.08);
    this.playTone(659, 0.16, 'triangle', 0.1, 0.16);
  }

  public playVictory(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === 3 ? 0.26 : 0.09, 'square', 0.09, idx * 0.085);
    });
  }

  public playDefeat(): void {
    const notes = [330, 294, 262, 196];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.16, 'sawtooth', 0.08, idx * 0.14);
    });
  }

  public speakEnglish(text: string): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.92;
      utter.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.startsWith('en-US')) ??
        voices.find((v) => v.lang.startsWith('en-GB')) ??
        voices.find((v) => v.lang.startsWith('en'));
      if (preferred) utter.voice = preferred;

      window.speechSynthesis.speak(utter);
    } catch {
      // Speech synthesis may be unavailable on some Android WebViews
    }
  }
}

export const audio = new RetroAudioEngine();
