"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import type { Ayah } from "@/lib/quran";
import { PLAN_STORAGE_KEY, parsePlan } from "@/lib/plan";
import {
  dayKey,
  evaluationSeeds,
  parseProgress,
  PROGRESS_STORAGE_KEY,
  recordEvaluation,
} from "@/lib/progress";
import {
  EVALUATION_STORAGE_KEY,
  evaluationParts,
  parseEvaluation,
  partUrl,
  pendingParts,
  rate,
  RATINGS,
  surahRating,
  type Rating,
} from "@/lib/evaluation";
import { GARDEN_STORAGE_KEY, parseGarden, seedsLeft } from "@/lib/garden";
import { SURAHS } from "@/lib/surahs";
import { saveStored, useStored } from "@/lib/useStored";
import { AyaFull } from "@/components/characters/AyaFull";
import { AyahMarker } from "@/components/learn/AyahMarker";
import { SurahDone } from "./SurahDone";

// Pantalla de evaluar una parte (una sura corta o una página de una larga).
// Es la misma interfaz fija que memorizar: el texto va oculto, se recita de memoria
// y abajo se dice cómo ha ido. Al elegir la nota se guarda y se pasa a la siguiente parte.
// Si con ella se acaba una sura, antes Aya te dice cómo ha ido y las semillas que has ganado.

type Props = {
  t: Dictionary["evaluate"];
  learn: Dictionary["learn"];
  locale: Locale;
  surah: number;
  page: number | null; // null: la sura entera
  to: number | null; // si la parte abarca dos páginas, la segunda
  ayahs: Ayah[];
  translator: string | null;
};

type View = "arabic" | "latin" | "translation";

const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""));

const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

// Estilo de cada botón de nota
const BUTTON: Record<Rating, string> = {
  unknown: "border-dashed border-border bg-surface text-ink-soft",
  forgotten: "border-border bg-surface text-rose-deep",
  unsure: "border-[#d6ad5c] bg-[#fbf0da] text-[#6e4d1a]",
  fluent: "border-rose-deep bg-rose-deep text-surface",
};

