import type { GardenKind } from "./landingGarden";
import { SCENE_SIZES } from "./skyScene";

// El jardín del cuestionario inicial. Hay un campo ya sembrado, siempre el mismo,
// y cada pregunta que contestas lo hace crecer un poco: al empezar solo hay tierra
// removida y al final está todo en flor. Cada planta tiene su propio "turno"
// (t, de 0 a 1) para que no florezcan todas a la vez.

export type OnboardingVariant = "onboardingWide" | "onboardingTall";

export type Spot = {
  x: number;
  y: number;
  scale: number;
  t: number;
  kind: GardenKind;
};

const KINDS: GardenKind[] = [
  "daisy",
  "violet",
  "tulip",
  "tulipMauve",
  "lavender",
  "rose",
  "daisy",
  "hydrangea",
  "tulip",
  "violet",
];

// Números "al azar" que siempre salen en el mismo orden
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (n: number) => Math.round(n * 10) / 10;

const cache = new Map<OnboardingVariant, Spot[]>();

export function onboardingGarden(variant: OnboardingVariant): Spot[] {
  const cached = cache.get(variant);
  if (cached) return cached;

  const { w, h, horizon, mobile } = SCENE_SIZES[variant];
  const rand = seeded(77);
  const count = mobile ? 22 : 58;
  // En el móvil el campo es una franja estrecha pegada al horizonte
  const top = horizon + (mobile ? 28 : 70);
  const bottom = mobile ? horizon + 110 : h - 22;
  const size = mobile ? 0.8 : 1.15;

  const spots: Spot[] = [];
  for (let i = 0; i < count; i++) {
    const x = 16 + rand() * (w - 32);
    const y = top + rand() * (bottom - top);
    const depth = (y - top) / (bottom - top); // lo de abajo se ve más grande
    spots.push({
      x: round(x),
      y: round(y),
      scale: round((0.34 + depth * 0.9) * size),
      t: Math.round(rand() * 1000) / 1000,
      kind: KINDS[Math.floor(rand() * KINDS.length)],
    });
  }
  // De más lejos a más cerca, para que las de delante tapen a las de atrás
  spots.sort((a, b) => a.y - b.y);
  cache.set(variant, spots);
  return spots;
}

// Cuánto ha crecido una planta (0 = tierra removida, 1 = flor entera) cuando el
// jardín va por "progress" (de 0 a 1). Con progress = 1 todas están en flor.
export const stageAt = (t: number, progress: number) =>
  Math.max(0, Math.min(1, (progress * 1.1 - t * 0.75) / 0.35));
