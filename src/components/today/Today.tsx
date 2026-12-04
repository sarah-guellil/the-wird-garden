"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { PLAN_STORAGE_KEY, parsePlan, type Plan } from "@/lib/plan";
import {
  dayKey,
  finishDate,
  goalProgress,
  nextAyah,
  parseProgress,
  PROGRESS_STORAGE_KEY,
  streak as countStreak,
} from "@/lib/progress";
import {
  evaluationParts,
  EVALUATION_STORAGE_KEY,
  parseEvaluation,
  pendingParts,
} from "@/lib/evaluation";
import { parseReview, REVIEW_STORAGE_KEY, reviewToday } from "@/lib/review";
import { SURAHS } from "@/lib/surahs";
import { useStored } from "@/lib/useStored";
import { AyaFull } from "@/components/characters/AyaFull";
import {
  DoneIcon,
  SproutIcon,
  WateringCanIcon,
  WirdBar,
} from "./TodayParts";

type Props = {
  t: Dictionary["today"];
  units: Dictionary["onboarding"]["perDay"]["units"];
  varieties: Dictionary["onboarding"]["summary"]["varieties"];
  locale: Locale;
};

// Sustituye {clave} por su valor y elige singular/plural si el texto tiene "|"
function fill(text: string, vars: Record<string, string | number> = {}) {
  const [one, many = one] = text.split("|");
  const chosen = vars.n === 1 ? one : many;
  return chosen.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""));
}

// Lee el plan guardado en el navegador. useSyncExternalStore es la forma de React
// de leer algo "de fuera" (aquí, localStorage): en el servidor no existe, así que
// allí devuelve null y la página se rellena al llegar al navegador.
const subscribe = () => () => {};
const readPlan = () => {
  try {
    return localStorage.getItem(PLAN_STORAGE_KEY);
  } catch {
    return null;
  }
};

