import type { GardenKind } from "./landingGarden";
import type { Progress } from "./progress";
import { SCENE_SIZES } from "./skyScene";

// Mi jardín y la boutique de Yasmin.
//
// Las semillas se ganan memorizando (1 por aleya, ver progress.ts) y se gastan
// en la boutique. Cada sobre que compras se planta solo en tu jardín.
//
// Lo guardado es mínimo: la lista de lo plantado, en el orden en que se compró,
// y lo gastado. Las semillas que te quedan se calculan: ganadas - gastadas.
// Dónde va cada planta tampoco se guarda: sale de un reparto fijo (más abajo),
// así que el jardín siempre se dibuja igual.

export const GARDEN_STORAGE_KEY = "twg-garden";

// Las flores del cuestionario más el árbol en flor
export type ShopItem = GardenKind | "blossomTree";

export type Garden = {
  planted: ShopItem[];
  spent: number;
};

// Orden de la estantería (de menos a más caro) y precio en semillas
export const CATALOG: { item: ShopItem; price: number }[] = [
  { item: "daisy", price: 5 },
  { item: "violet", price: 8 },
  { item: "tulip", price: 12 },
  { item: "lavender", price: 15 },
  { item: "rose", price: 20 },
  { item: "tulipMauve", price: 25 },
  { item: "hydrangea", price: 40 },
  { item: "blossomTree", price: 120 },
];

export const priceOf = (item: ShopItem) => CATALOG.find((entry) => entry.item === item)?.price ?? 0;

// Lo que cabe en el jardín
export const MAX_FLOWERS = 45;
export const MAX_TREES = 3;

const EMPTY: Garden = { planted: [], spent: 0 };

export function parseGarden(saved: string | null): Garden {
  if (!saved) return EMPTY;
  try {
    const data = JSON.parse(saved);
    const known = new Set<string>(CATALOG.map((entry) => entry.item));
    const planted = Array.isArray(data.planted)
      ? (data.planted.filter(
          (item: unknown) => typeof item === "string" && known.has(item),
        ) as ShopItem[])
      : [];
    const spent = typeof data.spent === "number" && data.spent > 0 ? data.spent : 0;
    return { planted, spent };
  } catch {
    return EMPTY;
  }
}

// Semillas que te quedan por gastar
export const seedsLeft = (progress: Progress, garden: Garden) =>
  Math.max(0, progress.seeds - garden.spent);

export const treesIn = (garden: Garden) =>
  garden.planted.filter((item) => item === "blossomTree").length;
export const flowersIn = (garden: Garden) => garden.planted.length - treesIn(garden);

// Cuántas hay de cada una (para el "×2" del sobre)
export const countOf = (garden: Garden, item: ShopItem) =>
  garden.planted.filter((planted) => planted === item).length;

// Cuántas especies distintas hay plantadas
export const speciesIn = (garden: Garden) => new Set(garden.planted).size;

// ¿Se puede comprar? "ok", "poor" (faltan semillas) o "full" (no cabe más)
export function checkBuy(garden: Garden, item: ShopItem, seeds: number): "ok" | "poor" | "full" {
  const full =
    item === "blossomTree" ? treesIn(garden) >= MAX_TREES : flowersIn(garden) >= MAX_FLOWERS;
  if (full) return "full";
  return seeds >= priceOf(item) ? "ok" : "poor";
}

export const buy = (garden: Garden, item: ShopItem): Garden => ({
  planted: [...garden.planted, item],
  spent: garden.spent + priceOf(item),
});

// ---------- Dónde va cada planta ----------
// El jardín es el suelo del paisaje de la app (el mismo que hay detrás de Hoy,
// Progreso…), así que las posiciones están en las coordenadas de ese paisaje.
// Hay un reparto para el paisaje ancho y otro para el alto. Las primeras flores
// que compras caen cerca del centro y el jardín va creciendo hacia los lados.

export type GardenVariant = "wide" | "tall";

export type Spot = { x: number; y: number; scale: number };
export type Layout = { flowers: Spot[]; trees: Spot[] };

