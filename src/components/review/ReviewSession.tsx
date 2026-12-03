"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import type { Ayah } from "@/lib/quran";
import { PLAN_STORAGE_KEY, parsePlan } from "@/lib/plan";
import { dayKey, parseProgress, PROGRESS_STORAGE_KEY } from "@/lib/progress";
import { EVALUATION_STORAGE_KEY, parseEvaluation } from "@/lib/evaluation";
import { pageOf } from "@/lib/pages";
import {
  parseReview,
  rateUnit,
  returnsIn,
  REVIEW_RATINGS,
  REVIEW_STORAGE_KEY,
  reviewToday,
  reviewUnits,
  unitUrl,
  type ReviewRating,
} from "@/lib/review";
import { SURAHS } from "@/lib/surahs";
import { saveStored, useStored } from "@/lib/useStored";
import { AyaFull } from "@/components/characters/AyaFull";
import { AyahMarker } from "@/components/learn/AyahMarker";

// Pantalla de repasar un trozo (un bloque reciente o una página antigua).
// La misma interfaz fija que memorizar: el texto va oculto, se recita de memoria y
// abajo se dice cómo ha ido. Al elegir la nota se guarda y se pasa al siguiente trozo.

type Props = {
  t: Dictionary["review"];
  learn: Dictionary["learn"];
  locale: Locale;
  unitId: string;
  ayahs: Ayah[];
  translator: string | null;
};

type View = "arabic" | "latin" | "translation";

// Sustituye {clave} por su valor y elige singular/plural si el texto tiene "|"
function fill(text: string, vars: Record<string, string | number> = {}) {
  const [one, many = one] = text.split("|");
  const chosen = vars.n === 1 ? one : many;
  return chosen.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""));
}

const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

// Estilo de cada botón de nota
const BUTTON: Record<ReviewRating, string> = {
  forgot: "border-border bg-surface text-rose-deep",
  unsure: "border-[#d6ad5c] bg-[#fbf0da] text-[#6e4d1a]",
  fluent: "border-rose-deep bg-rose-deep text-surface",
};

// "An-Naba 1–30" o "An-Naba 31–40 · An-Nazi'at 1–15"
function describe(ayahs: Ayah[]) {
  const groups = new Map<number, number[]>();
  ayahs.forEach((a) => groups.set(a.surah, [...(groups.get(a.surah) ?? []), a.number]));
  return [...groups]
    .map(([n, list]) => {
      const from = list[0];
      const to = list.at(-1)!;
      return `${SURAHS[n - 1].name} ${from === to ? from : `${from}–${to}`}`;
    })
    .join(" · ");
}

