// Lógica del plan de memorización (sin interfaz, fácil de probar).
import { range, surahPages } from "./surahs";

export type Goal = "quran" | "amma" | "juz";
export type Direction = "start" | "end";
export type Method = "ayah" | "third" | "page";
export type DaysPerWeek = 3 | 5 | 7;
export type Mode = "guided" | "free";


export type Plan = {
  name: string;
  knownSurahs: number[]; // números de sura que ya sabe
  reviewKnown: boolean; // si quiere repasar lo que ya sabe
  goal: Goal;
  juz: number; // solo se usa si goal === "juz"
  direction: Direction;
  method: Method;
  perDay: number; // cantidad diaria, en la unidad del método
  days: DaysPerWeek;
  mode: Mode;
};

export const PLAN_STORAGE_KEY = "twg-plan";


// Lee el plan guardado en el navegador. Los planes antiguos de "media página" (que ya no existe)
// se pasan a tercios: media página al día ≈ 2 tercios, una página entera = 1 página.
export function parsePlan(saved: string | null): Plan | null {
  if (!saved) return null;
  const plan = JSON.parse(saved);
  if (plan.method === "half") {
    return plan.perDay >= 2
      ? { ...plan, method: "page", perDay: 1 }
      : { ...plan, method: "third", perDay: 2 };
  }
  // Ya no se ofrecen 3 tercios al día: eso es una página
  if (plan.method === "third" && plan.perDay >= 3)
    return { ...plan, method: "page", perDay: 1 };
  return plan;
}

const LINES_PER_PAGE = 15;

// Cuántas líneas del mushaf ocupa, de media, cada unidad
const LINES_PER_UNIT: Record<Method, number> = {
  ayah: 1.5, // 6236 aleyas en 9060 líneas, aproximadamente
  third: 5,
  page: 15,
};

// Opciones de cantidad diaria para cada método
export const PER_DAY_OPTIONS: Record<Method, number[]> = {
  ayah: [3, 5, 10],
  third: [1, 2], // 3 tercios ya sería una página
  page: [1, 2],
};

// Cuánto suele llevar cada unidad, en minutos: [mínimo, máximo]. Son rangos
// orientativos: una aleya larga lleva más que una corta.
const MINUTES_PER_UNIT: Record<Method, [number, number]> = {
  ayah: [3, 5],
  third: [15, 25],
  page: [45, 90],
};

// Lo que lleva cada día de memorización, como rango [mínimo, máximo] en minutos
export const minutesPerDay = (plan: Plan): [number, number] => {
  const [min, max] = MINUTES_PER_UNIT[plan.method];
  return [min * plan.perDay, max * plan.perDay];
};

// Páginas que abarca cada objetivo, como intervalo [inicio, fin)
export function goalRange(plan: Plan): [number, number] {
  if (plan.goal === "quran") return [1, 605];
  if (plan.goal === "amma") return [582, 605];
  const start = plan.juz === 1 ? 1 : 2 + 20 * (plan.juz - 1);
  const end = plan.juz === 30 ? 605 : 22 + 20 * (plan.juz - 1);
  return [start, end];
}

// Páginas que quedan por memorizar: el objetivo menos lo que ya sabe
export function pagesToMemorize(plan: Plan): number {
  const [a, b] = goalRange(plan);
  const known = plan.knownSurahs.reduce((sum, n) => {
    const [s, e] = surahPages(n);
    return sum + Math.max(0, Math.min(b, e) - Math.max(a, s));
  }, 0);
  return Math.max(0, b - a - known);
}

// ¿Ya se sabe entero este objetivo? (por ejemplo, Juz' Amma si marcó las suras 78-114)
export const isGoalDone = (plan: Plan, goal: Goal, juz = plan.juz) =>
  pagesToMemorize({ ...plan, goal, juz }) < 0.01;

// Fecha estimada de fin, o null si ya lo sabe todo
export function estimateFinishDate(plan: Plan, from: Date): Date | null {
  const lines = pagesToMemorize(plan) * LINES_PER_PAGE;
  if (lines < 1) return null;

  const linesPerDay = plan.perDay * LINES_PER_UNIT[plan.method];
  const studyDays = Math.ceil(lines / linesPerDay);
  const calendarDays = Math.ceil((studyDays * 7) / plan.days);

  const finish = new Date(from);
  finish.setDate(finish.getDate() + calendarDays);
  return finish;
}

// La dirección solo tiene sentido si el objetivo es el Corán completo
export const needsDirection = (plan: Plan) => plan.goal === "quran";

// Si el objetivo elegido ya se lo sabe entero (por ejemplo, Juz' Amma tras marcar
// las suras 78-114), pasa a otro que no. Si ya se sabe todo, lo deja como está.
export function fixGoal(plan: Plan): Plan {
  if (!isGoalDone(plan, plan.goal)) return plan;
  if (plan.goal === "juz") {
    const free = range(1, 30).find((n) => !isGoalDone(plan, "juz", n));
    if (free) return { ...plan, juz: free };
  }
  if (!isGoalDone(plan, "amma")) return { ...plan, goal: "amma" };
  if (!isGoalDone(plan, "quran")) return { ...plan, goal: "quran" };
  return plan;
}
