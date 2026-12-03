"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { PLAN_STORAGE_KEY, parsePlan } from "@/lib/plan";
import { parseProgress, PROGRESS_STORAGE_KEY } from "@/lib/progress";
import { EVALUATION_STORAGE_KEY, parseEvaluation, pendingParts } from "@/lib/evaluation";
import { parseReview, REVIEW_STORAGE_KEY, reviewToday, unitUrl } from "@/lib/review";
import { useStored } from "@/lib/useStored";
import { AyaFull } from "@/components/characters/AyaFull";

// /review sin parámetros: si queda algo por repasar hoy, lleva al siguiente trozo;
// si no, dice que ya está (o que hoy no toca nada).

type Props = { t: Dictionary["review"]; locale: Locale };

const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

export function ReviewStart({ t, locale }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const plan = parsePlan(useStored(PLAN_STORAGE_KEY));
  const progress = parseProgress(useStored(PROGRESS_STORAGE_KEY));
  const evaluation = parseEvaluation(useStored(EVALUATION_STORAGE_KEY));
  const review = parseReview(useStored(REVIEW_STORAGE_KEY));

  // Mientras quede evaluación, el repaso es la evaluación
  const evaluating = plan ? pendingParts(plan, evaluation).length > 0 : false;
  const today = plan && !evaluating ? reviewToday(plan, progress, evaluation, review, new Date()) : null;
  const next = today ? (today.recent[0] ?? today.old[0]) : undefined;
  const target = evaluating ? `/${locale}/evaluate` : next ? unitUrl(locale, next) : null;

  // replace: así "atrás" no vuelve aquí
  useEffect(() => {
    if (hydrated && target) router.replace(target);
  }, [hydrated, target, router]);

  if (!hydrated || target) return <div className="flex-1" />;

  return (
    <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
      <AyaFull height={220} />
      <h1 className="font-display text-4xl leading-tight">{today && today.done > 0 ? t.done.title : t.nothing.title}</h1>
      <p className="text-ink-soft">{today && today.done > 0 ? t.done.text : t.nothing.text}</p>
      <Link
        href={`/${locale}/today`}
        className="mt-2 rounded-2xl bg-rose-deep px-8 py-3 font-semibold text-surface"
      >
        {t.back}
      </Link>
    </div>
  );
}