export function ReviewSession({ t, learn, locale, unitId, ayahs, translator }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const plan = parsePlan(useStored(PLAN_STORAGE_KEY));
  const progress = parseProgress(useStored(PROGRESS_STORAGE_KEY));
  const evaluation = parseEvaluation(useStored(EVALUATION_STORAGE_KEY));
  const review = parseReview(useStored(REVIEW_STORAGE_KEY));
  const [peek, setPeek] = useState(false);
  const [view, setView] = useState<View>("arabic");
  const [saving, setSaving] = useState(false);

  // El trozo, buscado entre todo lo que sabes (si ya no existe, de vuelta a /review)
  const now = new Date();
  const units = plan ? reviewUnits(plan, progress, review, dayKey(now)) : null;
  const unit = units ? [...units.recent, ...units.old].find((u) => u.id === unitId) : undefined;
  const lost = hydrated && !saving && (!plan || !unit);

  useEffect(() => {
    if (lost) router.replace(`/${locale}/review`);
  }, [lost, locale, router]);

  if (!hydrated || !plan || !unit || !units) {
    return <p className="flex flex-1 items-center justify-center py-20 text-ink-soft">{learn.loading}</p>;
  }

  const today = reviewToday(plan, progress, evaluation, review, now);
  const oldPages = units.old.length;
  // Solo las aleyas del trozo (en una página puede haber alguna que no sabes)
  const shown = ayahs.filter((a) => unit.keys.includes(a.key));
  const memorizedOn = unit.kind === "recent" && unit.id.startsWith("r-") ? unit.id.slice(2, 12) : null;

  // Al elegir la nota: se guarda y se pasa al siguiente trozo (o al final)
  function choose(rating: ReviewRating) {
    if (!plan || !unit || saving) return;
    setSaving(true);
    const next = rateUnit(review, unit, rating, now, oldPages);
    saveStored(REVIEW_STORAGE_KEY, next);
    // Repasar también cuenta para la racha
    const day = dayKey(now);
    if (!progress.days.includes(day)) saveStored(PROGRESS_STORAGE_KEY, { ...progress, days: [...progress.days, day] });
    const after = reviewToday(plan, progress, evaluation, next, now);
    router.push(unitUrl(locale, after.recent[0] ?? after.old[0]));
  }

  const hide = !peek && view !== "translation";
  const isArabic = view === "arabic";
  const textOf = (a: Ayah) =>
    view === "arabic" ? a.words.map((w) => w.text).join(" ") : view === "latin" ? a.transliteration : a.translation;

  // Lo que dice cada botón: cuándo vuelve el trozo
  const then = (rating: ReviewRating) =>
    unit.kind === "recent"
      ? rating === "forgot"
        ? t.ratings.forgot.recent
        : t.ratings[rating].recent
      : fill(t.ratings[rating].old, { n: returnsIn(rating, oldPages) });

  const chip = (on: boolean) =>
    `rounded-full border-[1.5px] px-3 py-1 text-xs font-semibold ${
      on ? "border-rose-deep bg-[#fdf3f6] text-rose-deep" : "border-border bg-surface text-ink-soft"
    }`;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-3 px-4 pb-4 sm:px-6 lg:min-h-0 lg:overflow-y-auto">
      {/* Cabecera: qué trozo es y, a la derecha, Aya */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink-soft sm:text-sm">
            {memorizedOn
              ? fill(t.recentInfo, {
                  date: new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(
                    new Date(`${memorizedOn}T12:00`),
                  ),
                })
              : unit.kind === "recent"
                ? fill(t.dailyInfo, { page: pageOf(unit.keys[0]) })
                : fill(t.oldInfo, { page: pageOf(unit.keys[0]) })}
          </p>
          <h1 className="truncate font-display text-2xl leading-tight sm:text-3xl">{describe(shown)}</h1>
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
      <p className="-mt-1 font-display text-base text-ink-soft sm:hidden">{peek ? t.bubblePeek : t.bubble}</p>

      {/* El recuadro, con el texto oculto */}
      <div className="relative flex min-h-[45svh] flex-1 flex-col rounded-3xl border-[1.5px] border-[#ECDCC4] bg-[#FFFDF8] shadow-[inset_0_0_0_7px_#FBF5EA] lg:min-h-[260px]">
        {/* Lo que queda hoy: reciente y antiguo (el trozo actual cuenta) */}
        <div className="flex flex-wrap justify-center gap-2 px-4 pt-4">
          <span className={chip(unit.kind === "recent")}>{fill(t.recentLeft, { n: today.recent.length })}</span>
          <span className={chip(unit.kind === "old")}>{fill(t.oldLeft, { n: today.old.length })}</span>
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
            {shown.map((a) => (
              <span key={a.key}>
                {textOf(a)}
                <AyahMarker number={a.number} />{" "}
              </span>
            ))}
          </p>
        </div>

        <div className="flex flex-col items-center gap-1 px-4 pb-3">
          {view !== "translation" && (
            <button type="button" onClick={() => setPeek(!peek)} className="text-sm font-semibold text-rose-deep">
              ◉ {peek ? learn.memory.hide : learn.memory.peek}
            </button>
          )}
          <p className="text-[11px] text-ink-soft">
            {learn.credits}
            {translator && ` · ${fill(learn.translationBy, { name: translator })}`}
          </p>
        </div>
      </div>

      {/* El mando: una nota de ayuda, los tres botones y la vista */}
      <div className="grid shrink-0 grid-cols-1 items-center gap-3 lg:grid-cols-[1fr_auto_1fr] lg:gap-5">
        <p className="order-2 text-center text-xs text-ink-soft lg:order-none lg:text-start">{t.hint}</p>

        <div className="order-1 grid grid-cols-3 gap-2 lg:order-none">
          {REVIEW_RATINGS.map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() => choose(rating)}
              disabled={saving}
              className={`rounded-2xl border-[1.5px] px-3 py-2.5 text-center disabled:opacity-60 sm:w-40 ${BUTTON[rating]}`}
            >
              <span className="block font-semibold">{t.ratings[rating].label}</span>
              <span className="block text-[11px] opacity-80">{then(rating)}</span>
            </button>
          ))}
        </div>

        <div className="order-3 flex justify-center lg:order-none lg:justify-end">
          <div className="inline-flex rounded-full bg-rose-soft/60 p-1" role="radiogroup" aria-label={learn.view}>
            {(["arabic", "latin", "translation"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={view === value}
                onClick={() => setView(value)}
                className={`rounded-full px-3 py-1 text-xs font-semibold sm:text-sm ${
                  view === value ? "bg-surface text-rose-deep shadow-sm" : "text-ink-soft"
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