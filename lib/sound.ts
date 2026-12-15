// Table sounds, made in the browser with the Web Audio API, so there are no sound files to license.
import type { SoundCue } from "./poker-ui";

const KEY = "pocket-table:sound";
let ctx: AudioContext | null = null;

export function soundOn(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(KEY) !== "off";
}

export function setSoundOn(on: boolean) {
  window.localStorage.setItem(KEY, on ? "on" : "off");
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

// A short burst of filtered noise: card slides and chip clicks.
function noise(a: AudioContext, at: number, dur: number, freq: number, gain: number) {
  const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = 1.2;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(a.destination);
  src.start(at);
}

function tone(a: AudioContext, at: number, freq: number, dur: number, gain: number) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = "sine";
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(a.destination);
  o.start(at);
  o.stop(at + dur + 0.02);
}

export function play(cues: SoundCue[]) {
  if (!cues.length || !soundOn()) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.01;
  for (const cue of cues) {
    if (cue === "deal") for (let i = 0; i < 4; i++) noise(a, t + i * 0.07, 0.05, 2400, 0.25);
    if (cue === "flip") noise(a, t, 0.06, 3000, 0.3);
    if (cue === "chips") for (let i = 0; i < 3; i++) noise(a, t + i * 0.035, 0.025, 5200, 0.35);
    if (cue === "check") noise(a, t, 0.03, 900, 0.4);
    if (cue === "fold") noise(a, t, 0.09, 1600, 0.15);
    if (cue === "turn") {
      tone(a, t, 880, 0.18, 0.12);
      tone(a, t + 0.12, 1320, 0.22, 0.1);
    }
    if (cue === "win") [523, 659, 784].forEach((f, i) => tone(a, t + i * 0.09, f, 0.3, 0.1));
  }
}
