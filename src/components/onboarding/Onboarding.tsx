"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import {
  estimateFinishDate,
  fixGoal,
  isGoalDone,
  minutesPerDay,
  needsDirection,
  PER_DAY_OPTIONS,
  PLAN_STORAGE_KEY,
  type DaysPerWeek,
  type Direction,
  type Goal,
  type Method,
  type Plan,
} from "@/lib/plan";
import { parseProgress, PROGRESS_STORAGE_KEY } from "@/lib/progress";
import { saveStored, useStored } from "@/lib/useStored";
import { countAyahs, JUZ_AMMA, JUZ_TABARAK, range, SURAHS } from "@/lib/surahs";
import { Aya } from "@/components/characters/Aya";
import { AyaFull } from "@/components/characters/AyaFull";
import { Yasmin } from "@/components/characters/Yasmin";
import { FlowerPacket } from "@/components/garden/FlowerPacket";
import { OnboardingScene } from "./OnboardingScene";
import { Typewriter } from "./Typewriter";

type T = Dictionary["onboarding"];

// Milisegundos entre cada letra cuando habla Aya
const SPEED = 30;

// Las cuatro pantallas: nombre, suras que ya sabe, plan y resumen
const STEPS = 4;
const WELCOME = 0;
const SURAHS_STEP = 1;
const PLAN_STEP = 2;
const SUMMARY = 3;

// Cuánto ha florecido el jardín de fondo en cada pantalla (de 0 a 1)
const GARDEN_PROGRESS = [0.12, 0.3, 0.62, 1];

// Sustituye {clave} por su valor: fill("Paso {n}", { n: 2 }) → "Paso 2"
const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""));

// "{n} tercio|{n} tercios" → singular si n es 1, plural si no
const plural = (text: string, n: number, vars: Record<string, string | number> = {}) => {
  const [one, many = one] = text.split("|");
  return fill(n === 1 ? one : many, { n, ...vars });
};

// Valores por defecto: Juz' Amma, un tercio al día, todos los días. Los días y el
// modo ya no se preguntan por separado, y el repaso de lo que ya sabe va incluido.
const initialPlan: Plan = {
  name: "",
  knownSurahs: [],
  reviewKnown: true,
  goal: "amma",
  juz: 30,
  direction: "end",
  method: "third",
  perDay: 1,
  days: 7,
  mode: "guided",
};

// ---------- Piezas pequeñas ----------

// La florecita de la barra de progreso: va abriendo dos pétalos más en cada pantalla
function Bloom({ step }: { step: number }) {
  return (
    <svg viewBox="-16 -16 32 32" className="size-9 shrink-0 lg:size-10" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse
          key={i}
          cy="-8"
          rx="4.4"
          ry="7"
          fill="var(--rose)"
          stroke="var(--rose-deep)"
          strokeWidth=".8"
          transform={`rotate(${i * 45})`}
          opacity={i < step * 2 ? 1 : 0.12}
          style={{ transition: "opacity .5s" }}
        />
      ))}
      <circle r="4" fill="var(--gold)" />
    </svg>
  );
}

