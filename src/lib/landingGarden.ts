import { SCENE_SIZES } from "./skyScene";

// El jardín de la portada: capullos y flores abiertas por todo el prado. Todo sale
// de un generador con semilla fija, así que es siempre el mismo jardín y se puede
// dibujar en el servidor.

export type GardenKind =
  | "daisy"
  | "violet"
  | "tulip"
  | "tulipMauve"
  | "lavender"
  | "rose"
  | "hydrangea";

export type Seedling = {
  x: number;
  y: number;
  scale: number;
  // 0 = tierra removida, 1 = flor entera
  stage: number;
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

// Generador de números "al azar" que siempre da la misma lista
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

export function landingGarden(variant: "heroWide" | "heroTall"): Seedling[] {
  const { w, h, horizon, mobile } = SCENE_SIZES[variant];
  const rand = seeded(33);
  const top = horizon + (mobile ? 40 : 60);
  const size = mobile ? 1.05 : 1.6;
  const count = mobile ? 34 : 64;

  const items: Seedling[] = [];
  for (let i = 0; i < count; i++) {
    const u = (i + rand() * 0.8) / count; // de 0 (izquierda) a 1 (derecha)
    const x = 14 + u * (w - 28);
    const y = top + rand() * (h - top - 26);
    const depth = (y - top) / (h - top); // lo de abajo se ve más grande
    const stage = Math.min(1, Math.max(0, (u - 0.04) / 0.78 + (rand() - 0.5) * 0.1));
    items.push({
      x: round(x),
      y: round(y),
      scale: round((0.34 + depth * 0.9) * size),
      // Sin tierra ni brotes: donde tocaría (por debajo de 0,28) va una flor abierta
      stage: stage < 0.28 ? 1 : Math.round(stage * 1000) / 1000,
      kind: KINDS[Math.floor(rand() * KINDS.length)],
    });
  }

  // Flores ya abiertas en la mitad izquierda, entre los capullos, para que no quede vacía.
  // Se prueban puntos al azar y solo se quedan los que no pisan a otra planta.
  const extra = mobile ? 8 : 26;
  for (let tries = 0, added = 0; tries < 2000 && added < extra; tries++) {
    const x = 14 + rand() * w * 0.5;
    const y = top + rand() * (h - top - 26);
    const scale = (0.34 + ((y - top) / (h - top)) * 0.9) * size;
    const clear = items.every(
      (p) => Math.hypot(p.x - x, (p.y - y) * 1.6) > (p.scale + scale) * (mobile ? 13 : 16),
    );
    if (!clear) continue;
    items.push({
      x: round(x),
      y: round(y),
      scale: round(scale),
      stage: 1,
      kind: KINDS[Math.floor(rand() * KINDS.length)],
    });
    added++;
  }

  // De más lejos a más cerca, para que las de delante tapen a las de atrás
  return items.sort((a, b) => a.y - b.y);
}
