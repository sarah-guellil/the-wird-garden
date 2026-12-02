"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { PLAN_STORAGE_KEY, parsePlan } from "@/lib/plan";
import {
  finishDate,
  goalProgress,
  parseProgress,
  PROGRESS_STORAGE_KEY,
} from "@/lib/progress";
import {
  EVALUATION_STORAGE_KEY,
  parseEvaluation,
  partUrl,
  pendingParts,
  summary,
} from "@/lib/evaluation";
import { useStored } from "@/lib/useStored";
import { AyaFull } from "@/components/characters/AyaFull";

// /evaluate sin parámetros: si queda algo por evaluar, lleva a la siguiente parte;
// si ya está todo, enseña el resumen final.

type Props = { t: Dictionary["evaluate"]; locale: Locale };

const fill = (text: string, vars: Record<string, string | number>) => {
  const [one, many = one] = text.split("|");
  return (vars.n === 1 ? one : many).replace(/\{(\w+)\}/g, (_, key) =>
    String(vars[key] ?? ""),
  );
};

const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

export function EvaluateStart({ t, locale }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const plan = parsePlan(useStored(PLAN_STORAGE_KEY));
  const evaluation = parseEvaluation(useStored(EVALUATION_STORAGE_KEY));
  const progress = parseProgress(useStored(PROGRESS_STORAGE_KEY));
  const next = plan ? pendingParts(plan, evaluation)[0] : undefined;

  // Si queda alguna parte, vamos a ella (replace: así "atrás" no vuelve aquí)
  useEffect(() => {
    if (next) router.replace(partUrl(locale, next));
  }, [next, locale, router]);

  if (!hydrated || next) {
    return <div className="flex-1" />;
  }

  // Sin plan, o sin suras que evaluar: de vuelta a Hoy
  if (!plan || plan.knownSurahs.length === 0) {
    return (
      <div className="mx-auto max-w-md px-6 pt-16 text-center">
        <p className="text-ink-soft">{t.nothing}</p>
        <Link
          href={`/${locale}/today`}
          className="mt-6 inline-block font-semibold text-rose-deep"
        >
          ← {t.back}
        </Link>
      </div>
    );
  }

  // El resumen
  const result = summary(plan, evaluation);
  const goal = goalProgress(plan, progress);
  const finish = finishDate(plan, progress, new Date());
  const chip =
    "rounded-full border-[1.5px] px-3 py-1 text-sm font-semibold whitespace-nowrap";

  return (
    <div className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center gap-4 px-6 py-8 text-center">
      <AyaFull height={220} />
      <h1 className="font-display text-4xl leading-tight">
        {fill(t.summary.title, { n: result.known })}
      </h1>
      <div className="flex flex-wrap justify-center gap-2">
        {result.fluent > 0 && (
          <span
            className={`${chip} border-[#cfe0cb] bg-[#eef3ec] text-[#5f7a5b]`}
          >
            {fill(t.summary.fluent, { n: result.fluent })}
          </span>
        )}
        {result.unsure > 0 && (
          <span
            className={`${chip} border-[#d6ad5c] bg-[#fbf0da] text-[#6e4d1a]`}
          >
            {fill(t.summary.unsure, { n: result.unsure })}
          </span>
        )}
        {result.forgotten > 0 && (
          <span className={`${chip} border-border bg-surface text-rose-deep`}>
            {fill(t.summary.forgotten, { n: result.forgotten })}
          </span>
        )}
        {result.unknown > 0 && (
          <span className={`${chip} border-dashed border-border text-ink-soft`}>
            {fill(t.summary.unknown, { n: result.unknown })}
          </span>
        )}
      </div>
      <p className="max-w-md text-sm leading-relaxed text-ink-soft">
        {t.summary.text}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <span className={`${chip} border-border bg-surface text-ink-soft`}>
          {fill(t.summary.percent, { n: goal.percent })}
        </span>
        {finish && (
          <span className={`${chip} border-border bg-surface text-ink-soft`}>
            {fill(t.summary.finish, {
              date: new Intl.DateTimeFormat(locale, {
                day: "numeric",
                month: "short",
                year: "numeric",
              }).format(finish),
            })}
          </span>
        )}
      </div>
      <Link
        href={`/${locale}/today`}
        className="mt-2 rounded-2xl bg-rose-deep px-8 py-3 font-semibold text-surface"
      >
        {t.summary.start}
      </Link>
    </div>
  );
}