// La evaluación inicial (sin interfaz, fácil de probar).
//
// Si en el onboarding marcaste suras que ya sabes, antes de memorizar nada nuevo
// las recitas de memoria y dices cómo te ha ido. Las suras cortas se evalúan enteras
// y las largas, página a página. Cada parte se guarda al momento, así que se puede
// hacer en varios días.
import type { Plan } from "./plan";
import { SURAHS, surahPages } from "./surahs";

export const EVALUATION_STORAGE_KEY = "twg-evaluation";

// Fluida, con dudas, olvidada o no la sé (de peor a mejor)
export type Rating = "fluent" | "unsure" | "forgotten" | "unknown";
export const RATINGS: Rating[] = ["unknown", "forgotten", "unsure", "fluent"];

// Una parte de la evaluación: una sura entera (page = null) o una página de una sura larga.
// La última parte de una sura larga puede abarcar dos páginas (to): ver pagesOf.
export type EvaluationPart = {
  id: string;
  surah: number;
  page: number | null;
  to: number | null;
};

export type Evaluation = {
  // La nota de cada parte, y el día en que la diste
  results: Record<string, { rating: Rating; day: string }>;
};

const EMPTY: Evaluation = { results: {} };

export function parseEvaluation(saved: string | null): Evaluation {
  if (!saved) return EMPTY;
  try {
    return { ...EMPTY, ...JSON.parse(saved) };
  } catch {
    return EMPTY;
  }
}

// Una sura con hasta 2 páginas se recita entera; si es más larga, página a página
const MAX_WHOLE_PAGES = 2;

// Las páginas del mushaf en las que hay algo de una sura.
// - pages: las que seguro tienen algo de ella.
// - maybe: la página donde empieza la sura siguiente. Si la siguiente empieza a mitad
//   de página, el final de nuestra sura está arriba; si empieza arriba del todo, no.
//   Con los datos que tenemos no lo sabemos, así que esa página se pide y se filtra.
export function pagesOf(surah: number) {
  const [start, end] = surahPages(surah);
  const first = Math.floor(start);
  const sure = Number.isInteger(end) ? end - 1 : Math.floor(end);
  const pages = Array.from({ length: sure - first + 1 }, (_, i) => first + i);
  const maybe = Number.isInteger(end) && end <= 604 ? end : null;
  return { pages, maybe };
}

// Todas las partes que hay que evaluar, en el orden del mushaf
export function evaluationParts(plan: Plan): EvaluationPart[] {
  return SURAHS.filter((s) =>
    plan.knownSurahs.includes(s.number),
  ).flatMap<EvaluationPart>((s) => {
    const { pages, maybe } = pagesOf(s.number);
    if (pages.length <= MAX_WHOLE_PAGES)
      return [{ id: `s${s.number}`, surah: s.number, page: null, to: null }];
    // Página a página. La última se junta con la "quizás" (si la hay),
    // para no acabar con una parte vacía.
    return pages.map((page, i) => ({
      id: `s${s.number}-p${page}`,
      surah: s.number,
      page,
      to: i === pages.length - 1 ? maybe : null,
    }));
  });
}

// Las partes que todavía no tienen nota
export const pendingParts = (plan: Plan, evaluation: Evaluation) =>
  evaluationParts(plan).filter((p) => !(p.id in evaluation.results));

// La dirección de la pantalla de evaluar para una parte (sin parte: el resumen)
export function partUrl(locale: string, part: EvaluationPart | undefined) {
  if (!part) return `/${locale}/evaluate`;
  if (!part.page) return `/${locale}/evaluate?surah=${part.surah}`;
  const to = part.to ? `&to=${part.to}` : "";
  return `/${locale}/evaluate?surah=${part.surah}&page=${part.page}${to}`;
}

// Apunta la nota de una parte. Devuelve la evaluación nueva; quien llama la guarda.
export const rate = (
  evaluation: Evaluation,
  id: string,
  rating: Rating,
  day: string,
): Evaluation => ({
  results: { ...evaluation.results, [id]: { rating, day } },
});

// Cómo ha salido una sura: la peor nota de sus partes
export function surahRating(plan: Plan, evaluation: Evaluation, surah: number): Rating | null {
  const ratings = evaluationParts(plan)
    .filter((part) => part.surah === surah)
    .map((part) => evaluation.results[part.id]?.rating);
  return RATINGS.find((rating) => ratings.includes(rating)) ?? null;
}

// El resumen final, por suras. Una sura larga se queda con su peor nota
// (si una página salió con dudas, la sura sale con dudas).
export function summary(plan: Plan, evaluation: Evaluation) {
  const bySurah = new Map<number, Rating>();
  evaluationParts(plan).forEach((part) => {
    const rating = evaluation.results[part.id]?.rating;
    if (!rating) return;
    const before = bySurah.get(part.surah);
    if (!before || RATINGS.indexOf(rating) < RATINGS.indexOf(before))
      bySurah.set(part.surah, rating);
  });
  const count = (rating: Rating) =>
    [...bySurah.values()].filter((r) => r === rating).length;
  return {
    fluent: count("fluent"),
    unsure: count("unsure"),
    forgotten: count("forgotten"),
    unknown: count("unknown"),
    known: count("fluent") + count("unsure"),
  };
}