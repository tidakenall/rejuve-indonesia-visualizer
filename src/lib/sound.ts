"use client";

/* Zero-asset procedural Web Audio API micro-sound synthesizer (opt-in via navigation toggle).
 * Crisp tactile feedback inspired by precision instruments: dial ticks and mode switches. */
const SOUND_KEY = "satung-rejuve-sound";

let audioCtx: AudioContext | null = null;
let enabledState = false;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined" || !enabledState) return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function readSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    enabledState = window.localStorage.getItem(SOUND_KEY) === "on";
  } catch {
    enabledState = false;
  }
  return enabledState;
}

export function setSoundEnabled(next: boolean) {
  enabledState = next;
  try {
    window.localStorage.setItem(SOUND_KEY, next ? "on" : "off");
  } catch {
    // ignore storage restriction
  }
  if (next) playSwitch();
}

export function playTick(pitchOffset = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(1180 + pitchOffset * 38, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.022);
  gain.gain.setValueAtTime(0.055, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.028);
}

export function playSwitch() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(920, now + 0.03);
  gain.gain.setValueAtTime(0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.042);
}
