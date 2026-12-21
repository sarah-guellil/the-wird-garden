// El progreso: lo que se ha memorizado, los días que se ha cumplido y las semillas.
// Se guarda en el navegador (localStorage). Sin interfaz, fácil de probar.
//
// Idea clave: NO guardamos "por dónde vas". Lo calculamos cada vez a partir de lo que
// ya sabes (lo marcado en el onboarding + lo memorizado aquí). Así nunca se desajusta.
import type { Plan } from "./plan";
import { SURAHS } from "./surahs";

export const PROGRESS_STORAGE_KEY = "twg-progress";

export type Progress = {
  memorized: Record<string, string>; // "78:1" → día en que se memorizó, "2026-12-02"
  days: string[]; // días en que se ha memorizado algo, sin repetir
  seeds: number; // semillas para la boutique de Yasmin
  // Aleyas que creías saber pero en la evaluación salieron como olvidadas o no sabidas.
  // Dejan de contar como sabidas hasta que las vuelvas a memorizar.
  forgotten: Record<string, "forgotten" | "unknown">;
  // Aleyas que ya sabías y por las que la evaluación ya te dio su semilla (para no darla dos veces)
  rewarded: Record<string, true>;
};

const EMPTY: Progress = { memorized: {}, days: [], seeds: 0, forgotten: {}, rewarded: {} };

export function parseProgress(saved: string | null): Progress {
  if (!saved) return EMPTY;
  try {
    return { ...EMPTY, ...JSON.parse(saved) };
  } catch {
    return EMPTY;
  }
}

// El día en tu hora local, como "2026-12-02"
export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// ---------- Aleyas en orden ----------
// Numeramos las 6236 aleyas del Corán de 0 a 6235 para poder recorrerlas en orden.

const FIRST_INDEX: number[] = []; // índice de la primera aleya de cada sura
SURAHS.reduce((sum, s, i) => ((FIRST_INDEX[i] = sum), sum + s.ayahs), 0);

const toIndex = (surah: number, ayah: number) =>
  FIRST_INDEX[surah - 1] + ayah - 1;
const parseKey = (key: string) =>
  key.split(":").map(Number) as [number, number];

// Dónde empieza cada juz' (la aleya con la que arranca)
const JUZ_STARTS = [
  "1:1",
  "2:142",
  "2:253",
  "3:93",
  "4:24",
  "4:148",
  "5:82",
  "6:111",
  "7:88",
  "8:41",
  "9:93",
  "11:6",
  "12:53",
  "15:1",
  "17:1",
  "18:75",
  "21:1",
  "23:1",
  "25:21",
  "27:56",
  "29:46",
  "33:31",
  "36:28",
  "39:32",
  "41:47",
  "46:1",
  "51:31",
  "58:1",
  "67:1",
  "78:1",
];
const TOTAL = FIRST_INDEX[113] + SURAHS[113].ayahs; // 6236

// Cuánto sabes de cada uno de los 30 juz': una lista de 30 números de 0 a 1
export function juzFractions(plan: Plan, progress: Progress): number[] {
  const starts = [...JUZ_STARTS.map((key) => toIndex(...parseKey(key))), TOTAL];
  const known = new Array<number>(30).fill(0);
  let index = 0;
  let juz = 0;
  for (const s of SURAHS) {
    for (let ayah = 1; ayah <= s.ayahs; ayah++, index++) {
      while (juz < 29 && index >= starts[juz + 1]) juz++;
      if (isKnown(plan, progress, `${s.number}:${ayah}`)) known[juz]++;
    }
  }
  return known.map((count, i) => count / (starts[i + 1] - starts[i]));
}

// Las aleyas que abarca el objetivo del plan, como intervalo de índices [inicio, fin)
function goalIndexes(plan: Plan): [number, number] {
  if (plan.goal === "quran") return [0, TOTAL];
  const juz = plan.goal === "amma" ? 30 : plan.juz;
  const start = toIndex(...parseKey(JUZ_STARTS[juz - 1]));
  const end = juz === 30 ? TOTAL : toIndex(...parseKey(JUZ_STARTS[juz]));
  return [start, end];
}

// ¿Se sabe esta aleya? Sí, si la ha memorizado aquí, o si marcó su sura en el onboarding
// y la evaluación no dijo que se le había olvidado.
export const isKnown = (plan: Plan, progress: Progress, key: string) =>
  key in progress.memorized ||
  (plan.knownSurahs.includes(parseKey(key)[0]) && !(key in progress.forgotten));

