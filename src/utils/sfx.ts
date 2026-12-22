export type Sfx = "tap" | "pet" | "eat" | "yum" | "yuck" | "wash" | "sleep" | "wake" | "no";

type Note = [freq: number, ms: number, type?: OscillatorType];

const SOUNDS: Record<Sfx, Note[]> = {
  tap: [[660, 50, "square"]],
  pet: [[523, 80, "triangle"], [784, 120, "triangle"]],
  eat: [[220, 60, "square"], [180, 60, "square"], [220, 60, "square"]],
  yum: [[523, 70, "triangle"], [659, 70, "triangle"], [988, 140, "triangle"]],
  yuck: [[200, 120, "sawtooth"], [150, 180, "sawtooth"]],
  wash: [[900, 40, "sine"], [1200, 40, "sine"], [1000, 40, "sine"], [1300, 60, "sine"]],
  sleep: [[440, 140, "sine"], [330, 220, "sine"]],
  wake: [[330, 100, "sine"], [494, 160, "sine"]],
  no: [[180, 90, "square"], [140, 120, "square"]],
};

let ctx: AudioContext | null = null;
let muted = false;

export const setMuted = (m: boolean): void => void (muted = m);
export const isMuted = (): boolean => muted;

/** Tiny synthesised effects so the game needs no audio files; silently does nothing without WebAudio. */
export function playSfx(name: Sfx): void {
  if (muted || typeof window === "undefined") return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  try {
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    let t = ctx.currentTime;
    for (const [freq, ms, type = "square"] of SOUNDS[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + ms / 1000);
      t += ms / 1000;
    }
  } catch {
    /* audio is optional */
  }
}
