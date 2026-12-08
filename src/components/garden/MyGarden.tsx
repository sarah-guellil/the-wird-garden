"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { GardenField } from "@/components/garden/GardenField";
import { SeedIcon } from "@/components/garden/SeedIcon";
import type { Dictionary } from "@/i18n/dictionaries";
import {
  GARDEN_STORAGE_KEY,
  MAX_FLOWERS,
  flowersIn,
  parseGarden,
  seedsLeft,
  speciesIn,
} from "@/lib/garden";
import { PROGRESS_STORAGE_KEY, parseProgress } from "@/lib/progress";
import { useStored } from "@/lib/useStored";

// Mi jardín: lo que has plantado, sobre el paisaje de la hora que es. Arriba,
// cuántas flores tienes y cuántas semillas te quedan; abajo a la derecha, el
// puesto de Yasmin, que lleva a la boutique.

// Sustituye {clave} por su valor y elige singular/plural si el texto tiene "|"
function fill(text: string, vars: Record<string, string | number> = {}) {
  const [one, many = one] = text.split("|");
  const chosen = vars.n === 1 ? one : many;
  return chosen.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""));
}

// Lo guardado solo se conoce en el navegador: hasta entonces no se pinta nada,
// para no enseñar un jardín vacío un instante y que luego cambie.
const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

export function MyGarden({ t, locale }: { t: Dictionary["myGarden"]; locale: string }) {
  const garden = parseGarden(useStored(GARDEN_STORAGE_KEY));
  const progress = parseProgress(useStored(PROGRESS_STORAGE_KEY));
  const hydrated = useHydrated();

  const seeds = seedsLeft(progress, garden);
  const total = garden.planted.length;
  const empty = total === 0;
  const full = flowersIn(garden) >= MAX_FLOWERS;
  const shop = `/${locale}/garden/shop`;

  return (
    <>
      <GardenField garden={garden} locale={locale} stall={t.stall} />

      <div
        className={`pointer-events-none relative z-10 mx-auto flex w-full max-w-6xl items-start justify-between gap-3 px-4 pt-3 sm:px-6 ${hydrated ? "sky-fade-in" : "invisible"}`}
      >
        <section className="pointer-events-auto min-w-0 flex-1 rounded-3xl bg-surface/85 p-4 shadow-sm backdrop-blur sm:max-w-sm sm:flex-none sm:p-5">
          <h1 className="font-display text-2xl leading-tight sm:text-3xl">
            {empty ? t.titleEmpty : t.title}
          </h1>
          {empty ? (
            <>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t.textEmpty}</p>
              <Link
                href={shop}
                className="mt-3 inline-block rounded-2xl bg-rose-deep px-5 py-2.5 text-sm font-semibold text-surface"
              >
                {t.toShop} →
              </Link>
            </>
          ) : (
            <p className="mt-1.5 text-sm text-ink-soft">
              <span className="font-semibold text-rose-deep">{fill(t.flowers, { n: total })}</span>
              {" · "}
              {fill(t.species, { n: speciesIn(garden) })}
              {full && ` · ${t.full}`}
            </p>
          )}
        </section>

        {/* Las semillas que te quedan; al pulsar, a la boutique */}
        <Link
          href={shop}
          className="pointer-events-auto flex shrink-0 items-center gap-2 rounded-full bg-surface/85 px-4 py-2.5 text-sm font-semibold shadow-sm backdrop-blur"
        >
          <SeedIcon size={16} />
          <span>{fill(t.seeds, { n: seeds })}</span>
          <span className="hidden text-rose-deep sm:inline">· {t.toShop} →</span>
        </Link>
      </div>
    </>
  );
}
