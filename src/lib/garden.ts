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

// Las zonas del jardín. El prado es el de siempre, con el puesto de Yasmin.
// El patio de la fuente está abierto desde el principio.
// (Huerto, estanque y colina llegarán más adelante, con sus desbloqueos.)
export const ZONES = ["meadow", "courtyard"] as const;
export type Zone = (typeof ZONES)[number];

export type Garden = {
  // Lo plantado en cada zona, en el orden en que se compró
  beds: Record<Zone, ShopItem[]>;
  spent: number;
  // La última zona visitada: ahí se planta por defecto lo que compras
  zone: Zone;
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

// Lo que cabe en cada zona
export const MAX_FLOWERS = 45;
export const MAX_TREES = 3;

const emptyBeds = (): Record<Zone, ShopItem[]> => ({ meadow: [], courtyard: [] });
const EMPTY: Garden = { beds: emptyBeds(), spent: 0, zone: "meadow" };

const isZone = (value: unknown): value is Zone => ZONES.includes(value as Zone);

export function parseGarden(saved: string | null): Garden {
  if (!saved) return EMPTY;
  try {
    const data = JSON.parse(saved);
    const known = new Set<string>(CATALOG.map((entry) => entry.item));
    const clean = (list: unknown): ShopItem[] =>
      Array.isArray(list)
        ? (list.filter((item) => typeof item === "string" && known.has(item)) as ShopItem[])
        : [];
    const beds = emptyBeds();
    ZONES.forEach((zone) => (beds[zone] = clean(data.beds?.[zone])));
    // Los jardines guardados antes de las zonas tenían una sola lista: va al prado
    if (Array.isArray(data.planted)) beds.meadow = [...clean(data.planted), ...beds.meadow];
    const spent = typeof data.spent === "number" && data.spent > 0 ? data.spent : 0;
    return { beds, spent, zone: isZone(data.zone) ? data.zone : "meadow" };
  } catch {
    return EMPTY;
  }
}

// Todo lo plantado, en todas las zonas
export const allPlanted = (garden: Garden) => ZONES.flatMap((zone) => garden.beds[zone]);

// Semillas que te quedan por gastar
export const seedsLeft = (progress: Progress, garden: Garden) =>
  Math.max(0, progress.seeds - garden.spent);

export const treesIn = (garden: Garden, zone: Zone) =>
  garden.beds[zone].filter((item) => item === "blossomTree").length;
export const flowersIn = (garden: Garden, zone: Zone) =>
  garden.beds[zone].length - treesIn(garden, zone);

// Cuántas hay de cada una en todo el jardín (para el "×2" del sobre)
export const countOf = (garden: Garden, item: ShopItem) =>
  allPlanted(garden).filter((planted) => planted === item).length;

// Cuántas especies distintas hay plantadas en una zona
export const speciesIn = (garden: Garden, zone: Zone) => new Set(garden.beds[zone]).size;

// ¿Se puede comprar para esta zona? "ok", "poor" (faltan semillas) o "full" (no cabe más)
export function checkBuy(
  garden: Garden,
  zone: Zone,
  item: ShopItem,
  seeds: number,
): "ok" | "poor" | "full" {
  const full =
    item === "blossomTree"
      ? treesIn(garden, zone) >= MAX_TREES
      : flowersIn(garden, zone) >= MAX_FLOWERS;
  if (full) return "full";
  return seeds >= priceOf(item) ? "ok" : "poor";
}

// Compra y planta en la zona elegida, que pasa a ser la última visitada
export const buy = (garden: Garden, zone: Zone, item: ShopItem): Garden => ({
  beds: { ...garden.beds, [zone]: [...garden.beds[zone], item] },
  spent: garden.spent + priceOf(item),
  zone,
});

// Apunta la zona que se está visitando
export const visit = (garden: Garden, zone: Zone): Garden => ({ ...garden, zone });

// La dirección de cada zona: el prado es /garden; las demás, /garden/<zona>
export const zonePath = (locale: string, zone: Zone) =>
  zone === "meadow" ? `/${locale}/garden` : `/${locale}/garden/${zone}`;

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

// La plaza de baldosas del patio, con la fuente en medio. Es una elipse en las
// coordenadas del paisaje; las flores se plantan alrededor, en el césped.
export const PLAZA = {
  wide: { cx: 720, cy: 600, rx: 330, ry: 135 },
  tall: { cx: 195, cy: 548, rx: 166, ry: 92 },
} as const;

const round = (n: number) => Math.round(n * 10) / 10;
const cache = new Map<string, Layout>();

export function gardenLayout(variant: GardenVariant, zone: Zone = "meadow"): Layout {
  const cacheKey = `${variant}-${zone}`;
  const cached = cache.get(cacheKey);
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

  // Zona del puesto (solo en el prado), con un margen
  const inStall = (x: number, y: number) =>
    zone === "meadow" &&
    x > stall.x - 190 * stall.scale - 14 &&
    y > stall.y - 335 * stall.scale &&
    y < stall.y + 20;
  // La plaza del patio, con un margen para que las flores no pisen las baldosas
  const plaza = PLAZA[variant];
  const inPlaza = (x: number, y: number) =>
    zone === "courtyard" &&
    ((x - plaza.cx) / (plaza.rx + 16)) ** 2 + ((y - plaza.cy) / (plaza.ry + 14)) ** 2 < 1;
  const blocked = (x: number, y: number) => inStall(x, y) || inPlaza(x, y);

  // Cada zona tiene su propio reparto
  const rand = seeded(zone === "meadow" ? 2026 : 1447);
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
      if (blocked(x, y)) continue;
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
  // (en el patio, las primeras flores bordean la plaza por delante)
  const heartX = zone === "courtyard" ? plaza.cx : w * 0.42;
  const heartY = zone === "courtyard" ? plaza.cy + plaza.ry + 20 : top + (bottom - top) * 0.5;
  const flowers = found
    .map((spot) => ({
      spot,
      rank: Math.hypot(spot.x - heartX, (spot.y - heartY) * 1.6) + rand() * (mobile ? 70 : 110),
    }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ spot }) => spot);

  const layout = { flowers, trees };
  cache.set(cacheKey, layout);
  return layout;
}

// Cada cosa plantada con el sitio que le toca
export function placements(garden: Garden, zone: Zone, layout: Layout) {
  let flower = 0;
  let tree = 0;
  const result: (Spot & { item: ShopItem; index: number })[] = [];
  garden.beds[zone].forEach((item, index) => {
    const spot = item === "blossomTree" ? layout.trees[tree++] : layout.flowers[flower++];
    if (spot) result.push({ ...spot, item, index });
  });
  // De más lejos a más cerca, para que las de delante tapen a las de atrás
  return result.sort((a, b) => a.y - b.y);
}
