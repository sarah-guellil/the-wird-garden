// El repaso diario (sin interfaz, fácil de probar).
//
// - Reciente: lo memorizado en los últimos 7 días se repasa cada día. Cada día de
//   memorización forma un bloque (si no es seguido, uno por cada trozo seguido).
// - Antiguo: todo lo demás que sabes, por páginas del mushaf, por turnos. Cada página
//   vuelve como mucho cada 7 días y nunca tocan más de 20 páginas al día (si sabes
//   mucho, la vuelta se alarga).
// - Las notas cambian cuándo vuelve cada trozo: fluida (su turno), con dudas (en 2 días)
//   o se me olvidó (a diario durante 7 días).
import type { Plan } from "./plan";
import { dayKey, isKnown, type Progress } from "./progress";
import type { Evaluation } from "./evaluation";
import { AYAH_KEYS, indexOf, pageOfIndex } from "./pages";

export const REVIEW_STORAGE_KEY = "twg-review";

export const CYCLE_DAYS = 7; // cada página vuelve como mucho cada 7 días…
export const MAX_PAGES = 20; // …salvo que eso pase de 20 páginas al día
const RECENT_DAYS = 7; // lo nuevo se repasa a diario durante 7 días
const UNSURE_DAYS = 2; // "con dudas" vuelve a los 2 días

export type ReviewRating = "forgot" | "unsure" | "fluent";
export const REVIEW_RATINGS: ReviewRating[] = ["forgot", "unsure", "fluent"];

// Lo que sabemos de cada trozo repasado
type UnitState = {
  last: string; // último día que se repasó
  rating: ReviewRating; // cómo fue
  due: string; // cuándo vuelve a tocar
  dailyUntil?: string; // si se olvidó: hasta qué día se repasa a diario
  surahs: number[]; // de qué suras es (para la flor)
};

export type Review = { units: Record<string, UnitState> };

const EMPTY: Review = { units: {} };

export function parseReview(saved: string | null): Review {
  if (!saved) return EMPTY;
  try {
    return { ...EMPTY, ...JSON.parse(saved) };
  } catch {
    return EMPTY;
  }
}

// Un trozo para repasar: un bloque reciente o una página antigua
export type ReviewUnit = {
  id: string;
  kind: "recent" | "old";
  keys: string[]; // las aleyas que hay que recitar
};

