// Horas de oración reales: la ciudad que elige la usuaria + el método de cálculo.
// El cálculo lo hace el paquete adhan (licencia MIT, funciona sin conexión).
// Si no hay ciudad guardada, el cielo sigue usando las horas aproximadas de sky.ts.

import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PolarCircleResolution,
  PrayerTimes as AdhanTimes,
} from "adhan";
import type { PrayerTimes } from "./sky";

export const PRAYER_STORAGE_KEY = "twg-prayer";

// Los métodos de cálculo que ofrece adhan (cambian los ángulos de Fajr e Isha)
export const METHODS = [
  "MuslimWorldLeague",
  "Egyptian",
  "Karachi",
  "UmmAlQura",
  "Dubai",
  "MoonsightingCommittee",
  "NorthAmerica",
  "Kuwait",
  "Qatar",
  "Singapore",
  "Tehran",
  "Turkey",
] as const;
export type Method = (typeof METHODS)[number];

// Asr: la sombra mide lo mismo que el objeto (la mayoría) o el doble (hanafí)
export const ASR_OPTIONS = ["standard", "hanafi"] as const;
export type AsrOption = (typeof ASR_OPTIONS)[number];

export type City = {
  name: string;
  region: string; // provincia o comunidad; puede estar vacío
  country: string;
  latitude: number;
  longitude: number;
  timezone: string; // nombre IANA, por ejemplo "Europe/Madrid"
};

export type PrayerSettings = {
  city: City | null;
  method: Method;
  asr: AsrOption;
};

export const DEFAULT_SETTINGS: PrayerSettings = {
  city: null,
  method: "MuslimWorldLeague",
  asr: "standard",
};

// Las seis horas del día. Dhuhr no cambia el cielo, pero sí se enseña en el perfil.
export type DayTimes = PrayerTimes & { dhuhr: Date };
export const TIME_NAMES = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const;
export type TimeName = (typeof TIME_NAMES)[number];

function isValidTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return true;
  } catch {
    return false;
  }
}

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

// Comprueba que algo guardado o recibido de Internet es una ciudad usable
export function parseCity(value: unknown): City | null {
  if (typeof value !== "object" || value === null) return null;
  const data = value as Record<string, unknown>;
  const name = text(data.name, 80);
  const { latitude, longitude } = data;
  const timezone = text(data.timezone, 60);
  if (!name || !timezone || !isValidTimeZone(timezone)) return null;
  if (typeof latitude !== "number" || !(latitude >= -90 && latitude <= 90)) return null;
  if (typeof longitude !== "number" || !(longitude >= -180 && longitude <= 180)) return null;
  return {
    name,
    region: text(data.region, 80),
    country: text(data.country, 80),
    latitude,
    longitude,
    timezone,
  };
}

export function parsePrayerSettings(raw: string | null): PrayerSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const data = JSON.parse(raw);
    if (typeof data !== "object" || data === null) return DEFAULT_SETTINGS;
    return {
      city: parseCity(data.city),
      method: METHODS.includes(data.method) ? data.method : DEFAULT_SETTINGS.method,
      asr: ASR_OPTIONS.includes(data.asr) ? data.asr : DEFAULT_SETTINGS.asr,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// La respuesta de Open-Meteo (geocoding-api.open-meteo.com/v1/search) → ciudades
export function citiesFromSearch(data: unknown): City[] {
  const results = (data as { results?: unknown })?.results;
  if (!Array.isArray(results)) return [];
  const cities: City[] = [];
  for (const item of results) {
    const city = parseCity({ ...item, region: item?.admin1 });
    if (city) cities.push(city);
  }
  return cities;
}

// El día de la ciudad (no el del dispositivo) como una fecha local del navegador.
// adhan solo mira año, mes y día de la fecha que le pasamos; usamos el mediodía
// para que un cambio de hora no la mueva de día.
const dayFormats = new Map<string, Intl.DateTimeFormat>();
function cityDay(now: Date, timeZone: string) {
  let format = dayFormats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    dayFormats.set(timeZone, format);
  }
  const parts = format.formatToParts(now);
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(part("year"), part("month") - 1, part("day"), 12);
}

const inOrder = (times: DayTimes) =>
  TIME_NAMES.every((name, i) => {
    const time = times[name].getTime();
    return !Number.isNaN(time) && (i === 0 || time > times[TIME_NAMES[i - 1]].getTime());
  });

// Se recalcula solo cuando cambia algo (la ciudad, el método o el día)
let last: { key: string; times: DayTimes | null } | null = null;

// Las horas de hoy en la ciudad guardada; null si no hay ciudad o no se pueden calcular
export function prayerTimesFor(settings: PrayerSettings, now: Date): DayTimes | null {
  const { city } = settings;
  if (!city) return null;
  try {
    const day = cityDay(now, city.timezone);
    const key = [
      city.latitude,
      city.longitude,
      city.timezone,
      settings.method,
      settings.asr,
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
    ].join("|");
    if (last?.key === key) return last.times;

    const coordinates = new Coordinates(city.latitude, city.longitude);
    const params = CalculationMethod[settings.method]();
    params.madhab = settings.asr === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
    params.highLatitudeRule = HighLatitudeRule.recommended(coordinates);
    // En el círculo polar hay días sin amanecer o sin atardecer: usa los del día más cercano
    params.polarCircleResolution = PolarCircleResolution.AqrabYaum;
    const result = new AdhanTimes(coordinates, day, params);
    const times: DayTimes = {
      fajr: result.fajr,
      sunrise: result.sunrise,
      dhuhr: result.dhuhr,
      asr: result.asr,
      maghrib: result.maghrib,
      isha: result.isha,
    };
    last = { key, times: inOrder(times) ? times : null };
    return last.times;
  } catch {
    return null;
  }
}

// La siguiente hora de hoy (null si ya pasó Isha)
export function nextTime(times: DayTimes, now: Date): TimeName | null {
  return TIME_NAMES.find((name) => times[name].getTime() > now.getTime()) ?? null;
}

// La hora tal como se ve en la ciudad, en 24 horas
export function formatTime(date: Date, timeZone: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(date);
}
