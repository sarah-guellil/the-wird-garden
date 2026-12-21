import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { AyaFull } from "@/components/characters/AyaFull";
import { SeedIcon } from "@/components/garden/SeedIcon";
import type { Rating } from "@/lib/evaluation";

// Al terminar de evaluar una sura, Aya te dice cómo ha ido: las semillas que te da Yasmin
// si te la sabías, o que se memoriza sin prisa si no. Desde aquí se sigue o se va a la
// boutique; lo evaluado ya está guardado.
// En ordenador Aya sale de cuerpo entero a la izquierda; en el móvil, solo la cara.

type Props = {
  t: Dictionary["evaluate"];
  locale: Locale;
  surah: string; // "Al-Mulk"
  rating: Rating; // cómo ha salido la sura (si tiene varias partes, la peor)
  seeds: number; // las ganadas con esta sura (0 si no te la sabías)
  balance: number; // las semillas que tienes para gastar
  total: number; // partes de la evaluación
  left: number; // partes que quedan
  nextHref: string;
};

const CHIP: Record<Rating, string> = {
  fluent: "bg-[#eaf1e8] text-[#48653f]",
  unsure: "bg-[#f6e8c8] text-[#6e4d1a]",
  forgotten: "bg-[#f6e8c8] text-[#6e4d1a]",
  unknown: "bg-[#efe6e0] text-[#6b5560]",
};

const MAX_ICONS = 5;

// Sustituye {clave} por su valor y elige singular/plural si el texto tiene "|"
const fill = (text: string, vars: Record<string, string | number>) => {
  const [one, many = one] = text.split("|");
  return (vars.n === 1 ? one : many).replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""));
};

export function SurahDone({ t, locale, surah, rating, seeds, balance, total, left, nextHref }: Props) {
  const { done } = t;
  const won = seeds > 0;
  const say = won
    ? fill(done.say, { n: seeds, surah })
    : rating === "forgotten"
      ? done.forgotten
      : done.unknown;
  const talkingMs = Math.min(say.length * 30, 2500);

  return (
    <div className="sky-fade-in mx-auto flex w-full max-w-5xl flex-1 items-center justify-center gap-10 px-4 py-4 sm:px-6 lg:min-h-0 lg:overflow-y-auto">
      {/* Aya de cuerpo entero, de pie en el césped */}
      <div className="hidden shrink-0 self-end pb-6 md:block [&_svg]:h-[min(540px,66svh)] [&_svg]:w-auto">
        <AyaFull height={540} talkingMs={talkingMs} />
      </div>

      <div className="w-full max-w-md">
        <p className="mx-auto mb-3 w-fit rounded-full bg-surface/85 px-4 py-1.5 text-sm text-ink-soft shadow-sm backdrop-blur">
          {fill(t.count, { n: total - left, total })}
        </p>
        <div className="rounded-[2rem] bg-surface/90 p-5 text-center shadow-lg backdrop-blur">
          {/* Lo que dice Aya */}
          <div className="flex items-center gap-3">
            <span className="shrink-0 overflow-hidden rounded-full bg-[#e8efe6] md:hidden">
              <AyaFull face height={46} talkingMs={talkingMs} />
            </span>
            <h1
              role="status"
              className="relative flex-1 rounded-3xl rounded-tl-md bg-rose-soft px-4 py-3 text-start font-display text-xl leading-snug md:rounded-tl-3xl md:text-center md:text-2xl"
            >
              {/* En ordenador, el pico que señala a Aya */}
              <span
                aria-hidden="true"
                className="absolute top-1/2 -left-1.5 hidden h-4 w-4 -translate-y-1/2 rotate-45 bg-rose-soft md:block"
              />
              {say}
            </h1>
          </div>

          {/* Las semillas. Los colores son fijos: es una etiqueta de papel */}
          <div className="mt-4 rounded-3xl border-[1.5px] border-[#efdcb8] bg-[#fbf3e6] px-4 py-5 text-[#3d2b33]">
            <div className="flex justify-center gap-3" aria-hidden="true">
              {won ? (
                Array.from({ length: Math.min(seeds, MAX_ICONS) }, (_, i) => <SeedIcon key={i} size={24} />)
              ) : (
                <svg viewBox="-9 -10 18 20" width="25" height="28">
                  <path
                    d="M0 -8C5.5 -4 6.5 3 0 8C-6.5 3 -5.5 -4 0 -8Z"
                    transform="rotate(-18)"
                    fill="none"
                    stroke="#c9a06a"
                    strokeWidth="1.2"
                    strokeDasharray="2 1.6"
                  />
                </svg>
              )}
            </div>
            <p className={`mt-2 font-display leading-tight ${won ? "text-4xl" : "text-3xl"}`}>
              {won ? fill(done.seeds, { n: seeds }) : done.noSeeds}
            </p>
            <p className="mt-1.5 text-sm text-balance text-[#7a6670]">
              {won ? done.why : rating === "forgotten" ? done.laterForgotten : done.laterUnknown}
            </p>
            <p className={`mx-auto mt-3 w-fit rounded-full px-3.5 py-1 text-sm ${CHIP[rating]}`}>
              {surah} · {t.ratings[rating].label}
            </p>
          </div>

          <p className="mt-4">{fill(done.balance, { n: balance })}</p>
          <div className="mt-3 flex flex-col gap-2.5">
            <Link
              href={nextHref}
              className="rounded-2xl bg-rose-deep px-6 py-3 font-semibold text-surface shadow-md shadow-rose-deep/25"
            >
              {left > 0 ? fill(done.next, { n: left }) : done.finish}
            </Link>
            <Link
              href={`/${locale}/garden/shop`}
              className="rounded-2xl border-2 border-rose-deep bg-surface px-6 py-2.5 font-semibold text-rose-deep"
            >
              {done.shop}
            </Link>
          </div>
          {left > 0 && <p className="mt-3 text-[13px] text-ink-soft">{done.saved}</p>}
        </div>
      </div>
    </div>
  );
}