// Sumar días a una fecha "2026-12-03"
export function addDays(day: string, n: number) {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

// Parte una lista de aleyas en trozos seguidos (en el orden del mushaf)
function runs(keys: string[]) {
  const sorted = [...keys].sort((a, b) => indexOf(a) - indexOf(b));
  const result: string[][] = [];
  sorted.forEach((key) => {
    const last = result.at(-1);
    if (last && indexOf(key) === indexOf(last.at(-1)!) + 1) last.push(key);
    else result.push([key]);
  });
  return result;
}

const surahsOf = (keys: string[]) => [...new Set(keys.map((k) => Number(k.split(":")[0])))];

// Todos los trozos que sabes, separados en recientes y antiguos
export function reviewUnits(plan: Plan, progress: Progress, review: Review, today: string) {
  const recent: ReviewUnit[] = [];
  const recentKeys = new Set<string>();
  const weekAgo = addDays(today, -RECENT_DAYS);

  // Lo memorizado cada día, agrupado por día
  const byDay = new Map<string, string[]>();
  Object.entries(progress.memorized).forEach(([key, day]) => byDay.set(day, [...(byDay.get(day) ?? []), key]));

  byDay.forEach((keys, day) => {
    if (day >= today) return; // lo de hoy empieza a repasarse mañana
    runs(keys).forEach((run) => {
      const id = `r-${day}-${run[0]}`;
      const dailyUntil = review.units[id]?.dailyUntil;
      // Reciente si es de la última semana, o si se te olvidó y estás en tu semana a diario
      if (day >= weekAgo || (dailyUntil && dailyUntil >= today)) {
        recent.push({ id, kind: "recent", keys: run });
        run.forEach((key) => recentKeys.add(key));
      }
    });
  });

  // Lo demás que sabes, por páginas (sin lo reciente ni lo memorizado hoy)
  const pages = new Map<number, string[]>();
  AYAH_KEYS.forEach((key, index) => {
    if (recentKeys.has(key) || progress.memorized[key] >= today) return;
    if (!isKnown(plan, progress, key)) return;
    const page = pageOfIndex(index);
    pages.set(page, [...(pages.get(page) ?? []), key]);
  });

  const old: ReviewUnit[] = [];
  pages.forEach((keys, page) => {
    const id = `p-${page}`;
    const dailyUntil = review.units[id]?.dailyUntil;
    // Una página que se te olvidó se repasa a diario, con lo reciente
    if (dailyUntil && dailyUntil >= today) recent.push({ id, kind: "recent", keys });
    else old.push({ id, kind: "old", keys });
  });

  return { recent, old };
}

// Cuántas páginas antiguas tocan al día, y cada cuántos días vuelve una página fluida
export function oldPace(oldPages: number) {
  const perDay = Math.min(MAX_PAGES, Math.ceil(oldPages / CYCLE_DAYS));
  const cycle = perDay > 0 ? Math.max(CYCLE_DAYS, Math.ceil(oldPages / perDay)) : CYCLE_DAYS;
  return { perDay, cycle };
}

// Las suras que salieron "con dudas" en la evaluación
const evaluationUnsure = (evaluation: Evaluation) =>
  new Set(
    Object.entries(evaluation.results)
      .filter(([, r]) => r.rating === "unsure")
      .map(([id]) => Number(id.match(/^s(\d+)/)![1])),
  );

// Lo que toca repasar hoy: todo lo reciente y, de lo antiguo, lo que le toca
// (lo más atrasado primero) hasta la cuota del día
export function reviewToday(plan: Plan, progress: Progress, evaluation: Evaluation, review: Review, date: Date) {
  const today = dayKey(date);
  const { recent, old } = reviewUnits(plan, progress, review, today);
  const doneToday = (u: ReviewUnit) => review.units[u.id]?.last === today;

  const { perDay } = oldPace(old.length);
  const oldDone = old.filter(doneToday).length;
  const unsure = evaluationUnsure(evaluation);

  // Primero las que ya tenían fecha (las más atrasadas antes); luego las que nunca has
  // repasado aquí, empezando por las que salieron con dudas en la evaluación
  const due = old
    .filter((u) => !doneToday(u))
    .filter((u) => !review.units[u.id] || review.units[u.id].due <= today)
    .sort((a, b) => {
      const da = review.units[a.id]?.due;
      const db = review.units[b.id]?.due;
      if (da && db) return da.localeCompare(db);
      if (da || db) return da ? -1 : 1;
      const ua = surahsOf(a.keys).some((s) => unsure.has(s)) ? 0 : 1;
      const ub = surahsOf(b.keys).some((s) => unsure.has(s)) ? 0 : 1;
      return ua - ub || indexOf(a.keys[0]) - indexOf(b.keys[0]);
    });

  const queue = {
    recent: recent.filter((u) => !doneToday(u)),
    old: due.slice(0, Math.max(0, perDay - oldDone)),
  };
  const done = recent.filter(doneToday).length + oldDone;
  return { ...queue, done, total: done + queue.recent.length + queue.old.length };
}

// Apunta cómo ha ido un trozo. Devuelve el repaso nuevo; quien llama lo guarda.
export function rateUnit(
  review: Review,
  unit: ReviewUnit,
  rating: ReviewRating,
  date: Date,
  oldPages: number,
): Review {
  const today = dayKey(date);
  const before = review.units[unit.id];
  const { cycle } = oldPace(oldPages);
  const due =
    rating === "forgot"
      ? addDays(today, 1)
      : rating === "unsure"
        ? addDays(today, UNSURE_DAYS)
        : addDays(today, cycle);
  // Si se te olvidó, una semana a diario; si no, se mantiene la semana que ya tuviera
  const dailyUntil = rating === "forgot" ? addDays(today, RECENT_DAYS) : before?.dailyUntil;
  return {
    units: {
      ...review.units,
      [unit.id]: { last: today, rating, due, ...(dailyUntil && { dailyUntil }), surahs: surahsOf(unit.keys) },
    },
  };
}

// Cuándo vuelve un trozo con cada nota, en días (para escribirlo en los botones)
export const returnsIn = (rating: ReviewRating, oldPages: number) =>
  rating === "forgot" ? 1 : rating === "unsure" ? UNSURE_DAYS : oldPace(oldPages).cycle;

// Las suras "con dudas", para pintarlas de dorado en la flor: las que la última vez
// salieron con dudas en el repaso, y las de la evaluación que todavía no has repasado
export function unsureSurahs(review: Review, evaluation: Evaluation) {
  const reviewed = new Set<number>();
  const unsure = new Set<number>();
  Object.values(review.units).forEach((u) => {
    u.surahs.forEach((s) => reviewed.add(s));
    if (u.rating === "unsure") u.surahs.forEach((s) => unsure.add(s));
  });
  evaluationUnsure(evaluation).forEach((s) => !reviewed.has(s) && unsure.add(s));
  return unsure;
}

// La dirección de la pantalla de repaso para un trozo (sin trozo: el final)
export const unitUrl = (locale: string, unit: ReviewUnit | undefined) =>
  unit
    ? `/${locale}/review?unit=${unit.id}&from=${unit.keys[0]}&to=${unit.keys.at(-1)}`
    : `/${locale}/review`;