// Los tres iconos de los métodos de memorización
function MethodIcon({ method }: { method: Method }) {
  const cls = "h-[52px] w-[70px] lg:h-[clamp(56px,7.8svh,70px)] lg:w-auto";
  if (method === "ayah")
    return (
      <svg viewBox="0 0 96 70" className={cls} aria-hidden="true">
        <g fill="var(--rose-soft)" stroke="var(--rose-deep)" strokeWidth="2">
          {[8, 28, 48].map((y) => (
            <rect key={y} x="8" y={y} width="80" height="14" rx="7" />
          ))}
        </g>
        <g fill="var(--rose-deep)" fontSize="9" fontWeight="700" textAnchor="middle">
          {[1, 2, 3].map((n) => (
            <text key={n} x="22" y={18.5 + (n - 1) * 20}>
              {n}
            </text>
          ))}
        </g>
      </svg>
    );
  if (method === "third")
    return (
      <svg viewBox="0 0 96 70" className={cls} aria-hidden="true">
        <rect x="26" y="2" width="44" height="66" rx="6" fill="#fff9ef" stroke="#c9a77d" strokeWidth="2" />
        <rect x="31" y="8" width="34" height="17" rx="3" fill="var(--rose-soft)" stroke="var(--rose-deep)" strokeWidth="2" />
        <rect x="31" y="27" width="34" height="17" rx="3" fill="#ecdde1" />
        <rect x="31" y="46" width="34" height="17" rx="3" fill="#ecdde1" />
      </svg>
    );
  return (
    <svg viewBox="0 0 96 70" className={cls} aria-hidden="true">
      <rect x="26" y="2" width="44" height="66" rx="6" fill="var(--rose-soft)" stroke="var(--rose-deep)" strokeWidth="2" />
      <path d="M33 16h30M33 24h30M33 32h30M33 40h30M33 48h30M33 56h20" stroke="var(--rose-deep)" strokeWidth="1.6" opacity=".6" />
    </svg>
  );
}

// Un grupo de opciones de una fila, con la elegida resaltada
function Segmented<V extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-0.5 rounded-full bg-border/70 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3 py-1.5 text-[12.5px] font-bold whitespace-nowrap transition-colors lg:px-3.5 lg:text-[13px] ${
            o.value === value ? "bg-surface text-rose-deep shadow-sm" : "text-ink-soft hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// Una línea de la tarjeta: nombre a la izquierda y valor (o controles) a la derecha
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t-[1.5px] border-border py-2 text-sm lg:py-[clamp(0.375rem,0.9svh,0.625rem)] lg:text-[14.5px]">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="text-end font-bold text-rose-deep">{children}</dd>
    </div>
  );
}

const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className="text-xs font-bold tracking-[0.18em] text-ink-soft uppercase">{children}</p>
);

const Title = ({ children, small }: { children: React.ReactNode; small?: boolean }) => (
  <h1
    className={`mt-1 mb-2 font-display leading-[1.05] text-balance ${small ? "text-[28px] lg:text-[clamp(32px,4.9svh,40px)]" : "text-[30px] lg:text-[46px]"}`}
  >
    {children}
  </h1>
);

// ---------- El cuestionario ----------

