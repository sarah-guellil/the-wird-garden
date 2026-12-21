"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Yasmin } from "@/components/characters/Yasmin";
import { FlowerPacket } from "@/components/garden/FlowerPacket";
import { SeedIcon } from "@/components/garden/SeedIcon";
import type { Dictionary } from "@/i18n/dictionaries";
import {
  CATALOG,
  GARDEN_STORAGE_KEY,
  buy,
  checkBuy,
  countOf,
  parseGarden,
  priceOf,
  seedsLeft,
  ZONES,
  zonePath,
  type ShopItem,
  type Zone,
} from "@/lib/garden";
import { PROGRESS_STORAGE_KEY, parseProgress } from "@/lib/progress";
import { saveStored, useStored } from "@/lib/useStored";

// La boutique de Yasmin: dos estantes de sobres de semillas, el mostrador con
// Yasmin detrás y, en él, lo que has elegido, la pizarra y tus semillas.
// Elegir un sobre no lo compra: primero se ve su precio y luego se pulsa
// "Comprar y plantar", y la planta aparece sola en tu jardín.
// Es un local cerrado, con colores propios que no cambian en modo oscuro.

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

// Cada sobre va un poco ladeado, como puestos a mano
const TILT = [-1.5, 1, -1, 1.5];

const STARTER = CATALOG.slice(0, 4);
const FOR_GARDEN = CATALOG.slice(4);

const rangeOf = (items: typeof CATALOG) => ({
  from: items[0].price,
  to: items[items.length - 1].price,
});

// Velocidad a la que habla Yasmin (ms por letra), como Aya en el cuestionario
const SPEED = 30;

