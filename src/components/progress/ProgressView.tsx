"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { PLAN_STORAGE_KEY, parsePlan } from "@/lib/plan";
import {
  juzFractions,
  nextAyah,
  parseProgress,
  PROGRESS_STORAGE_KEY,
} from "@/lib/progress";
import {
  FLOWER_STORAGE_KEY,
  knownAyahs,
  PALETTES,
  parseFlower,
  petalColors,
  surahStates,
  type FlowerColor,
  type FlowerSettings,
  type PetalState,
} from "@/lib/flower";
import { ARABIC_NAMES, SURAHS } from "@/lib/surahs";
import { EVALUATION_STORAGE_KEY, parseEvaluation } from "@/lib/evaluation";
import { parseReview, REVIEW_STORAGE_KEY, unsureSurahs } from "@/lib/review";
import { saveStored, useStored } from "@/lib/useStored";
import { QuranFlower } from "./QuranFlower";
import { JuzGarland } from "./JuzGarland";

// Progreso: la flor del Corán y, al lado, cuántas suras sabes, qué estás memorizando
// y la sura que hayas tocado. Debajo de la flor, la leyenda y los ajustes (color y nombres).

type Props = { t: Dictionary["progress"]; locale: Locale };

const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""));

// ¿Estamos ya en el navegador? (en el servidor no hay localStorage)
const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

// Total de aleyas del Corán
const TOTAL_AYAHS = SURAHS.reduce((sum, s) => sum + s.ayahs, 0);

// El cuadradito de color de la leyenda
function Swatch({ state, color }: { state: PetalState; color: FlowerColor }) {
  const c = petalColors(state, color);
  return (
    <span
      className="inline-block h-3.5 w-3.5 rounded-[4px] border-[1.5px]"
      style={{ background: c.fill, borderColor: c.stroke }}
    />
  );
}

