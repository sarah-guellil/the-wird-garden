"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import {
  ASR_OPTIONS,
  citiesFromSearch,
  formatTime,
  METHODS,
  nextTime,
  parsePrayerSettings,
  PRAYER_STORAGE_KEY,
  prayerTimesFor,
  TIME_NAMES,
  type City,
  type PrayerSettings as Settings,
} from "@/lib/prayer";
import { useNow } from "@/lib/useNow";
import { saveStored, useStored } from "@/lib/useStored";

type Props = {
  t: Dictionary["profile"]["prayer"];
  locale: Locale;
};

const GEOCODING = "https://geocoding-api.open-meteo.com/v1/search";
const MIN_LETTERS = 3;

type Search =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; cities: City[] };

// Para no enseñar el formulario vacío un instante a quien ya tiene ciudad
const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

const field =
  "rounded-xl border-[1.5px] border-border bg-surface px-3 py-2 text-sm text-ink focus:border-rose-deep focus:outline-none";

export function PrayerSettings({ t, locale }: Props) {
  const hydrated = useHydrated();
  const saved = useStored(PRAYER_STORAGE_KEY);
  const settings = useMemo(() => parsePrayerSettings(saved), [saved]);
  const nowMs = useNow();
  const { city } = settings;

  // La búsqueda de ciudad: se enseña si no hay ciudad, o si ha pulsado "Cambiar"
  const [changing, setChanging] = useState(false);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const request = useRef<AbortController | undefined>(undefined);
  const searching = !city || changing;

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      request.current?.abort();
    },
    [],
  );

  const times = useMemo(
    () => (nowMs === null ? null : prayerTimesFor(settings, new Date(nowMs))),
    [settings, nowMs],
  );
  const next = times && nowMs !== null ? nextTime(times, new Date(nowMs)) : null;

  const update = (changes: Partial<Settings>) => saveStored(PRAYER_STORAGE_KEY, { ...settings, ...changes });

  async function run(text: string) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setSearch({ status: "loading" });
    try {
      const url = `${GEOCODING}?${new URLSearchParams({ name: text, count: "6", language: locale, format: "json" })}`;
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      setSearch({ status: "done", cities: citiesFromSearch(await response.json()) });
    } catch {
      // Si la búsqueda se canceló porque ha escrito otra cosa, no es un error
      if (!controller.signal.aborted) setSearch({ status: "error" });
    }
  }

  // Busca cuando deja de escribir un momento
  function onQuery(value: string) {
    setQuery(value);
    clearTimeout(timer.current);
    request.current?.abort();
    const text = value.trim();
    if (text.length < MIN_LETTERS) {
      setSearch({ status: "idle" });
      return;
    }
    setSearch({ status: "loading" });
    timer.current = setTimeout(() => run(text), 350);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = query.trim();
    if (text.length < MIN_LETTERS) return;
    clearTimeout(timer.current);
    run(text);
  }

  function stopSearching() {
    clearTimeout(timer.current);
    request.current?.abort();
    setChanging(false);
    setQuery("");
    setSearch({ status: "idle" });
  }

  function choose(picked: City) {
    update({ city: picked });
    stopSearching();
  }

  const place = (c: City) => [c.region, c.country].filter((part) => part && part !== c.name).join(" · ");

  return (
    <section className="mt-5 rounded-3xl bg-surface/85 p-5 shadow-sm backdrop-blur" aria-labelledby="prayer-title">
      <h2 id="prayer-title" className="font-display text-2xl">
        {t.title}
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        {t.intro}
        {hydrated && !city && ` ${t.approx}`}
      </p>

      {hydrated && (
        <div className="sky-fade-in">
          {searching ? (
            <div className="mt-4">
              <form onSubmit={submit} role="search" className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  value={query}
                  onChange={(e) => onQuery(e.target.value)}
                  placeholder={t.search}
                  aria-label={t.search}
                  aria-describedby="prayer-hint"
                  maxLength={60}
                  autoComplete="off"
                  className={`${field} min-w-56 flex-1`}
                />
                {city && (
                  <button type="button" onClick={stopSearching} className="rounded-xl px-3 py-2 text-sm font-semibold text-rose-deep hover:text-ink">
                    {t.cancel}
                  </button>
                )}
              </form>

              <p id="prayer-hint" role="status" className="mt-2 text-sm text-ink-soft">
                {search.status === "loading" && t.searching}
                {search.status === "error" && t.error}
                {search.status === "done" && search.cities.length === 0 && t.none}
                {search.status === "idle" && t.searchHint}
              </p>

              {search.status === "done" && search.cities.length > 0 && (
                <ul className="mt-2 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background/70">
                  {search.cities.map((c) => (
                    <li key={`${c.latitude},${c.longitude}`}>
                      <button
                        type="button"
                        onClick={() => choose(c)}
                        className="flex w-full flex-wrap items-baseline gap-x-2 px-4 py-2.5 text-start hover:bg-rose-soft/40"
                      >
                        <span className="font-semibold">{c.name}</span>
                        <span className="text-sm text-ink-soft">{place(c)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p>
                  <span className="font-semibold">{t.today.replace("{city}", city.name)}</span>{" "}
                  <span className="text-sm text-ink-soft">{place(city)}</span>
                </p>
                <div className="flex items-center gap-1 text-sm font-semibold">
                  <button type="button" onClick={() => setChanging(true)} className="rounded-lg px-2 py-1 text-rose-deep hover:text-ink">
                    {t.change}
                  </button>
                  <button type="button" onClick={() => update({ city: null })} className="rounded-lg px-2 py-1 text-ink-soft hover:text-ink">
                    {t.remove}
                  </button>
                </div>
              </div>

              {times ? (
                <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {TIME_NAMES.map((name) => (
                    <li
                      key={name}
                      aria-current={next === name ? "time" : undefined}
                      className={`rounded-2xl border-[1.5px] px-3 py-2 text-center ${
                        next === name ? "border-rose-deep bg-rose-soft/50" : "border-border bg-background/70"
                      }`}
                    >
                      <p className="text-xs font-bold tracking-wide text-ink-soft uppercase">{t.times[name]}</p>
                      <p className="font-display text-xl tabular-nums">{formatTime(times[name], city.timezone, locale)}</p>
                      <p className={`text-[11px] font-semibold text-rose-deep ${next === name ? "" : "invisible"}`} aria-hidden={next !== name}>
                        {t.next}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-ink-soft">{t.cannot}</p>
              )}
            </div>
          )}

          {/* Cómo se calculan */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
            <label className="flex flex-wrap items-center gap-2 text-sm font-bold">
              {t.method}
              <select
                value={settings.method}
                onChange={(e) => update({ method: e.target.value as Settings["method"] })}
                className={`${field} font-normal`}
              >
                {METHODS.map((method) => (
                  <option key={method} value={method}>
                    {t.methods[method]}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold">{t.asr}</span>
              <div className="inline-flex rounded-full bg-rose-soft/50 p-1" role="radiogroup" aria-label={t.asr}>
                {ASR_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={settings.asr === option}
                    onClick={() => update({ asr: option })}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
                      settings.asr === option ? "bg-surface text-rose-deep shadow-sm" : "text-ink-soft"
                    }`}
                  >
                    {t.asrOptions[option]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-ink-soft">
            {t.disclaimer} {t.privacy}
          </p>
        </div>
      )}
    </section>
  );
}