export function Shop({
  t,
  names,
  zones,
  locale,
}: {
  t: Dictionary["shop"];
  names: Dictionary["flowers"];
  zones: Dictionary["myGarden"]["zones"];
  locale: string;
}) {
  const garden = parseGarden(useStored(GARDEN_STORAGE_KEY));
  const progress = parseProgress(useStored(PROGRESS_STORAGE_KEY));
  const hydrated = useHydrated();
  const [selected, setSelected] = useState<ShopItem | null>(null);
  const [bought, setBought] = useState<{ item: ShopItem; zone: Zone } | null>(null);
  // Dónde se planta: la zona que elijas aquí o, si no eliges, la última que visitaste
  const [chosenZone, setChosenZone] = useState<Zone | null>(null);
  const zone = chosenZone ?? garden.zone;
  const counterCard = useRef<HTMLDivElement>(null);

  const seeds = seedsLeft(progress, garden);
  const statusOf = (item: ShopItem) => checkBuy(garden, zone, item, seeds);
  const status = selected ? statusOf(selected) : null;

  // El siguiente sobre que todavía no te llega (el más barato)
  const next = CATALOG.find(({ item, price }) => price > seeds && statusOf(item) !== "full");

  // En el móvil el mostrador queda debajo de los estantes: al elegir un sobre o
  // comprarlo, se baja hasta él para ver el precio y el botón
  useEffect(() => {
    if (!selected && !bought) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    counterCard.current?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }, [selected, bought]);

  function choose(item: ShopItem) {
    setBought(null);
    setSelected((current) => (current === item ? null : item));
  }

  function purchase() {
    if (!selected || status !== "ok") return;
    saveStored(GARDEN_STORAGE_KEY, buy(garden, zone, selected));
    setBought({ item: selected, zone });
    setSelected(null);
  }

  // Lo que dice Yasmin según lo que haces
  const say = bought
    ? t.say.bought
    : status === "poor"
      ? t.say.poor
      : status === "full"
        ? t.say.full
        : t.say.welcome;

  const row = (title: string, items: typeof CATALOG) => (
    <section aria-label={title} className="relative">
      <ul className="flex snap-x gap-3 overflow-x-auto px-5 pt-3 pb-9 md:justify-evenly md:overflow-visible">
        {items.map(({ item, price }, i) => {
          const owned = countOf(garden, item);
          const poor = statusOf(item) === "poor";
          const label = [
            names[item],
            fill(t.seeds, { n: price }),
            owned > 0 ? fill(t.owned, { n: owned }) : "",
          ]
            .filter(Boolean)
            .join(", ");
          return (
            <li key={item} className="shrink-0 snap-start">
              <button
                type="button"
                aria-pressed={selected === item}
                aria-label={label}
                onClick={() => choose(item)}
                style={{ rotate: `${TILT[i % TILT.length]}deg` }}
                className="block cursor-pointer rounded-md outline-offset-4 transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-[#ad5c76] aria-pressed:-translate-y-2 aria-pressed:outline-2 aria-pressed:outline-[#ad5c76]"
              >
                <FlowerPacket
                  kind={item}
                  name={names[item]}
                  label={t.packet}
                  price={price}
                  owned={owned}
                  poor={poor}
                  className="block w-[calc(var(--pk)*0.788)] drop-shadow-[0_2px_2px_rgba(70,40,30,.2)]"
                />
              </button>
            </li>
          );
        })}
      </ul>
      {/* La tabla de madera con el nombre del estante */}
      <div className="absolute inset-x-0 bottom-0 flex h-7 items-center gap-2.5 border-t-2 border-[#ecd2ab] bg-linear-to-b from-[#e1c298] via-[#c39a6b] to-[#b58a5c] px-5 shadow-[0_9px_12px_-5px_rgba(80,50,30,.4)]">
        <h2 className="font-display text-base text-[#fff7ea] [text-shadow:0_1px_1px_rgba(90,55,30,.55)]">
          {title}
        </h2>
        <span className="text-[10.5px] font-bold tracking-wide text-[#f6e6cb] uppercase">
          {fill(t.range, rangeOf(items))}
        </span>
      </div>
    </section>
  );

  const card = "rounded-2xl border-2 border-[#e7d3b8] bg-[#fffaf2] p-4 text-[#3d2b33] shadow-md";
  const chip =
    "flex items-center gap-2 rounded-full bg-[#fffbf8]/95 px-3.5 py-2 text-sm font-bold text-[#7a6670] shadow-md";

  return (
    <>
      {/* El papel pintado de la tienda. Va fuera de lo que se funde al llegar, porque
          eso crea su propia capa y taparía la cabecera */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 bg-[repeating-linear-gradient(90deg,#f8ebe4_0_36px,#f3e1da_36px_72px)]"
      />
      <div
        className={`flex min-h-0 flex-1 flex-col overflow-y-auto [--pk:clamp(104px,18svh,160px)] ${hydrated ? "sky-fade-in" : "opacity-0"}`}
      >
        {/* El toldo con el cartel */}
        <div className="relative shrink-0">
          <svg
            aria-hidden="true"
            className="block h-[70px] w-full drop-shadow-[0_4px_4px_rgba(90,42,56,.28)]"
          >
            <defs>
              <pattern id="shop-awning" width="72" height="70" patternUnits="userSpaceOnUse">
                <path d="M0 0H36V54a18 12 0 0 1-36 0Z" fill="#d98ba0" />
                <path d="M36 0H72V54a18 12 0 0 1-36 0Z" fill="#fff9f6" />
              </pattern>
            </defs>
            <rect width="100%" height="70" fill="url(#shop-awning)" />
          </svg>
          <h1 className="absolute top-2 left-1/2 -translate-x-1/2 rounded-xl border-[3px] border-[#b68e60] bg-[#ead2b0] px-6 py-1 font-display text-2xl whitespace-nowrap text-[#6b4a38] shadow-md md:text-3xl">
            {t.sign}
          </h1>
          {/* Volver y semillas: sobre el toldo en ordenador, debajo en el móvil */}
          <div className="flex items-center justify-between px-4 pt-3 md:absolute md:inset-x-9 md:top-3.5 md:p-0">
            <Link href={zonePath(locale, garden.zone)} className={chip}>
              ← {t.back}
            </Link>
            <p className={chip}>
              <SeedIcon size={14} />
              <span className="text-[#3d2b33]">{fill(t.seeds, { n: seeds })}</span>
            </p>
          </div>
        </div>

        {/* Las estanterías */}
        <div className="relative mx-auto mt-3 w-full max-w-5xl shrink-0 md:mt-0">
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 z-10 w-3 bg-linear-to-r from-[#c59d71] via-[#d9b68c] to-[#b98d5f]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 z-10 w-3 bg-linear-to-r from-[#c59d71] via-[#d9b68c] to-[#b98d5f]"
          />
          <div className="mx-3 bg-linear-to-b from-[#f3e4d3] to-[#ecd8c2] shadow-[inset_0_16px_20px_-14px_rgba(90,55,40,.3)]">
            {row(t.rowStarter, STARTER)}
            {row(t.rowGarden, FOR_GARDEN)}
          </div>
        </div>

        {/* El mostrador, con Yasmin detrás */}
        <div className="relative mt-4 flex flex-1 flex-col">
          <div className="relative z-10 mx-auto -mb-11 flex w-full max-w-5xl items-end justify-center gap-3 px-4">
            <p
              aria-live="polite"
              className="relative z-30 mb-12 max-w-[17rem] rounded-2xl bg-white px-4 py-2.5 font-display text-lg leading-snug text-[#3d2b33] shadow-md after:absolute after:-right-1.5 after:bottom-4 after:h-3 after:w-3 after:rotate-45 after:bg-white after:content-['']"
            >
              {say}
            </p>
            <div className="rounded-full border-4 border-white bg-white shadow-lg">
              <Yasmin key={say} size={96} talkingMs={Math.min(say.length * SPEED, 2500)} />
            </div>
          </div>
          <div className="relative z-20 h-6 shrink-0 border-b-2 border-[#b48a5c] bg-linear-to-b from-[#f2dcba] to-[#dcb98d] shadow-[0_-4px_10px_rgba(80,50,30,.2)]" />
          <div className="flex-1 bg-linear-to-b from-[#cfa87c] to-[#c19a6c] px-4 py-4">
            <div className="mx-auto grid w-full max-w-5xl gap-4 md:grid-cols-[1fr_1.3fr_1fr]">
              {/* Lo que has elegido */}
              <div ref={counterCard} className={`${card} scroll-mb-20`} aria-live="polite">
                <p className="text-xs font-bold text-[#7a6670]">{t.counter}</p>
                {bought ? (
                  <>
                    <p className="mt-1.5 font-display text-xl leading-tight">
                      {fill(t.done, { name: names[bought.item], zone: zones[bought.zone].inline })}
                    </p>
                    <Link
                      href={zonePath(locale, bought.zone)}
                      className="mt-3 block rounded-xl bg-[#ad5c76] px-4 py-2.5 text-center text-sm font-bold text-white shadow"
                    >
                      {fill(t.seeZone, { zone: zones[bought.zone].inline })} →
                    </Link>
                  </>
                ) : selected && status ? (
                  <>
                    <div className="mt-1.5 flex items-center gap-3">
                      <FlowerPacket
                        kind={selected}
                        name={names[selected]}
                        label={t.packet}
                        className="block w-12 shrink-0"
                      />
                      <div>
                        <p className="font-display text-xl leading-tight">{names[selected]}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-[#7a6670]">
                          <SeedIcon size={13} />
                          {fill(t.seeds, { n: priceOf(selected) })}
                        </p>
                      </div>
                    </div>
                    {/* Dónde plantarlo */}
                    <div className="mt-3">
                      <p className="text-xs font-bold text-[#7a6670]">{t.plantIn}</p>
                      <div
                        role="radiogroup"
                        aria-label={t.plantIn}
                        className="mt-1 flex flex-wrap gap-1 rounded-xl bg-[#f3e6d6] p-1"
                      >
                        {ZONES.map((option) => (
                          <button
                            key={option}
                            type="button"
                            role="radio"
                            aria-checked={zone === option}
                            onClick={() => setChosenZone(option)}
                            className={`flex-1 cursor-pointer rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap ${
                              zone === option ? "bg-white text-[#ad5c76] shadow-sm" : "text-[#7a6670]"
                            }`}
                          >
                            {zones[option].name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={purchase}
                      disabled={status !== "ok"}
                      className="mt-2 w-full cursor-pointer rounded-xl bg-[#ad5c76] px-4 py-2.5 text-sm font-bold text-white shadow disabled:cursor-not-allowed disabled:bg-[#e4d9d2] disabled:text-[#7a6670] disabled:shadow-none"
                    >
                      {status === "ok"
                        ? t.buy
                        : status === "poor"
                          ? fill(t.poor, { n: priceOf(selected) - seeds })
                          : t.fullItem}
                    </button>
                  </>
                ) : (
                  <p className="mt-1.5 text-sm leading-relaxed text-[#7a6670]">{t.pick}</p>
                )}
              </div>

              {/* La pizarra */}
              <div className="rounded-xl border-[6px] border-[#b88f60] bg-[#3f4b46] px-5 py-3 text-[#f5f1e6] shadow-md">
                <h3 className="font-display text-lg">{t.board.title}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[#e6e2d4]">{t.board.text}</p>
              </div>

              {/* Tus semillas (en el móvil ya salen arriba) */}
              <div className={`${card} hidden items-center gap-4 md:flex`}>
                <SeedIcon size={40} />
                <div>
                  <p className="text-xs font-bold text-[#7a6670]">{t.balance}</p>
                  <p className="font-display text-3xl leading-none">
                    {fill(t.seeds, { n: seeds })}
                  </p>
                  <p className="mt-1 text-[13px] text-[#7a6670]">
                    {next
                      ? fill(t.nextGoal, { n: next.price - seeds, name: names[next.item] })
                      : t.allGood}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