export function Onboarding({ t, flowers, locale }: { t: T; flowers: Dictionary["flowers"]; locale: Locale }) {
  const [plan, setPlan] = useState<Plan>(initialPlan);
  const [index, setIndex] = useState(WELCOME);
  // La última sura que ha tocado o señalado: su nombre se ve debajo de la cuadrícula
  const [peek, setPeek] = useState<number | null>(null);
  const router = useRouter();
  const nameInput = useRef<HTMLInputElement>(null);
  // Si ya hay progreso guardado, no se regalan semillas otra vez
  const hasProgress = useStored(PROGRESS_STORAGE_KEY) !== null;

  // En ordenador el cursor ya está en el nombre. En el móvil no: abriría el teclado
  // de golpe y taparía la pantalla.
  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) nameInput.current?.focus();
  }, []);

  // El nombre siempre con la primera letra de cada palabra en mayúscula: "sarah" → "Sarah"
  const name = plan.name
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toLocaleUpperCase(locale) + word.slice(1))
    .join(" ");

  const known = plan.knownSurahs;
  const gift = known.length > 0 && !hasProgress;
  // Si se sabe ya todo lo que podría elegir, no hay plan que hacer
  const allKnown = isGoalDone(plan, "quran");
  const canContinue = index === WELCOME ? name.length > 0 : index === PLAN_STEP ? !allKnown : true;

  const setKnown = (numbers: number[]) =>
    setPlan((p) => ({ ...p, knownSurahs: [...new Set(numbers)].sort((a, b) => a - b) }));

  const toggleSurah = (n: number) => {
    setPeek(n);
    setKnown(known.includes(n) ? known.filter((x) => x !== n) : [...known, n]);
  };

  // Los atajos marcan el bloque entero, o lo desmarcan si ya estaba
  const toggleBlock = ({ from, to }: { from: number; to: number }) => {
    const block = range(from, to);
    const allMarked = block.every((n) => known.includes(n));
    setKnown(allMarked ? known.filter((n) => !block.includes(n)) : [...known, ...block]);
  };

  const goNext = () => {
    // Al salir de las suras, el objetivo pasa a uno que aún no se sepa entero
    if (index === SURAHS_STEP) setPlan(fixGoal);
    setIndex((i) => Math.min(i + 1, SUMMARY));
  };
  const goBack = () => setIndex((i) => Math.max(i - 1, WELCOME));

  // Solo proponemos lo que aún no se sabe entero
  const freeJuz = range(1, 30).filter((n) => !isGoalDone(plan, "juz", n));
  const setGoal = (goal: Goal) =>
    setPlan((p) => ({ ...p, goal, juz: freeJuz.includes(p.juz) ? p.juz : (freeJuz[0] ?? p.juz) }));
  // Al cambiar de método, la cantidad diaria vuelve a la primera opción
  const setMethod = (method: Method) => setPlan((p) => ({ ...p, method, perDay: PER_DAY_OPTIONS[method][0] }));

  const unitLabel = (method: Method, n: number) => plural(t.perDay.units[method], n);

  // Fecha corta: "22 ene 2029"
  const finish = index >= PLAN_STEP ? estimateFinishDate(plan, new Date()) : null;
  const bloomDate = finish
    ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" })
        .format(finish)
        .replace(".", "")
    : "—";

  // Al cruzar la puerta: guardamos el plan en el navegador, repartimos las semillas
  // de Yasmin (una por cada aleya que ya sabe) y entramos al jardín
  function enterGarden() {
    try {
      localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify({ ...plan, name }));
    } catch {
      // Si el navegador no deja guardar (modo privado), seguimos igual
    }
    if (gift) saveStored(PROGRESS_STORAGE_KEY, { ...parseProgress(null), seeds: countAyahs(known) });
    router.push(`/${locale}/today`);
  }

  // Lo que dice Aya en cada pantalla
  const speech = [
    t.say.welcome,
    t.say.surahs,
    t.say.plan,
    fill(gift ? t.say.done : t.say.doneEmpty, { name }),
  ][index];
  // Cuánto rato habla (lo que tarda en escribirse su texto)
  const talkingMs = speech.length * SPEED;

  // ---------- Contenido de cada pantalla ----------

  // Los botones de abajo: Atrás y Continuar (y, a la izquierda, lo que haga falta)
  const footer = ({ start, submit }: { start?: React.ReactNode; submit?: boolean } = {}) => (
    <div className="mt-4 flex items-center justify-between gap-3 lg:mt-[clamp(1rem,2.7svh,1.5rem)]">
      {start && <div className="min-w-0">{start}</div>}
      <div className="flex flex-1 items-center justify-end gap-2 lg:gap-3">
        {index > WELCOME && (
          <button
            type="button"
            onClick={goBack}
            className="rounded-2xl bg-rose-soft px-5 py-3.5 text-[15px] font-bold text-rose-deep transition-colors hover:bg-rose-soft/70 lg:px-7"
          >
            {t.back}
          </button>
        )}
        <button
          type={submit ? "submit" : "button"}
          onClick={submit ? undefined : goNext}
          disabled={!canContinue}
          className="flex-1 rounded-2xl bg-rose-deep px-6 py-3.5 text-[15px] font-bold text-surface shadow-md shadow-rose-deep/25 transition enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 lg:flex-none lg:px-8 lg:text-[17px]"
        >
          {t.next} <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );

  const welcome = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canContinue) goNext();
      }}
    >
      <Eyebrow>{t.welcome.eyebrow}</Eyebrow>
      <Title>{t.welcome.title}</Title>
      <p className="text-[13.5px] leading-snug text-ink-soft lg:text-base lg:leading-normal">{t.welcome.text}</p>
      <input
        ref={nameInput}
        value={plan.name}
        onChange={(e) => setPlan((p) => ({ ...p, name: e.target.value }))}
        placeholder={t.welcome.namePlaceholder}
        aria-label={t.welcome.namePlaceholder}
        maxLength={30}
        autoComplete="given-name"
        className="mt-4 block w-full rounded-[20px] border-2 border-rose-deep bg-surface px-4 py-3 font-display text-[30px] shadow-[0_0_0_6px_color-mix(in_srgb,var(--rose-deep)_14%,transparent)] focus:outline-none lg:mt-6 lg:px-6 lg:py-4 lg:text-[40px]"
      />
      {footer({ submit: true })}
    </form>
  );

  const surahs = (
    <>
      <Eyebrow>{t.surahs.eyebrow}</Eyebrow>
      <Title small>{t.surahs.title}</Title>
      <p className="text-[13.5px] leading-snug text-ink-soft lg:text-base lg:leading-normal">
        {t.surahs.text}
        <span className="hidden md:inline">{t.surahs.textMore}</span>
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {(
          [
            [JUZ_AMMA, t.surahs.shortcutAmma],
            [JUZ_TABARAK, t.surahs.shortcutTabarak],
          ] as const
        ).map(([block, label]) => {
          const active = range(block.from, block.to).every((n) => known.includes(n));
          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              onClick={() => toggleBlock(block)}
              className={`inline-flex items-center rounded-full border-[1.5px] px-3.5 py-2 text-[13px] font-bold transition-colors ${
                active
                  ? "border-transparent bg-rose-soft text-rose-deep"
                  : "border-border bg-surface text-ink-soft hover:border-rose"
              }`}
            >
              {label}
            </button>
          );
        })}
        {known.length > 0 && (
          <button
            type="button"
            onClick={() => setKnown([])}
            className="inline-flex items-center rounded-full border-[1.5px] border-border bg-surface px-3.5 py-2 text-[13px] font-bold text-ink-soft hover:border-rose"
          >
            {t.surahs.clear}
          </button>
        )}
      </div>

      {/* Las 114 suras: un círculo con su número */}
      <div className="mt-3 grid grid-cols-12 gap-1 md:grid-cols-19 md:gap-1.5">
        {SURAHS.map((s) => {
          const selected = known.includes(s.number);
          return (
            <button
              key={s.number}
              type="button"
              aria-pressed={selected}
              aria-label={`${s.number}. ${s.name}`}
              onClick={() => toggleSurah(s.number)}
              onPointerEnter={() => setPeek(s.number)}
              onFocus={() => setPeek(s.number)}
              className={`flex aspect-square items-center justify-center rounded-full border-[1.5px] text-[10px] font-bold transition-colors md:text-[11px] ${
                selected
                  ? "border-rose-deep bg-rose-deep text-surface shadow-sm"
                  : "border-border bg-surface text-ink-soft hover:border-rose"
              }`}
            >
              {s.number}
            </button>
          );
        })}
      </div>
      <p className="mt-2 min-h-5 text-sm text-ink-soft" aria-live="polite">
        {peek ? fill(t.surahs.detail, { n: peek, name: SURAHS[peek - 1].name }) : t.surahs.hint}
      </p>

      {footer({
        start: (
          <span className="flex items-baseline gap-2">
            <b className="font-display text-[28px] leading-none text-rose-deep lg:text-4xl">{known.length}</b>
            <span className="text-sm text-ink-soft">{t.surahs.countOf}</span>
          </span>
        ),
      })}
    </>
  );

  const goalOptions: { value: Goal; label: string }[] = [
    ...(!isGoalDone(plan, "quran") ? [{ value: "quran" as const, label: t.plan.goals.quran }] : []),
    ...(!isGoalDone(plan, "amma") ? [{ value: "amma" as const, label: t.plan.goals.amma }] : []),
    ...(freeJuz.length > 0 ? [{ value: "juz" as const, label: t.plan.goals.juz }] : []),
  ];

  const planStep = (
    <>
      <Eyebrow>{t.plan.eyebrow}</Eyebrow>
      <Title small>{t.plan.title}</Title>

      {allKnown ? (
        <p className="mt-3 text-base leading-relaxed lg:text-lg">{t.plan.done}</p>
      ) : (
        <>
          {/* Meta (y, si es el Corán entero, por dónde empezar) */}
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 lg:mt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="me-1 text-xs font-bold tracking-wider text-ink-soft uppercase">{t.plan.goal}</span>
              <Segmented label={t.plan.goal} options={goalOptions} value={plan.goal} onChange={setGoal} />
              {plan.goal === "juz" && (
                <select
                  aria-label={t.plan.juzLabel}
                  value={plan.juz}
                  onChange={(e) => setPlan((p) => ({ ...p, juz: Number(e.target.value) }))}
                  className="rounded-full border-[1.5px] border-border bg-surface px-3 py-2 text-[13px] font-bold text-ink"
                >
                  {freeJuz.map((n) => (
                    <option key={n} value={n}>
                      {fill(t.plan.juzOption, { n })}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {needsDirection(plan) && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="me-1 text-xs font-bold tracking-wider text-ink-soft uppercase">{t.plan.direction}</span>
                <Segmented
                  label={t.plan.direction}
                  value={plan.direction}
                  onChange={(direction: Direction) => setPlan((p) => ({ ...p, direction }))}
                  options={(["start", "end"] as const).map((v) => ({ value: v, label: t.plan.directions[v] }))}
                />
              </div>
            )}
          </div>

          {/* Método: tres tarjetas. El de los tercios es el de la casa. */}
          <div className="mt-5 grid grid-cols-3 gap-2 lg:mt-[clamp(1rem,2.7svh,1.5rem)] lg:gap-4">
            {(["ayah", "third", "page"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={plan.method === m}
                onClick={() => setMethod(m)}
                className={`relative flex flex-col items-center rounded-3xl border-2 bg-surface px-1.5 pt-3 pb-2.5 text-center transition-shadow lg:px-3.5 lg:pt-4 lg:pb-4 ${
                  plan.method === m
                    ? "border-rose-deep shadow-[0_0_0_5px_color-mix(in_srgb,var(--rose-deep)_14%,transparent)]"
                    : "border-border hover:border-rose"
                }`}
              >
                {m === "third" && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-rose-deep px-2.5 py-1 text-[10.5px] font-bold tracking-wide whitespace-nowrap text-surface uppercase">
                    {t.plan.recommended}
                  </span>
                )}
                <MethodIcon method={m} />
                <span className="mt-1.5 font-display text-[22px] leading-tight lg:mt-2 lg:text-[26px]">
                  {t.plan.methods[m].name}
                </span>
                <span className="mt-0.5 hidden text-[12.5px] leading-snug text-ink-soft lg:tall:block">
                  {t.plan.methods[m].text}
                </span>
              </button>
            ))}
          </div>

          <dl className="mt-4 lg:mt-[clamp(0.75rem,2.2svh,1.25rem)]">
            <Row label={t.plan.pace}>
              <Segmented
                label={t.plan.pace}
                value={plan.perDay}
                onChange={(perDay) => setPlan((p) => ({ ...p, perDay }))}
                options={PER_DAY_OPTIONS[plan.method].map((n) => ({
                  value: n,
                  label: unitLabel(plan.method, n),
                }))}
              />
            </Row>
            <Row label={t.plan.days}>
              <Segmented
                label={t.plan.days}
                value={plan.days}
                onChange={(days: DaysPerWeek) => setPlan((p) => ({ ...p, days }))}
                options={([3, 5, 7] as const).map((n) => ({ value: n, label: n === 7 ? t.plan.daysAll : String(n) }))}
              />
            </Row>
            <Row label={t.plan.time}>
              {fill(t.plan.timeValue, { from: minutesPerDay(plan)[0], to: minutesPerDay(plan)[1] })}
            </Row>
            <Row label={t.plan.bloom}>{bloomDate}</Row>
          </dl>
          <p className="mt-1 text-xs text-ink-soft">{t.plan.estimate}</p>
        </>
      )}

      {footer()}
    </>
  );

  const packets = (
    <div className="flex-none">
      <div className="packet-in relative mx-auto h-[170px] w-[340px] max-w-full lg:h-[240px] lg:w-[330px]">
        <FlowerPacket
          kind="daisy"
          name={flowers.daisy}
          label={t.summary.packet.label}
          className="absolute top-5 left-5 w-[100px] -rotate-[9deg] lg:top-10 lg:left-0 lg:w-[140px]"
        />
        <FlowerPacket
          kind="violet"
          name={flowers.violet}
          label={t.summary.packet.label}
          className="absolute top-5 right-5 w-[100px] rotate-[9deg] lg:top-10 lg:right-0 lg:w-[140px]"
        />
        <FlowerPacket
          kind="tulip"
          name={flowers.tulip}
          label={t.summary.packet.label}
          className="absolute top-0 left-1/2 w-[124px] -translate-x-1/2 lg:w-[150px]"
        />
      </div>
      <p className="mt-1 text-center font-display text-[26px] leading-tight text-balance lg:mt-2 lg:text-[32px]">
        {fill(t.summary.packet.title, { name })}
      </p>
    </div>
  );

  const summary = (
    <div className="flex flex-col lg:flex-row lg:items-center lg:gap-8">
      {packets}
      <div className="mt-3 min-w-0 flex-1 lg:mt-0">
        <Eyebrow>{t.summary.eyebrow}</Eyebrow>
        <Title small>{t.summary.title}</Title>
        {/* Lo que dice Yasmin: el regalo de semillas por las suras que ya sabe */}
        <div className="my-3 flex items-start gap-3 rounded-[20px] bg-rose-soft/60 p-3 lg:my-4 lg:p-4">
          <Yasmin size={48} />
          <div>
            <p className="font-display text-base leading-snug lg:text-[clamp(16px,1.3vw,19px)]">
              {gift
                ? plural(t.summary.yasmin.seeds, known.length, { seeds: countAyahs(known) })
                : t.summary.yasmin.none}
            </p>
            <p className="mt-1 text-xs text-ink-soft">{t.summary.yasmin.role}</p>
          </div>
        </div>
        <dl>
          <Row label={t.summary.rows.goal}>{fill(t.summary.varieties[plan.goal], { n: plan.juz })}</Row>
          <Row label={t.summary.rows.method}>
            {fill(t.summary.rows.methodValue, {
              method: t.summary.methods[plan.method],
              amount: unitLabel(plan.method, plan.perDay),
            })}
            {plan.days < 7 && <> · {fill(t.summary.packet.days, { n: plan.days })}</>}
          </Row>
          <Row label={t.summary.rows.bloom}>{bloomDate}</Row>
        </dl>
        <div className="mt-4 flex flex-col items-center gap-2 lg:mt-5">
          <button
            type="button"
            onClick={enterGarden}
            className="w-full rounded-[18px] bg-rose-deep px-6 py-3.5 text-base font-bold text-surface shadow-lg shadow-rose-deep/25 transition hover:-translate-y-0.5 lg:text-[17px]"
          >
            {t.summary.enter} <span aria-hidden="true">→</span>
          </button>
          <button type="button" onClick={goBack} className="text-sm font-semibold text-ink-soft hover:text-ink">
            {t.back}
          </button>
        </div>
      </div>
    </div>
  );

  const content = [welcome, surahs, planStep, summary][index];

  return (
    // El paisaje va detrás (z-0), Aya en medio (z-10), la hierba de delante (z-20) y la interfaz encima (z-30)
    <div className="relative flex min-h-svh flex-col overflow-hidden [--aya:min(600px,64svh)]">
      <OnboardingScene layer="back" progress={GARDEN_PROGRESS[index]} />

      {/* En ordenador, Aya de cuerpo entero abajo a la izquierda, con los pies entre la hierba */}
      <div className="pointer-events-none absolute bottom-[calc(var(--aya)*-0.055)] left-[4vw] z-10 hidden w-[min(430px,30vw)] justify-center lg:flex">
        <div className="h-(--aya) [&_svg]:h-full [&_svg]:w-auto">
          <AyaFull key={index} height={400} talkingMs={talkingMs} />
        </div>
      </div>

      <OnboardingScene layer="front" />

      {/* Cabecera: logo, progreso y salida */}
      <header className="relative z-30 flex shrink-0 flex-wrap items-center justify-between gap-y-2 px-3.5 pt-3 lg:h-[78px] lg:flex-nowrap lg:px-11 lg:pt-0">
        {/* El cielo es siempre claro, así que el nombre no cambia con el modo oscuro */}
        <Link href={`/${locale}`} className="flex items-center gap-2 text-[#3d2b33] lg:gap-3">
          <Image src="/logo.jpg" alt="" width={42} height={42} className="size-[30px] rounded-[9px] lg:size-[42px] lg:rounded-xl" />
          <span className="font-display text-[17px] lg:text-2xl">The Wird Garden</span>
        </Link>
        <Link
          href={`/${locale}`}
          className="rounded-full bg-surface/80 px-3.5 py-1.5 text-[12.5px] font-bold text-ink-soft shadow-sm backdrop-blur transition-colors hover:text-ink"
        >
          {t.exit} <span aria-hidden="true">✕</span>
        </Link>
        <div className="order-last flex h-[42px] basis-full items-center gap-3 rounded-full bg-surface/85 px-3.5 shadow-sm backdrop-blur lg:absolute lg:top-[18px] lg:left-1/2 lg:order-none lg:h-[46px] lg:w-[460px] lg:basis-auto lg:-translate-x-1/2 lg:px-[18px]">
          <b className="text-[12.5px] whitespace-nowrap">{fill(t.progress, { current: index + 1, total: STEPS })}</b>
          <div
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={STEPS}
            aria-valuenow={index + 1}
            aria-label={fill(t.progress, { current: index + 1, total: STEPS })}
            className="h-2 flex-1 rounded-full bg-rose-soft"
          >
            <div
              className="h-2 rounded-full bg-sage transition-all duration-500"
              style={{ width: `${((index + 1) / STEPS) * 100}%` }}
            />
          </div>
          <Bloom step={index + 1} />
        </div>
      </header>

      {/* Móvil y tableta: Aya, de busto, habla desde un cuadro arriba */}
      <div className="relative z-30 mx-auto w-full max-w-2xl px-3.5 pt-2 lg:hidden">
        <div className="flex items-center gap-3 rounded-[22px] bg-surface/85 p-2.5 shadow-sm backdrop-blur">
          <Aya key={index} size={52} talkingMs={talkingMs} />
          <p className="font-display text-[16.5px] leading-[1.22] md:text-xl">
            <Typewriter key={index} text={speech} speed={SPEED} />
          </p>
        </div>
      </div>

      {/* Ordenador: el bocadillo, justo encima de la cabeza de Aya */}
      <div className="pointer-events-none absolute bottom-[calc(var(--aya)*0.817_+_14px)] left-[4vw] z-30 hidden w-[min(430px,30vw)] lg:block">
        <div className="relative rounded-3xl bg-surface/95 px-5 py-4 shadow-lg">
          <p className="font-display text-[23px] leading-snug">
            <Typewriter key={index} text={speech} speed={SPEED} />
          </p>
          <span aria-hidden="true" className="absolute -bottom-2 left-1/2 size-4 -translate-x-1/2 rotate-45 bg-surface/95" />
        </div>
      </div>

      {/* La tarjeta: en el móvil sube desde abajo; en ordenador va a la derecha */}
      <main className="relative z-30 flex flex-1 flex-col justify-end pt-4 lg:justify-center lg:pt-0 lg:pb-6">
        <section className="mx-auto w-full max-w-2xl rounded-t-[30px] bg-surface/85 px-[18px] pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(60,30,40,0.08)] backdrop-blur-md md:px-8 md:pt-7 lg:mr-[4.5vw] lg:ml-auto lg:w-[min(790px,56vw)] lg:max-w-none lg:rounded-[34px] lg:p-[clamp(1.5rem,4.4svh,2.5rem)] lg:shadow-xl">
          {content}
        </section>
      </main>
    </div>
  );
}