// La siguiente aleya que toca memorizar, o null si ya se sabe todo el objetivo.
// - Desde el principio: la primera que falte, en el orden del mushaf.
// - Desde el final: las suras de mayor a menor, pero cada sura desde su principio.
// - Antes que todo eso, lo olvidado en la evaluación: se vuelve a memorizar primero.
export function nextAyah(plan: Plan, progress: Progress): string | null {
  const forgotten = SURAHS.flatMap((s) =>
    Array.from({ length: s.ayahs }, (_, i) => `${s.number}:${i + 1}`),
  ).filter(
    (key) =>
      progress.forgotten[key] === "forgotten" && !(key in progress.memorized),
  );
  if (plan.goal === "quran" && plan.direction === "end") {
    // Desde el final: la última sura con algo olvidado, desde su principio
    const lastSurah = forgotten.length ? parseKey(forgotten.at(-1)!)[0] : 0;
    const first = forgotten.find((key) => parseKey(key)[0] === lastSurah);
    if (first) return first;
  } else if (forgotten.length) {
    return forgotten[0];
  }

  const [start, end] = goalIndexes(plan);
  const surahs = SURAHS.filter(
    (s) =>
      FIRST_INDEX[s.number - 1] + s.ayahs > start &&
      FIRST_INDEX[s.number - 1] < end,
  );
  if (plan.goal === "quran" && plan.direction === "end") surahs.reverse();

  for (const s of surahs) {
    for (let ayah = 1; ayah <= s.ayahs; ayah++) {
      const index = toIndex(s.number, ayah);
      if (index < start || index >= end) continue;
      const key = `${s.number}:${ayah}`;
      if (!isKnown(plan, progress, key)) return key;
    }
  }
  return null;
}

// Cuánto del objetivo se sabe ya, en aleyas
export function goalProgress(plan: Plan, progress: Progress) {
  const [start, end] = goalIndexes(plan);
  let done = 0;
  SURAHS.forEach((s) => {
    for (let ayah = 1; ayah <= s.ayahs; ayah++) {
      const index = toIndex(s.number, ayah);
      if (
        index >= start &&
        index < end &&
        isKnown(plan, progress, `${s.number}:${ayah}`)
      )
        done++;
    }
  });
  const total = end - start;
  return { done, total, percent: Math.floor((done / total) * 100) };
}

// Cuántas aleyas se hacen al día con cada método, de media
// (el Corán tiene 6236 aleyas en 604 páginas: unas 10,3 por página)
const AYAHS_PER_PAGE = TOTAL / 604;
const ayahsPerDay = (plan: Plan) =>
  plan.method === "ayah"
    ? plan.perDay
    : plan.method === "third"
      ? (plan.perDay * AYAHS_PER_PAGE) / 3
      : plan.perDay * AYAHS_PER_PAGE;

// Fecha estimada de fin: lo que queda ÷ lo que se hace al día (contando los días de la semana del plan)
export function finishDate(
  plan: Plan,
  progress: Progress,
  from: Date,
): Date | null {
  const { done, total } = goalProgress(plan, progress);
  const left = total - done;
  if (left <= 0) return null;
  const studyDays = Math.ceil(left / ayahsPerDay(plan));
  const finish = new Date(from);
  finish.setDate(finish.getDate() + Math.ceil((studyDays * 7) / plan.days));
  return finish;
}

// Racha: días seguidos con algo memorizado, contando hacia atrás desde hoy (o desde ayer,
// si hoy todavía no has empezado: la racha no se rompe hasta que acaba el día)
export function streak(progress: Progress, today: Date): number {
  const days = new Set(progress.days);
  const day = new Date(today);
  if (!days.has(dayKey(day))) day.setDate(day.getDate() - 1);
  let count = 0;
  while (days.has(dayKey(day))) {
    count++;
    day.setDate(day.getDate() - 1);
  }
  return count;
}

// Apunta una sesión terminada: las aleyas memorizadas, el día y las semillas ganadas
// (una semilla por aleya). Devuelve el progreso nuevo; quien llama lo guarda.
export function recordSession(
  progress: Progress,
  keys: string[],
  today: Date,
): Progress {
  const day = dayKey(today);
  const memorized = { ...progress.memorized };
  keys.forEach((key) => (memorized[key] ??= day));
  // Lo que se vuelve a memorizar deja de estar olvidado
  const forgotten = { ...progress.forgotten };
  keys.forEach((key) => delete forgotten[key]);
  return {
    ...progress,
    memorized,
    forgotten,
    days: progress.days.includes(day) ? progress.days : [...progress.days, day],
    seeds: progress.seeds + keys.length,
  };
}

export const seedsFor = (keys: string[]) => keys.length;

// Las semillas que te ha dado la evaluación, de una sura o de todas
export const evaluationSeeds = (progress: Progress, surah?: number) =>
  Object.keys(progress.rewarded).filter((key) => !surah || parseKey(key)[0] === surah).length;

// Apunta una parte de la evaluación: el día cuenta para la racha. Si te la sabías (fluida
// o con dudas), ganas una semilla por aleya, una sola vez. Si no, sus aleyas dejan de
// contar como sabidas y las semillas se ganan al memorizarlas.
export function recordEvaluation(
  progress: Progress,
  keys: string[],
  rating: "fluent" | "unsure" | "forgotten" | "unknown",
  today: Date,
): Progress {
  const day = dayKey(today);
  const forgotten = { ...progress.forgotten };
  keys.forEach((key) => {
    if (rating === "forgotten" || rating === "unknown") forgotten[key] = rating;
    else delete forgotten[key];
  });
  const rewarded = { ...progress.rewarded };
  let seeds = progress.seeds;
  if (rating === "fluent" || rating === "unsure") {
    keys.forEach((key) => {
      if (key in rewarded || key in progress.memorized) return;
      rewarded[key] = true;
      seeds++;
    });
  }
  return {
    ...progress,
    forgotten,
    rewarded,
    seeds,
    days: progress.days.includes(day) ? progress.days : [...progress.days, day],
  };
}