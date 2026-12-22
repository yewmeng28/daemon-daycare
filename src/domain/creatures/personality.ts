/** How a daemon's personality shapes what it does (GDD 4). Pure data + a pure function. */
export interface Behaviour {
  /** multiplies the pause between walks (below 1 = restless, above 1 = lazy) */
  pauseMul: number;
  /** multiplies how far it wanders */
  rangeMul: number;
  /** multiplies walking speed */
  speedMul: number;
  /** 0-1: how often it goes looking for a friend instead of a random spot */
  social: number;
  /** multiplies affection gained from petting */
  petMul: number;
  /** multiplies happiness gained from playing */
  playMul: number;
}

type Mod = Partial<Behaviour>;

const TRAITS: Record<string, Mod> = {
  playful: { pauseMul: 0.8, speedMul: 1.1, social: 0.3, playMul: 1.5 },
  lazy: { pauseMul: 1.8, rangeMul: 0.6, speedMul: 0.85, playMul: 0.6 },
  curious: { rangeMul: 1.4, pauseMul: 0.9 },
  shy: { social: -0.3, rangeMul: 0.8, petMul: 0.8 },
  energetic: { pauseMul: 0.6, speedMul: 1.25, playMul: 1.3 },
  affectionate: { social: 0.3, petMul: 1.5 },
  mischievous: { rangeMul: 1.2, speedMul: 1.1 },
  independent: { social: -0.4, rangeMul: 1.2, petMul: 0.8 },
  loyal: { social: 0.3, petMul: 1.2 },
  adventurous: { rangeMul: 1.6, speedMul: 1.1 },
  confident: { speedMul: 1.05, social: 0.1 },
  territorial: { rangeMul: 0.8, social: -0.2 },
};

/** "Slightly mischievous" counts half as much as "Mischievous". */
export function traitKey(trait: string): { key: string; weight: number } {
  const t = trait.toLowerCase();
  const m = /^(slightly|secretly) (.+)$/.exec(t);
  return m ? { key: m[2] === "affectionate" ? "affectionate" : m[2], weight: 0.5 } : { key: t, weight: 1 };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function behaviourOf(personality: string[]): Behaviour {
  const b: Behaviour = { pauseMul: 1, rangeMul: 1, speedMul: 1, social: 0.25, petMul: 1, playMul: 1 };
  for (const trait of personality) {
    const { key, weight } = traitKey(trait);
    const mod = TRAITS[key];
    if (!mod) continue;
    for (const k of Object.keys(mod) as (keyof Behaviour)[]) {
      const v = mod[k]!;
      if (k === "social") b.social += v * weight;
      else b[k] *= 1 + (v - 1) * weight; // blend a multiplier toward 1 for half-strength traits
    }
  }
  return {
    pauseMul: clamp(b.pauseMul, 0.4, 2.5),
    rangeMul: clamp(b.rangeMul, 0.5, 2),
    speedMul: clamp(b.speedMul, 0.7, 1.5),
    social: clamp(b.social, 0, 0.9),
    petMul: clamp(b.petMul, 0.5, 2),
    playMul: clamp(b.playMul, 0.5, 2),
  };
}
