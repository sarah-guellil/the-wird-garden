"use client";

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
import { SURAHS } from "@/lib/surahs";
import { saveStored, useStored } from "@/lib/useStored";
import { Memorize } from "./Memorize";
import { Celebration } from "./Celebration";

// Una sesión de memorizar, de principio a fin:
// 1. Quita del trozo las aleyas que ya te sabes.
// 2. Enseña la pantalla de memorizar.
// 3. Al terminar, apunta lo memorizado (progreso) y enseña la celebración.

type Props = {
  t: Dictionary["learn"];
  locale: Locale;
  page: number;
  part: { label: string; n: number; total: number } | null;
  method: Method;
  perDay: number;
  ayahs: Ayah[];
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
  page,
  part,
  method,
  perDay,
  ayahs,
  translator,
  reciter,
}: Props) {
  const hydrated = useHydrated();
  const plan = parsePlan(useStored(PLAN_STORAGE_KEY));
  const progress = parseProgress(useStored(PROGRESS_STORAGE_KEY));
  // Las aleyas que has memorizado en esta sesión (cuando terminas)
  const [done, setDone] = useState<string[] | null>(null);

  if (!hydrated) {
    return (
      <p className="flex flex-1 items-center justify-center py-20 text-ink-soft">
        {t.loading}
      </p>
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

  // Quitamos lo que ya te sabes. Si ya te lo sabías todo, lo enseñamos igual (para repasar).
  const unknown = plan
    ? ayahs.filter((a) => !isKnown(plan, progress, a.key))
    : ayahs;
  const todo = unknown.length > 0 ? unknown : ayahs;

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
  function finish() {
    const keys = todo.map((a) => a.key);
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
      part={part}
      ayahs={todo}
      translator={translator}
      reciter={reciter}
      onFinish={plan ? finish : undefined}
    />
  );
}