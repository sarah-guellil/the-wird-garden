"use client";

import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { GARDEN_STORAGE_KEY, parseGarden, seedsLeft } from "@/lib/garden";
import type { Method, Plan } from "@/lib/plan";
import {
  finishDate,
  goalProgress,
  nextAyah,
  seedsFor,
  streak,
  type Progress,
} from "@/lib/progress";
import { SURAHS } from "@/lib/surahs";
import { useStored } from "@/lib/useStored";
import { AyaFull } from "@/components/characters/AyaFull";

// Pantalla al terminar de memorizar: lo que has ganado y qué hacer ahora.

type Props = {
  t: Dictionary["learn"]["celebrate"];
  locale: Locale;
  plan: Plan;
  progress: Progress; // ya con lo de hoy apuntado
  keys: string[]; // las aleyas memorizadas en esta sesión
  method: Method;
  perDay: number;
};

// Sustituye {clave} por su valor y elige singular/plural si el texto tiene "|"
function fill(text: string, vars: Record<string, string | number> = {}) {
  const [one, many = one] = text.split("|");
  const chosen = vars.n === 1 ? one : many;
  return chosen.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""));
}

// "An-Naba 1–9" o "An-Naba 38–40 · An-Nazi'at 1–5"
function describe(keys: string[]) {
  const groups = new Map<number, number[]>();
  keys.forEach((key) => {
    const [surah, ayah] = key.split(":").map(Number);
    groups.set(surah, [...(groups.get(surah) ?? []), ayah]);
  });
  return [...groups]
    .map(([n, list]) => {
      const from = Math.min(...list);
      const to = Math.max(...list);
      return `${SURAHS[n - 1].name} ${from === to ? from : `${from}–${to}`}`;
    })
    .join(" · ");
}

export function Celebration({
  t,
  locale,
  plan,
  progress,
  keys,
  method,
  perDay,
}: Props) {
  const now = new Date();
  const days = streak(progress, now);
  const { percent } = goalProgress(plan, progress);
  const finish = finishDate(plan, progress, now);
  const next = nextAyah(plan, progress);
  const seeds = seedsFor(keys);
  // Lo que te queda por gastar: lo ganado menos lo que ya has gastado en la boutique
  const seedsToSpend = seedsLeft(progress, parseGarden(useStored(GARDEN_STORAGE_KEY)));

  const finishText = finish
    ? fill(t.finish, {
        date: new Intl.DateTimeFormat(locale, {
          day: "numeric",
          month: "long",
        }).format(finish),
      })
    : t.goalDone;

  return (
    <div className="flex flex-1 items-center overflow-y-auto">
      <div className="mx-auto grid w-full max-w-4xl items-center gap-8 px-6 py-6 md:grid-cols-[280px_1fr]">
        {/* Aya, de cuerpo entero, con su mensaje */}
        <div className="relative hidden flex-col items-center md:flex">
          <p className="relative mb-3 rounded-2xl bg-surface px-5 py-2.5 font-display text-xl whitespace-nowrap shadow-sm">
            {t.bubble}
            <span
              className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-surface"
              aria-hidden="true"
            />
          </p>
          <AyaFull height={340} />
        </div>

        <div className="rounded-3xl bg-surface/85 p-6 shadow-sm backdrop-blur sm:p-8">
          <p className="text-sm font-semibold text-ink-soft">{t.eyebrow}</p>
          <h1 className="mt-1 font-display text-4xl leading-tight sm:text-5xl">
            {fill(t.title, { what: describe(keys) })}
          </h1>

          {/* Las semillas ganadas */}
          <div className="mt-5 flex items-center gap-4 rounded-3xl border-[1.5px] border-[#efdcb8] bg-[#fbf4e6] p-4">
            <span className="flex gap-1" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="block h-5 w-3.5 -rotate-12 rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-[#c9a06a]"
                />
              ))}
            </span>
            <div>
              <p className="text-lg font-semibold">
                {fill(t.seeds, { n: seeds })}
              </p>
              <p className="text-sm text-ink-soft">
                {fill(t.seedsTotal, { n: seedsToSpend })}
              </p>
              <Link
                href={`/${locale}/garden/shop`}
                className="mt-1 inline-block text-sm font-semibold text-rose-deep underline underline-offset-4"
              >
                {t.boutique} →
              </Link>
            </div>
          </div>

          {/* Racha, porcentaje y fecha de fin */}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-rose-soft px-3.5 py-1.5 text-sm font-semibold text-rose-deep">
              ☀ {fill(t.streak, { n: days })}
            </span>
            <span className="rounded-full bg-rose-soft px-3.5 py-1.5 text-sm font-semibold text-rose-deep">
              {fill(t.percent, { n: percent })}
            </span>
            <span className="rounded-full bg-[#eef3ec] px-3.5 py-1.5 text-sm font-semibold text-[#5f7a5b]">
              {finishText}
            </span>
          </div>

          {/* Qué hacer ahora */}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/${locale}/today`}
              className="rounded-2xl bg-rose-deep px-6 py-3 font-semibold text-surface"
            >
              {t.back}
            </Link>
            {next && (
              <Link
                href={`/${locale}/learn?from=${next}&method=${method}&perDay=${perDay}`}
                className="rounded-2xl border-[1.5px] border-border bg-surface px-6 py-3 font-semibold text-ink-soft"
              >
                {t.more}
              </Link>
            )}
          </div>
          <p className="mt-3 text-sm text-ink-soft">{t.moreHint}</p>
        </div>
      </div>
    </div>
  );
}