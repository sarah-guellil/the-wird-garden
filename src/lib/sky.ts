// El cielo de la app cambia con la hora del día, siguiendo las horas de oración.
// Aquí solo se decide QUÉ cielo toca; el dibujo está en skyScene.ts.

export type SkyPeriod =
  | "fajr" // de Fajr al amanecer: cielo oscuro con luna y estrellas, rosado en el horizonte
  | "sunrise" // las dos primeras horas después del amanecer
  | "dhuhr" // la mañana avanzada y el mediodía, hasta Asr
  | "asr" // la tarde, con luz dorada
  | "maghrib" // el atardecer
  | "isha"; // la noche, hasta Fajr

export type PrayerTimes = {
  fajr: Date;
  sunrise: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
};

// Horas aproximadas, iguales todo el año, para no pedir la ubicación todavía.
// Más adelante se sustituirán por las horas reales (paquete adhan) según la
// ciudad y el método de cálculo que elija la usuaria en su perfil.
export function approximatePrayerTimes(day: Date): PrayerTimes {
  const at = (hour: number, minute = 0) =>
    new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
  return {
    fajr: at(6),
    sunrise: at(7, 30),
    asr: at(16),
    maghrib: at(18, 30),
    isha: at(20),
  };
}

const TWO_HOURS = 2 * 60 * 60 * 1000;

// Qué cielo toca ahora. Antes de Fajr sigue siendo de noche (el de Isha).
export function skyAt(
  now: Date,
  times: PrayerTimes = approximatePrayerTimes(now),
): SkyPeriod {
  const time = now.getTime();
  if (time < times.fajr.getTime()) return "isha";
  if (time < times.sunrise.getTime()) return "fajr";
  if (time < times.sunrise.getTime() + TWO_HOURS) return "sunrise";
  if (time < times.asr.getTime()) return "dhuhr";
  if (time < times.maghrib.getTime()) return "asr";
  if (time < times.isha.getTime()) return "maghrib";
  return "isha";
}

// Fase de la luna: 0 es luna nueva, 0,25 cuarto creciente, 0,5 luna llena y
// 0,75 cuarto menguante. Se calcula con el mes lunar medio (29,53 días) a
// partir de una luna nueva conocida (6 de enero de 2000), así que se equivoca
// como mucho unas horas, de sobra para un dibujo.
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const LUNAR_MONTH_DAYS = 29.530588853;

export function moonPhase(date: Date): number {
  const days = (date.getTime() - NEW_MOON) / 86_400_000;
  const phase = (days / LUNAR_MONTH_DAYS) % 1;
  return phase < 0 ? phase + 1 : phase;
}
