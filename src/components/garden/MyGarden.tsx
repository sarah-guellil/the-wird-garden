"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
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
  visit,
  zonePath,
  type Zone,
} from "@/lib/garden";
import { PROGRESS_STORAGE_KEY, parseProgress } from "@/lib/progress";
import { saveStored, useStored } from "@/lib/useStored";

// Mi jardín: lo que has plantado en una zona, sobre el paisaje de la hora que es.
// Arriba, cuántas flores tienes y cuántas semillas te quedan; a los lados, flechas
// a las zonas vecinas. En el prado, abajo a la derecha, el puesto de Yasmin.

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

// Qué zona hay a cada lado. Prado ↔ patio (el patio queda a la derecha).
const NEIGHBOURS: Record<Zone, { left?: Zone; right?: Zone }> = {
  meadow: { right: "courtyard" },
  courtyard: { left: "meadow" },
};

type Props = { t: Dictionary["myGarden"]; locale: string; zone?: Zone };

export function MyGarden({ t, locale, zone = "meadow" }: Props) {
  const saved = useStored(GARDEN_STORAGE_KEY);
  const garden = parseGarden(saved);
  const progress = parseProgress(useStored(PROGRESS_STORAGE_KEY));
  const hydrated = useHydrated();

  // Se apunta la zona visitada: ahí se planta por defecto lo que compres
  const lastZone = garden.zone;
  useEffect(() => {
    if (hydrated && lastZone !== zone) saveStored(GARDEN_STORAGE_KEY, visit(parseGarden(saved), zone));
  }, [hydrated, lastZone, zone, saved]);

  const seeds = seedsLeft(progress, garden);
  const total = garden.beds[zone].length;
  const empty = total === 0;
  const full = flowersIn(garden, zone) >= MAX_FLOWERS;
  const shop = `/${locale}/garden/shop`;
  const texts = t.zones[zone];
  const { left, right } = NEIGHBOURS[zone];

  const arrow = (to: Zone, side: "left" | "right") => (
    <Link
      href={zonePath(locale, to)}
      aria-label={fill(t.goTo, { name: t.zones[to].inline })}
      className={`pointer-events-auto fixed top-1/2 z-10 flex -translate-y-1/2 items-center gap-2 rounded-full bg-surface/85 py-2.5 text-sm font-semibold text-rose-deep shadow-sm backdrop-blur transition hover:bg-surface ${
        side === "left" ? "left-2 flex-row pr-4 pl-3 sm:left-4" : "right-2 flex-row-reverse pr-3 pl-4 sm:right-4"
      } ${hydrated ? "sky-fade-in" : "invisible"}`}
    >
      <span aria-hidden="true" className="text-lg leading-none">
        {side === "left" ? "‹" : "›"}
      </span>
      <span className="hidden sm:inline">{t.zones[to].name}</span>
    </Link>
  );

  return (
    <>
      <GardenField garden={garden} zone={zone} locale={locale} stall={t.stall} />

      <div
        className={`pointer-events-none relative z-10 mx-auto flex w-full max-w-6xl items-start justify-between gap-3 px-4 pt-3 sm:px-6 ${hydrated ? "sky-fade-in" : "invisible"}`}
      >
        <section className="pointer-events-auto min-w-0 flex-1 rounded-3xl bg-surface/85 p-4 shadow-sm backdrop-blur sm:max-w-sm sm:flex-none sm:p-5">
          {zone !== "meadow" && (
            <p className="text-xs font-bold tracking-wide text-rose-deep uppercase">{texts.name}</p>
          )}
          <h1 className="font-display text-2xl leading-tight sm:text-3xl">
            {empty ? texts.titleEmpty : texts.title}
          </h1>
          {empty ? (
            <>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{texts.textEmpty}</p>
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
              {fill(t.species, { n: speciesIn(garden, zone) })}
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

      {left && arrow(left, "left")}
      {right && arrow(right, "right")}
    </>
  );
}
