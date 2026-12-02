// Lo que toca hoy (sin interfaz, fácil de probar).
// Lo nuevo y el porcentaje ya se calculan en progress.ts, con lo que de verdad llevas memorizado.
import type { Plan } from "./plan";
import { SURAHS } from "./surahs";

// Suras que toca repasar hoy (de momento, las que ya sabía; el repaso de verdad llega en el punto 6)
export const reviewSurahs = (plan: Plan) =>
  plan.reviewKnown
    ? SURAHS.filter((s) => plan.knownSurahs.includes(s.number))
    : [];