export function EvaluateSession({
  t,
  learn,
  locale,
  surah,
  page,
  to,
  ayahs,
  translator,
}: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const plan = parsePlan(useStored(PLAN_STORAGE_KEY));
  const evaluation = parseEvaluation(useStored(EVALUATION_STORAGE_KEY));
  const progress = parseProgress(useStored(PROGRESS_STORAGE_KEY));
  const [peek, setPeek] = useState(false);
  const [view, setView] = useState<View>("arabic");
  const garden = parseGarden(useStored(GARDEN_STORAGE_KEY));
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState(false); // sura acabada: se enseña cómo ha ido

  if (!hydrated) {
    return (
      <p className="m-auto rounded-full bg-surface/85 px-5 py-2 text-ink-soft backdrop-blur">
        {learn.loading}
      </p>
    );
  }

  const id = page ? `s${surah}-p${page}` : `s${surah}`;
  const parts = plan ? evaluationParts(plan) : [];
  const position = Math.max(1, parts.findIndex((p) => p.id === id) + 1);
  const info = SURAHS[surah - 1];

  // Al elegir la nota: se guarda (la evaluación y el progreso, con sus semillas) y se pasa
  // a la siguiente parte pendiente, o al resumen si era la última. Si era lo último de
  // una sura, primero se enseña cómo ha ido.
  function choose(rating: Rating) {
    if (!plan || saving) return;
    setSaving(true);
    const today = new Date();
    const next = rate(evaluation, id, rating, dayKey(today));
    saveStored(EVALUATION_STORAGE_KEY, next);
    const nextProgress = recordEvaluation(
      progress,
      ayahs.map((a) => a.key),
      rating,
      today,
    );
    saveStored(PROGRESS_STORAGE_KEY, nextProgress);
    const pending = pendingParts(plan, next);
    const surahDone = !pending.some((p) => p.surah === surah);
    if (surahDone) setFinished(true);
    else router.push(partUrl(locale, pending[0]));
  }

  if (finished && plan) {
    const pending = pendingParts(plan, evaluation);
    return (
      <SurahDone
        t={t}
        locale={locale}
        surah={info.name}
        seeds={evaluationSeeds(progress, surah)}
        rating={surahRating(plan, evaluation, surah) ?? "unknown"}
        balance={seedsLeft(progress, garden)}
        total={parts.length}
        left={pending.length}
        nextHref={partUrl(locale, pending[0])}
      />
    );
  }

  const hide = !peek && view !== "translation";
  const isArabic = view === "arabic";
  const textOf = (a: Ayah) =>
    view === "arabic"
      ? a.words.map((w) => w.text).join(" ")
      : view === "latin"
        ? a.transliteration
        : a.translation;
  const range =
    ayahs.length === 1
      ? `${ayahs[0].number}`
      : `${ayahs[0].number}–${ayahs.at(-1)!.number}`;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-3 px-4 pb-4 sm:px-6 lg:min-h-0 lg:overflow-y-auto">
      {/* Cabecera: qué parte es y, a la derecha, Aya */}
      <div className="flex items-center justify-between gap-3 rounded-3xl bg-surface/85 px-4 py-2 shadow-sm backdrop-blur">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink-soft sm:text-sm">
            {page
              ? fill(t.pageInfo, {
                  page: to ? `${page}–${to}` : page,
                  ayahs: range,
                })
              : fill(t.surahInfo, { n: info.number, total: info.ayahs })}
          </p>
          <h1 className="truncate font-display text-2xl leading-tight sm:text-3xl">
            {info.name}
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <p className="hidden rounded-2xl rounded-tr-sm bg-surface px-4 py-2 font-display text-lg whitespace-nowrap shadow-sm sm:block">
            {peek ? t.bubblePeek : t.bubble}
          </p>
          <span className="shrink-0 overflow-hidden rounded-full bg-[#e8efe6]">
            <AyaFull face height={48} />
          </span>
        </div>
      </div>
      <p className="-mt-1 w-fit rounded-full bg-surface/85 px-4 py-1 font-display text-base text-ink-soft backdrop-blur sm:hidden">
        {peek ? t.bubblePeek : t.bubble}
      </p>

      {/* El recuadro, con el texto oculto */}
      <div className="relative flex min-h-[45svh] flex-1 flex-col rounded-3xl border-[1.5px] border-[#ECDCC4] bg-[#FFFDF8] shadow-[inset_0_0_0_7px_#FBF5EA] lg:min-h-[260px]">
        <div className="flex justify-center px-4 pt-4">
          <span className="rounded-full border-[1.5px] border-rose-deep bg-[#fdf3f6] px-3 py-1 text-xs font-semibold text-rose-deep">
            {fill(t.count, { n: position, total: parts.length })}
          </span>
        </div>

        <div className="flex flex-1 items-center overflow-y-auto px-4 py-4 sm:px-12">
          <p
            dir={isArabic ? "rtl" : "ltr"}
            className={`m-auto w-full leading-[2.1] ${hide ? "blur-[10px] select-none" : ""} ${
              isArabic
                ? "text-justify font-quran text-[clamp(1.4rem,min(2.6vw,4.4svh),2.2rem)] [text-align-last:center]"
                : "text-center text-[clamp(1rem,1.6vw,1.25rem)]"
            }`}
          >
            {ayahs.map((a) => (
              <span key={a.key}>
                {textOf(a)}
                <AyahMarker number={a.number} />{" "}
              </span>
            ))}
          </p>
        </div>

        <div className="flex flex-col items-center gap-1 px-4 pb-3">
          {view !== "translation" && (
            <button
              type="button"
              onClick={() => setPeek(!peek)}
              className="text-sm font-semibold text-rose-deep"
            >
              ◉ {peek ? learn.memory.hide : learn.memory.peek}
            </button>
          )}
          <p className="text-[11px] text-ink-soft">
            {learn.credits}
            {translator &&
              ` · ${fill(learn.translationBy, { name: translator })}`}
          </p>
        </div>
      </div>

      {/* El mando: una nota de ayuda, los cuatro botones y la vista */}
      <div className="grid shrink-0 grid-cols-1 items-center gap-3 rounded-3xl bg-surface/85 p-3 shadow-sm backdrop-blur lg:grid-cols-[1fr_auto_1fr] lg:gap-5">
        <p className="order-2 text-center text-xs text-ink-soft lg:order-none lg:text-start">
          {t.hint}
        </p>

        <div className="order-1 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:order-none">
          {RATINGS.map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() => choose(rating)}
              disabled={saving || !plan}
              className={`rounded-2xl border-[1.5px] px-3 py-2.5 text-center disabled:opacity-60 sm:w-36 ${BUTTON[rating]}`}
            >
              <span className="block font-semibold">
                {t.ratings[rating].label}
              </span>
              <span className="block text-[11px] opacity-80">
                {t.ratings[rating].then}
              </span>
            </button>
          ))}
        </div>

        <div className="order-3 flex justify-center lg:order-none lg:justify-end">
          <div
            className="inline-flex rounded-full bg-rose-soft/60 p-1"
            role="radiogroup"
            aria-label={learn.view}
          >
            {(["arabic", "latin", "translation"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={view === value}
                onClick={() => setView(value)}
                className={`rounded-full px-3 py-1 text-xs font-semibold sm:text-sm ${
                  view === value
                    ? "bg-surface text-rose-deep shadow-sm"
                    : "text-ink-soft"
                }`}
              >
                {learn.views[value]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}