// El puesto de Yasmin, abajo a la derecha. Mide unos 340 de ancho por 330 de alto
// (sin escalar) y las plantas no pueden caer encima.
export const STALL = {
  wide: { x: 1190, y: 862, scale: 0.9 },
  tall: { x: 300, y: 724, scale: 0.46 },
} as const;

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
const cache = new Map<GardenVariant, Layout>();

export function gardenLayout(variant: GardenVariant): Layout {
  const cached = cache.get(variant);
  if (cached) return cached;

  const { w, horizon } = SCENE_SIZES[variant];
  const mobile = variant === "tall";
  const stall = STALL[variant];
  // El suelo donde se puede plantar: en el móvil acaba antes, por la barra de abajo
  const top = horizon + (mobile ? 34 : 46);
  const bottom = mobile ? 776 : 850;
  // Lo de abajo se ve más grande
  const grow = (y: number) =>
    (mobile
      ? 0.36 + ((y - top) / (bottom - top)) * 0.62
      : 0.38 + ((y - top) / (bottom - top)) * 0.9) * (mobile ? 1.05 : 1.4);

  // Zona del puesto, con un margen
  const inStall = (x: number, y: number) =>
    x > stall.x - 190 * stall.scale - 14 && y > stall.y - 335 * stall.scale && y < stall.y + 20;

  const rand = seeded(2026);
  type Taken = { x: number; y: number; scale: number };
  const taken: Taken[] = [];

  // Los árboles, al fondo, con sitio fijo
  const treeAt: [number, number][] = mobile
    ? [
        [58, top + 10],
        [338, top + 6],
        [196, top - 2],
      ]
    : [
        [150, top + 8],
        [1290, top + 4],
        [640, top - 2],
      ];
  const trees: Spot[] = treeAt.map(([x, y]) => ({ x, y, scale: round(grow(y) * (mobile ? 1.8 : 2.2)) }));
  trees.forEach((tree) => taken.push(tree));

  // Las flores, a trompicones: se prueba un punto al azar y se queda si no pisa a otra
  const wanted = MAX_FLOWERS;
  const found: Spot[] = [];
  for (let spacing = 1; found.length < wanted && spacing > 0.4; spacing -= 0.08) {
    for (let tries = 0; tries < 6000 && found.length < wanted; tries++) {
      const x = 14 + rand() * (w - 28);
      const y = top + rand() * (bottom - top);
      if (inStall(x, y)) continue;
      const scale = grow(y);
      const clear = taken.every((other) => {
        const near = (scale + other.scale) * (mobile ? 17 : 19) * spacing;
        const isTree = other.scale > scale * 1.6;
        // Los árboles tapan más sitio que una flor
        const reach = isTree ? near * 1.5 : near;
        return (x - other.x) ** 2 + ((y - other.y) * 2.2) ** 2 >= reach ** 2;
      });
      if (!clear) continue;
      const spot = { x: round(x), y: round(y), scale: round(scale) };
      found.push(spot);
      taken.push(spot);
    }
  }

  // Cerca del centro primero, con algo de desorden
  const heartX = w * 0.42;
  const heartY = top + (bottom - top) * 0.5;
  const flowers = found
    .map((spot) => ({
      spot,
      rank: Math.hypot(spot.x - heartX, (spot.y - heartY) * 1.6) + rand() * (mobile ? 70 : 110),
    }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ spot }) => spot);

  const layout = { flowers, trees };
  cache.set(variant, layout);
  return layout;
}

// Cada cosa plantada con el sitio que le toca
export function placements(garden: Garden, layout: Layout) {
  let flower = 0;
  let tree = 0;
  const result: (Spot & { item: ShopItem; index: number })[] = [];
  garden.planted.forEach((item, index) => {
    const spot = item === "blossomTree" ? layout.trees[tree++] : layout.flowers[flower++];
    if (spot) result.push({ ...spot, item, index });
  });
  // De más lejos a más cerca, para que las de delante tapen a las de atrás
  return result.sort((a, b) => a.y - b.y);
}