export function Today({ t, units, varieties, locale }: Props) {
  const saved = useSyncExternalStore(subscribe, readPlan, () => null);
  const plan = useMemo<Plan | null>(() => parsePlan(saved), [saved]);
  // Lo que llevas memorizado aquí (las aleyas, los días y las semillas)
  const progressSaved = useStored(PROGRESS_STORAGE_KEY);
  const progressData = useMemo(
    () => parseProgress(progressSaved),
    [progressSaved],
  );
  // La evaluación inicial: lo que ya sabías y todavía no has recitado
  const evaluationSaved = useStored(EVALUATION_STORAGE_KEY);
  // El repaso: cómo te fue con cada trozo y cuándo vuelve
  const reviewSaved = useStored(REVIEW_STORAGE_KEY);

  // Todavía en el servidor, o sin plan: invitamos a hacer el onboarding
  if (!plan) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 pb-10">
        <div className="max-w-md rounded-3xl bg-surface/90 px-8 py-10 text-center backdrop-blur">
          <h1 className="font-display text-3xl">{t.noPlan.title}</h1>
          <p className="mt-3 text-ink-soft">{t.noPlan.text}</p>
          <Link
            href={`/${locale}/start`}
            className="mt-6 inline-block rounded-2xl bg-rose-deep px-8 py-3 font-semibold text-surface"
          >
            {t.noPlan.cta}
          </Link>
        </div>
      </div>
    );
  }

  const now = new Date();
  const hour = now.getHours();
  const greeting =
    hour < 13
      ? t.greeting.morning
      : hour < 20
        ? t.greeting.afternoon
        : t.greeting.night;
  // Los viernes, el saludo es otro
  const greetingText = fill(
    now.getDay() === 5 ? t.greeting.friday : greeting,
    { name: plan.name },
  );
  const today = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);

  const progress = goalProgress(plan, progressData);
  const finish = finishDate(plan, progressData, now);
  const finishText = finish
    ? new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
        .format(finish)
        .replace(".", "")
    : t.finishDone;

  // Mientras quede algo por evaluar, no se memoriza nada nuevo
  const evaluation = parseEvaluation(evaluationSaved);
  const evaluationTotal = evaluationParts(plan).length;
  const evaluationLeft = pendingParts(plan, evaluation).length;
  const evaluating = evaluationLeft > 0;

  // Lo nuevo de hoy: la siguiente aleya que te falta, según tu plan
  const next = nextAyah(plan, progressData);
  // ¿Has memorizado algo hoy? (los días de evaluación cuentan para la racha, pero no son "lo nuevo")
  const doneToday = Object.values(progressData.memorized).includes(dayKey(now));
  const amount = fill(units[plan.method], { n: plan.perDay });
  const [nextSurah, nextNumber] = next ? next.split(":").map(Number) : [0, 0];
  const memorizeDetail = !next
    ? t.memorizeDone
    : fill(doneToday ? t.memorizeNext : t.memorizeFrom, {
        amount,
        surah: SURAHS[nextSurah - 1].name,
        ayah: nextNumber,
      });

  // Lo que toca regar hoy: lo reciente (cada día) y lo antiguo (por turnos).
  // Mientras dura la evaluación no hay repaso aparte: la evaluación ya es repasar.
  const review = evaluating
    ? null
    : reviewToday(plan, progressData, evaluation, parseReview(reviewSaved), now);
  const reviewLeft = review ? review.recent.length + review.old.length : 0;
  const reviewDone = review !== null && review.total > 0 && reviewLeft === 0;
  const reviewText = !review
    ? t.reviewAfterEvaluation
    : review.total === 0
      ? t.reviewNothing
      : reviewDone
        ? t.reviewDone
        : fill(t.reviewLeft, { recent: review.recent.length, old: review.old.length });

  // Racha y tareas hechas hoy: lo nuevo y, si hoy toca, el repaso
  const streak = countStreak(progressData, now);
  const tasksTotal = review && review.total > 0 ? 2 : 1;
  const tasksDone = (doneToday ? 1 : 0) + (reviewDone ? 1 : 0);

  // Anillo de progreso: la longitud del trazo es la circunferencia (2πr)
  const circumference = 2 * Math.PI * 21;

  // Lo que dice Aya, según cómo vaya el día
  const tip = evaluating
    ? t.ayaTip.evaluation
    : next && !doneToday
      ? fill(t.ayaTip.memorize, { amount, surah: SURAHS[nextSurah - 1].name })
      : reviewLeft > 0
        ? t.ayaTip.review
        : t.ayaTip.done;

  // La tarea grande de hoy: la evaluación si todavía te queda, y si no, memorizar
  const main = evaluating
    ? {
        icon: <SproutIcon size={72} />,
        title: fill(t.evaluation.title, {
          done: evaluationTotal - evaluationLeft,
          total: evaluationTotal,
        }),
        detail: t.evaluation.text,
        href: `/${locale}/evaluate`,
        action: evaluationLeft < evaluationTotal ? t.evaluation.resume : t.evaluation.start,
        done: false,
      }
    : {
        icon: doneToday ? <DoneIcon size={72} /> : <SproutIcon size={72} />,
        title: t.memorize,
        detail: memorizeDetail,
        href: next
          ? `/${locale}/learn?from=${next}&method=${plan.method}&perDay=${plan.perDay}`
          : null,
        action: doneToday ? t.more : t.start,
        done: doneToday,
      };

  return (
    <div className="relative flex flex-1 flex-col lg:min-h-0">
      {/* Todo va centrado en la pantalla (my-auto). Si no cabe, se desplaza. */}
      <div className="flex flex-1 flex-col lg:min-h-0 lg:overflow-y-auto">
        <div className="mx-auto my-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 sm:px-6 lg:pb-10">
          {/* Saludo */}
          <div className="flex max-w-full items-center gap-3 self-center rounded-full bg-surface/85 py-2 pr-6 pl-2 backdrop-blur">
            <span className="shrink-0 overflow-hidden rounded-full bg-[#E8EFE6]">
              <AyaFull face height={52} />
            </span>
            <div className="min-w-0">
              <h1 className="font-display text-2xl leading-tight sm:text-3xl">
                {greetingText}
              </h1>
              <p className="text-sm text-ink-soft first-letter:uppercase">
                {today} · {fill(varieties[plan.goal], { n: plan.juz })}
              </p>
            </div>
          </div>

          {/* En pantallas pequeñas, Aya te dice lo de hoy aquí; en las grandes, desde su rincón */}
          <p className="rounded-3xl bg-surface/85 px-5 py-3 text-center font-display text-xl leading-snug backdrop-blur xl:hidden">
            {tip}
          </p>

          {/* Tu wird de hoy: primero lo nuevo, después el repaso */}
          <section className="rounded-[2rem] bg-surface/90 p-4 shadow-lg backdrop-blur sm:p-7">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-3xl">{t.wird}</h2>
              <p className="text-sm text-ink-soft">
                {fill(t.wirdDone, { done: tasksDone, total: tasksTotal })}
              </p>
            </div>
            <WirdBar fraction={tasksDone / tasksTotal} />

            {/* Lo nuevo (o la evaluación): la tarea grande */}
            <div
              className={`mt-4 flex flex-col items-center gap-3 rounded-3xl border-2 p-4 text-center sm:flex-row sm:gap-4 sm:p-5 sm:text-start ${
                main.done ? "border-border bg-surface/60" : "border-rose bg-rose-soft/40"
              }`}
            >
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-surface p-3 shadow-sm sm:h-24 sm:w-24 [&>svg]:h-full [&>svg]:w-full">
                {main.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-2xl leading-tight sm:text-3xl">{main.title}</p>
                <p className="mt-1 text-ink-soft">{main.detail}</p>
              </div>
              {main.href && (
                <Link
                  href={main.href}
                  className={`w-full rounded-2xl px-8 py-3.5 text-center text-lg font-semibold sm:w-auto ${
                    main.done
                      ? "border-[1.5px] border-border bg-surface text-ink-soft"
                      : "bg-rose-deep text-surface"
                  }`}
                >
                  {main.action}
                </Link>
              )}
            </div>

            {/* El repaso: se resalta cuando hay algo pendiente */}
            <div
              className={`mt-3 flex flex-wrap items-center gap-3 rounded-3xl border-2 p-4 sm:flex-nowrap ${
                reviewLeft > 0 ? "border-rose bg-rose-soft/40" : "border-dashed border-border"
              }`}
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface shadow-sm">
                {reviewDone ? <DoneIcon size={40} /> : <WateringCanIcon size={40} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-2xl leading-tight">{t.review}</p>
                <p className="text-sm text-ink-soft">{reviewText}</p>
              </div>
              {reviewLeft > 0 && (
                <Link
                  href={`/${locale}/review`}
                  className="w-full rounded-2xl bg-rose-deep px-6 py-2.5 text-center font-semibold text-surface sm:w-auto"
                >
                  {t.reviewStart}
                </Link>
              )}
            </div>
          </section>

          {/* Las tres cifras en una barra: progreso, fecha de fin y racha */}
          <div className="grid grid-cols-3 divide-x divide-border rounded-3xl bg-surface/90 py-3 backdrop-blur">
            <div className="flex flex-col items-center justify-center gap-1 px-2 text-center sm:flex-row sm:gap-3 sm:text-start">
              <svg
                viewBox="0 0 52 52"
                className="h-10 w-10 shrink-0 sm:h-12 sm:w-12"
                aria-hidden="true"
              >
                <circle
                  cx="26"
                  cy="26"
                  r="21"
                  fill="none"
                  stroke="var(--rose-soft)"
                  strokeWidth="6"
                />
                <circle
                  cx="26"
                  cy="26"
                  r="21"
                  fill="none"
                  stroke="var(--sage)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - progress.percent / 100)}
                  transform="rotate(-90 26 26)"
                />
              </svg>
              <div>
                <p className="text-xs text-ink-soft">{t.progress}</p>
                <p className="font-display text-xl sm:text-2xl">{progress.percent} %</p>
                <p className="hidden text-xs text-ink-soft md:block">
                  {fill(t.progressSub, { done: progress.done, total: progress.total })}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center gap-1 px-2 text-center sm:flex-row sm:gap-3 sm:text-start">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-soft sm:h-12 sm:w-12">
                <svg viewBox="-12 -12 24 24" width="24" height="24" aria-hidden="true">
                  {[0, 72, 144, 216, 288].map((r) => (
                    <ellipse
                      key={r}
                      cy="-5.5"
                      rx="4"
                      ry="5.5"
                      fill="var(--rose)"
                      transform={`rotate(${r})`}
                    />
                  ))}
                  <circle r="3" fill="var(--gold)" />
                </svg>
              </span>
              <div>
                <p className="text-xs text-ink-soft">{t.finish}</p>
                <p className="font-display text-xl sm:text-2xl">{finishText}</p>
                <p className="hidden text-xs text-ink-soft md:block">{t.finishSub}</p>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center gap-1 px-2 text-center sm:flex-row sm:gap-3 sm:text-start">
              {/* La racha es un sol: cuantos más días, más brilla (más adelante) */}
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FBF1DE] sm:h-12 sm:w-12">
                <svg viewBox="-12 -12 24 24" width="26" height="26" aria-hidden="true">
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
                    <path
                      key={r}
                      d="M0 -10.5 V-7.5"
                      stroke="var(--gold)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      transform={`rotate(${r})`}
                    />
                  ))}
                  <circle r="5.5" fill="var(--gold)" />
                </svg>
              </span>
              <div>
                <p className="text-xs text-ink-soft">{t.streak}</p>
                <p className="font-display text-xl sm:text-2xl">
                  {fill(t.streakValue, { n: streak })}
                </p>
                <p className="hidden text-xs text-ink-soft md:block">
                  {streak > 0 ? t.streakKeep : t.streakStart}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Aya, de pie en el césped, con lo de hoy (solo en pantallas grandes) */}
      <div className="pointer-events-none absolute right-10 bottom-0 hidden xl:block">
        <p className="absolute right-6 bottom-full mb-3 w-64 rounded-3xl bg-surface px-5 py-3 font-display text-xl leading-snug shadow-lg after:absolute after:-bottom-1.5 after:left-1/2 after:h-4 after:w-4 after:-translate-x-1/2 after:rotate-45 after:bg-surface after:content-['']">
          {tip}
        </p>
        <AyaFull height={320} />
      </div>
    </div>
  );
}
