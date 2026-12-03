// La flor del Corán (sin interfaz, fácil de probar): el dibujo de los pétalos,
// el estado de cada sura y los ajustes de la flor (color y nombres).
//
// Al-Fatiha va en el centro y cada una de las otras 113 suras es un pétalo.
// Los pétalos van en 4 vueltas, del centro hacia fuera: Al-Baqarah en la primera
// y Juz Amma, hasta An-Nas, en la de fuera.
import type { Plan } from "./plan";
import { isKnown, nextAyah, type Progress } from "./progress";
import { SURAHS } from "./surahs";

// ---------- Estado de cada sura ----------

// known: te la sabes entera · current: la estás memorizando · todo: por memorizar
// (doubt, "con dudas", llegará con el repaso: saldrá de cómo te ha ido al repasarla)
export type PetalState = "known" | "doubt" | "current" | "todo";

// Cuántas aleyas de una sura te sabes
export function knownAyahs(plan: Plan, progress: Progress, surah: number) {
  let count = 0;
  for (let ayah = 1; ayah <= SURAHS[surah - 1].ayahs; ayah++)
    if (isKnown(plan, progress, `${surah}:${ayah}`)) count++;
  return count;
}

// El estado de las 114 suras, como lista: states[0] es Al-Fatiha.
// unsure: las suras que salieron "con dudas" (en la evaluación o en el repaso)
export function surahStates(plan: Plan, progress: Progress, unsure = new Set<number>()): PetalState[] {
  const next = nextAyah(plan, progress);
  const nextSurah = next ? Number(next.split(":")[0]) : 0;
  return SURAHS.map((s) => {
    const known = knownAyahs(plan, progress, s.number);
    if (known === s.ayahs) return unsure.has(s.number) ? "doubt" : "known";
    // La que toca ahora, o una que tienes empezada
    if (s.number === nextSurah || known > 0) return "current";
    return "todo";
  });
}

// ---------- Ajustes: color y nombres ----------

export const FLOWER_STORAGE_KEY = "twg-flower";

// Colores que se pueden elegir para "me la sé": relleno, borde y texto.
// (No hay amarillo: el dorado es para "con dudas".)
export const PALETTES = {
  rose: { fill: "#eda7bc", stroke: "#d07e98", text: "#6e2a43" },
  lilac: { fill: "#cdb8e8", stroke: "#9e83c9", text: "#3f2a63" },
  peach: { fill: "#f6bc9e", stroke: "#dc8f69", text: "#6b3218" },
  sage: { fill: "#bcd5b3", stroke: "#86a97b", text: "#2f4a28" },
  sky: { fill: "#b3d3e8", stroke: "#78a8c8", text: "#1f4560" },
} as const;
export type FlowerColor = keyof typeof PALETTES;

export type FlowerSettings = { color: FlowerColor; names: "latin" | "arabic" };

const DEFAULT_SETTINGS: FlowerSettings = { color: "rose", names: "latin" };

export function parseFlower(saved: string | null): FlowerSettings {
  if (!saved) return DEFAULT_SETTINGS;
  try {
    const settings = { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    // Si el color guardado ya no existe, el de siempre
    if (!(settings.color in PALETTES)) settings.color = "rose";
    return settings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// Los colores de cada estado (los de "me la sé" y "memorizando" dependen del color elegido)
export function petalColors(state: PetalState, color: FlowerColor) {
  const palette = PALETTES[color];
  if (state === "known") return { ...palette, width: 1 };
  if (state === "doubt")
    return { fill: "#f6dba6", stroke: "#d6ad5c", text: "#6e4d1a", width: 1 };
  if (state === "current")
    return {
      fill: "#fffdf8",
      stroke: palette.stroke,
      text: palette.text,
      width: 2.6,
    };
  return { fill: "#fffaf2", stroke: "#e3d3bf", text: "#a8988a", width: 1 };
}

// ---------- El dibujo ----------
// Todo en un cuadrado de 780 × 780 con el centro en (390, 390).

export const SIZE = 780;
const C = SIZE / 2;

// Las 4 vueltas, del centro hacia fuera: cuántos pétalos, dónde nacen y hasta dónde llegan
const RINGS = [
  { count: 18, base: 58, tip: 175 },
  { count: 25, base: 120, tip: 255 },
  { count: 32, base: 200, tip: 330 },
  { count: 38, base: 280, tip: 380 },
]; // 18 + 25 + 32 + 38 = 113 pétalos

export type Petal = {
  surah: number;
  ring: number; // 0 la de dentro, 3 la de fuera
  path: string; // la forma del pétalo (SVG)
  label: { x: number; y: number; rotate: number }; // dónde va el nombre
};

// Un punto a una distancia r del centro y con un ángulo a (0 = arriba, en sentido horario)
const point = (r: number, a: number) =>
  [C + r * Math.sin(a), C - r * Math.cos(a)] as const;
const xy = ([x, y]: readonly [number, number]) =>
  `${x.toFixed(1)},${y.toFixed(1)}`;

function buildPetals(): Petal[] {
  const petals: Petal[] = [];
  let surah = 2;
  RINGS.forEach(({ count, base, tip }, ring) => {
    const slot = (2 * Math.PI) / count;
    // Cada vuelta va girada medio pétalo respecto a la anterior, como en una flor de verdad
    const offset = ring % 2 ? slot / 2 : 0;
    for (let i = 0; i < count; i++, surah++) {
      const angle = offset + i * slot;
      // Un poco más ancho que su hueco: así los pétalos se tocan y se montan
      const half = slot * 0.62;
      const middle = base + (tip - base) * 0.55;
      const b = point(base, angle);
      const left = point(middle, angle - half);
      const right = point(middle, angle + half);
      const end = point(tip, angle);
      // Curvas suaves de la base a un lado, a la punta, al otro lado y de vuelta
      const c1 = point(base + (middle - base) * 0.35, angle - half * 0.9);
      const c2 = point(tip - (tip - middle) * 0.15, angle - half * 0.85);
      const c3 = point(tip - (tip - middle) * 0.15, angle + half * 0.85);
      const c4 = point(base + (middle - base) * 0.35, angle + half * 0.9);
      const path = `M${xy(b)} Q${xy(c1)} ${xy(left)} Q${xy(c2)} ${xy(end)} Q${xy(c3)} ${xy(right)} Q${xy(c4)} ${xy(b)}Z`;

      // El nombre va en la parte del pétalo que se ve (la de fuera queda tapada a medias)
      const r = ring < 3 ? tip - (tip - base) * 0.3 : (base + tip) / 2 + 10;
      const [x, y] = point(r, angle);
      // Girado a lo largo del pétalo, y nunca boca abajo
      const deg = ((angle * 180) / Math.PI) % 360;
      const rotate = deg <= 180 ? deg - 90 : deg + 90;
      petals.push({ surah, ring, path, label: { x, y, rotate } });
    }
  });
  return petals;
}

// Se calcula una sola vez: el dibujo no cambia, solo los colores
export const PETALS = buildPetals();