export function ProgressView({ t, locale }: Props) {
  const hydrated = useHydrated();
  const planSaved = useStored(PLAN_STORAGE_KEY);
  const progressSaved = useStored(PROGRESS_STORAGE_KEY);
  const flowerSaved = useStored(FLOWER_STORAGE_KEY);
  const evaluationSaved = useStored(EVALUATION_STORAGE_KEY);
  const reviewSaved = useStored(REVIEW_STORAGE_KEY);
  const plan = useMemo(() => parsePlan(planSaved), [planSaved]);
  const progress = useMemo(() => parseProgress(progressSaved), [progressSaved]);
  const settings = parseFlower(flowerSaved);
  const [selected, setSelected] = useState<number | null>(null);

  // El estado de cada sura (se recalcula solo si cambia el plan, el progreso o las notas)
  const states = useMemo(
    () =>
      plan
        ? surahStates(plan, progress, unsureSurahs(parseReview(reviewSaved), parseEvaluation(evaluationSaved)))
        : [],
    [plan, progress, reviewSaved, evaluationSaved],
  );

  // Cuánto sabes de cada juz'
  const juz = useMemo(
    () => (plan ? juzFractions(plan, progress) : []),
    [plan, progress],
  );

  if (!hydrated) {
    return <div className="flex-1" />;
  }

  if (!plan) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="max-w-md rounded-3xl bg-surface/85 p-8 text-center shadow-sm backdrop-blur">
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

  const save = (changes: Partial<FlowerSettings>) =>
    saveStored(FLOWER_STORAGE_KEY, { ...settings, ...changes });

  // Los números de la derecha
  const knownCount = states.filter((s) => s === "known" || s === "doubt").length;
  const knownTotal = SURAHS.reduce(
    (sum, s) => sum + knownAyahs(plan, progress, s.number),
    0,
  );
  const percent = Math.floor((knownTotal / TOTAL_AYAHS) * 100);
  const next = nextAyah(plan, progress);
  const [nextSurah, nextNumber] = next ? next.split(":").map(Number) : [0, 0];

  // La sura que has tocado
  const picked = selected ? SURAHS[selected - 1] : null;
  const pickedState = selected ? states[selected - 1] : null;

  const card = "rounded-2xl bg-surface/85 p-4 shadow-sm backdrop-blur";

  return (
    <div className="flex flex-1 flex-col lg:min-h-0 lg:overflow-y-auto">
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 pb-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-y-3">
        {/* El título: en el móvil va arriba del todo; en el ordenador, a la derecha */}
        <div className="rounded-2xl bg-surface/85 px-4 py-3 shadow-sm backdrop-blur lg:col-start-2">
          <p className="text-sm font-semibold text-ink-soft">{t.eyebrow}</p>
          <h1 className="font-display text-3xl leading-tight">{t.title}</h1>
        </div>

        {/* La flor, con la leyenda debajo (en el ordenador, a la izquierda y ocupando las dos filas) */}
        <div className="flex flex-col items-center gap-3 rounded-[2rem] bg-surface/80 p-4 shadow-sm backdrop-blur lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <div className="w-full max-w-[640px]">
            <QuranFlower
              states={states}
              settings={settings}
              selected={selected}
              onSelect={(n) => setSelected(n === selected ? null : n)}
              label={t.flowerLabel}
            />
          </div>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-semibold text-ink-soft">
            {(["known", "doubt", "current", "todo"] as const).map((state) => (
              <span key={state} className="inline-flex items-center gap-1.5">
                <Swatch state={state} color={settings.color} />
                {t.states[state]}
              </span>
            ))}
          </div>
          <JuzGarland
            fractions={juz}
            color={settings.color}
            title={t.garland}
            label={(n, percent) => fill(t.juzLabel, { n, percent })}
          />
        </div>

        {/* Los datos y los ajustes */}
        <div className="flex flex-col gap-3 lg:col-start-2">
          {/* La sura que has tocado (o una pista para que toques una) */}
          {picked && pickedState ? (
            <div className={`${card} ring-2 ring-rose`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-2xl leading-tight">
                    {picked.name}
                  </p>
                  <p className="text-xs text-ink-soft">
                    {fill(t.surahInfo, {
                      n: picked.number,
                      page: picked.startPage,
                    })}
                  </p>
                </div>
                <p dir="rtl" className="font-display text-3xl leading-none">
                  {ARABIC_NAMES[picked.number - 1]}
                </p>
              </div>
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-xs font-semibold">
                <Swatch state={pickedState} color={settings.color} />
                {t.states[pickedState]}
              </p>
              <p className="mt-2 text-sm text-ink-soft">
                {fill(t.ayahs, {
                  known: knownAyahs(plan, progress, picked.number),
                  total: picked.ayahs,
                })}
              </p>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="mt-2 text-sm font-semibold text-rose-deep"
              >
                {t.close}
              </button>
            </div>
          ) : (
            <p className={`${card} text-sm text-ink-soft`}>{t.hint}</p>
          )}

          <div className={card}>
            <p className="text-sm font-semibold text-ink-soft">{t.known}</p>
            <p className="mt-1">
              <span className="font-display text-4xl">{knownCount}</span>{" "}
              <span className="font-display text-lg text-ink-soft">{t.of}</span>
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-rose-soft">
              <div
                className="h-full rounded-full bg-rose"
                style={{ width: `${(knownCount / 114) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-ink-soft">
              {fill(t.percent, { n: percent })}
            </p>
          </div>

          <div className={card}>
            <p className="text-sm font-semibold text-ink-soft">{t.current}</p>
            {next ? (
              <>
                <p className="mt-1 text-lg font-semibold">
                  {SURAHS[nextSurah - 1].name}
                </p>
                <p className="text-xs text-ink-soft">
                  {fill(t.currentDetail, {
                    ayah: nextNumber,
                    total: SURAHS[nextSurah - 1].ayahs,
                  })}
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm">{t.allDone}</p>
            )}
          </div>

          {/* Ajustes de la flor: su color y cómo salen los nombres */}
          <div className={card}>
            <p className="text-sm font-semibold text-ink-soft">{t.color}</p>
            <div
              className="mt-2 flex gap-2"
              role="radiogroup"
              aria-label={t.color}
            >
              {(Object.keys(PALETTES) as FlowerColor[]).map((color) => (
                <button
                  key={color}
                  type="button"
                  role="radio"
                  aria-checked={settings.color === color}
                  aria-label={t.colors[color]}
                  title={t.colors[color]}
                  onClick={() => save({ color })}
                  className={`h-8 w-8 rounded-full border-2 ${
                    settings.color === color
                      ? "border-ink"
                      : "border-transparent"
                  }`}
                  style={{ background: PALETTES[color].fill }}
                />
              ))}
            </div>
            <p className="mt-4 text-sm font-semibold text-ink-soft">
              {t.names}
            </p>
            <div
              className="mt-2 inline-flex rounded-full bg-rose-soft/60 p-1"
              role="radiogroup"
              aria-label={t.names}
            >
              {(["latin", "arabic"] as const).map((names) => (
                <button
                  key={names}
                  type="button"
                  role="radio"
                  aria-checked={settings.names === names}
                  onClick={() => save({ names })}
                  className={`rounded-full px-3 py-1 text-sm font-semibold ${
                    settings.names === names
                      ? "bg-surface text-rose-deep shadow-sm"
                      : "text-ink-soft"
                  }`}
                >
                  {t[names]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}