"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import type { Ayah } from "@/lib/quran";
import { PLAN_STORAGE_KEY, parsePlan, type Method } from "@/lib/plan";
import {
  isKnown,
  parseProgress,
  PROGRESS_STORAGE_KEY,
  recordSession,
} from "@/lib/progress";
import {
  EVALUATION_STORAGE_KEY,
  parseEvaluation,
  pendingParts,
} from "@/lib/evaluation";
import { SURAHS } from "@/lib/surahs";
import { saveStored, useStored } from "@/lib/useStored";
import { Memorize } from "./Memorize";
import { Celebration } from "./Celebration";

// Una sesión de memorizar, de principio a fin:
// 1. Quita de cada tercio las aleyas que ya te sabes.
// 2. Enseña la pantalla de memorizar.
// 3. Al terminar, apunta lo memorizado (progreso) y enseña la celebración.

type Props = {
  t: Dictionary["learn"];
  locale: Locale;
  method: Method;
  perDay: number;
  // Los tercios de hoy (uno o varios). part es el número de tercio en su página (null si es por aleyas).
  parts: { page: number; part: number | null; ayahs: Ayah[] }[];
  translator: string | null;
  reciter: string | null;
};

// ¿Estamos ya en el navegador? En el servidor no hay localStorage, así que hasta
// entonces no sabemos qué te sabes y esperamos un instante.
const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""));

export function LearnSession({
  t,
  locale,
  method,
  perDay,
  parts,
  translator,
  reciter,
}: Props) {
  const hydrated = useHydrated();
  const plan = parsePlan(useStored(PLAN_STORAGE_KEY));
  const progress = parseProgress(useStored(PROGRESS_STORAGE_KEY));
  const evaluation = parseEvaluation(useStored(EVALUATION_STORAGE_KEY));
  // Las aleyas que has memorizado en esta sesión (cuando terminas)
  const [done, setDone] = useState<string[] | null>(null);

  if (!hydrated) {
    return (
      <div className="flex flex-1 items-center justify-center py-20">
        <p className="rounded-full bg-surface/80 px-5 py-2 text-ink-soft backdrop-blur">
          {t.loading}
        </p>
      </div>
    );
  }

  // Si queda algo por evaluar, todavía no se memoriza nada nuevo
  if (plan && pendingParts(plan, evaluation).length > 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="max-w-md rounded-3xl bg-surface/85 p-8 text-center shadow-sm backdrop-blur">
          <h1 className="font-display text-3xl">{t.evaluateFirst.title}</h1>
          <p className="mt-3 text-ink-soft">{t.evaluateFirst.text}</p>
          <Link
            href={`/${locale}/evaluate`}
            className="mt-6 inline-block rounded-2xl bg-rose-deep px-8 py-3 font-semibold text-surface"
          >
            {t.evaluateFirst.cta}
          </Link>
        </div>
      </div>
    );
  }

  // Al terminar: la celebración
  if (done && plan) {
    return (
      <Celebration
        t={t.celebrate}
        locale={locale}
        plan={plan}
        progress={progress}
        keys={done}
        method={method}
        perDay={perDay}
      />
    );
  }

  // Quitamos de cada tercio lo que ya te sabes, y quitamos los tercios que se quedan vacíos.
  // Si ya te lo sabías todo, lo enseñamos igual (para repasar).
  const fresh = parts
    .map((p) => ({
      ...p,
      ayahs: plan
        ? p.ayahs.filter((a) => !isKnown(plan, progress, a.key))
        : p.ayahs,
    }))
    .filter((p) => p.ayahs.length > 0);
  const today = fresh.length > 0 ? fresh : parts;
  const todo = today.flatMap((p) => p.ayahs);
  const pages = [...new Set(today.map((p) => p.page))];
  const page = pages.length > 1 ? `${pages[0]}–${pages.at(-1)}` : `${pages[0]}`;

  // Cabecera. Si hoy toca una sola sura: "Página 582 · aleyas 1–9" y "An-Naba".
  // Si toca más de una, cada sura con sus aleyas: "An-Nisa 176 · Al-Ma'idah 1–2".
  const groups = new Map<number, Ayah[]>();
  todo.forEach((a) => groups.set(a.surah, [...(groups.get(a.surah) ?? []), a]));
  const range = (list: Ayah[]) =>
    list.length === 1
      ? `${list[0].number}`
      : `${list[0].number}–${list.at(-1)!.number}`;
  const title = [...groups]
    .map(([n, list]) =>
      groups.size > 1
        ? `${SURAHS[n - 1].name} ${range(list)}`
        : SURAHS[n - 1].name,
    )
    .join(" · ");
  const info =
    groups.size > 1
      ? fill(t.pageOnly, { page })
      : fill(t.info, { page, ayahs: range(todo) });

  // Al terminar la última repetición: guardamos lo memorizado y pasamos a la celebración
  // (count: cuántas aleyas, desde el principio; menos que todas si lo dejas para mañana)
  function finish(count: number) {
    const keys = todo.slice(0, count).map((a) => a.key);
    saveStored(PROGRESS_STORAGE_KEY, recordSession(progress, keys, new Date()));
    setDone(keys);
  }

  return (
    <Memorize
      // key: si cambian las aleyas (porque se ha cargado lo que te sabes), empieza de cero
      key={todo.map((a) => a.key).join()}
      t={t}
      info={info}
      title={title}
      parts={today.map((p) => ({
        label: p.part ? fill(t.partOf, { n: p.part, total: 3 }) : null,
        size: p.ayahs.length,
      }))}
      ayahs={todo}
      translator={translator}
      reciter={reciter}
      onFinish={plan ? finish : undefined}
    />
  );
}