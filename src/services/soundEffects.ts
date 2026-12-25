let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(frequency: number, durationSec: number, type: OscillatorType, gainPeak: number, delaySec = 0) {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Audio feedback is strictly optional.
  }
}

export function playChipToggle(selected: boolean, muted: boolean): void {
  if (muted) return;
  playTone(selected ? 587.33 : 392, 0.09, 'triangle', 0.06);
}

export function playSummonStart(muted: boolean): void {
  if (muted) return;
  playTone(330, 0.12, 'triangle', 0.06, 0);
  playTone(440, 0.12, 'triangle', 0.06, 0.07);
  playTone(659.25, 0.16, 'triangle', 0.06, 0.14);
}

export function playSummonSuccess(muted: boolean): void {
  if (muted) return;
  playTone(523.25, 0.14, 'sine', 0.07, 0);
  playTone(659.25, 0.14, 'sine', 0.07, 0.08);
  playTone(783.99, 0.24, 'sine', 0.07, 0.16);
}

export function playSaveChime(muted: boolean): void {
  if (muted) return;
  playTone(587.33, 0.1, 'triangle', 0.06, 0);
  playTone(880, 0.2, 'triangle', 0.06, 0.08);
}

export function playRemoveBlip(muted: boolean): void {
  if (muted) return;
  playTone(349.23, 0.09, 'triangle', 0.05, 0);
  playTone(261.63, 0.14, 'triangle', 0.05, 0.07);
}
