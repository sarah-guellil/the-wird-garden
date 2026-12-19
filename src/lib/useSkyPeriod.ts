"use client";

import { useSyncExternalStore } from "react";
import { PRAYER_STORAGE_KEY, parsePrayerSettings, prayerTimesFor } from "./prayer";
import { skyAt, type SkyPeriod } from "./sky";
import { subscribeStored } from "./useStored";

// La hora de oración en la que estamos (la que decide el cielo). Se vuelve a mirar
// cada minuto, por si cambia con la página abierta, y cuando la usuaria cambia de
// ciudad o de método. Sin ciudad guardada usa las horas aproximadas.
// En el servidor no sabemos qué hora es donde está la usuaria, así que allí
// devuelve null y quien lo use dibuja el cielo al llegar al navegador.

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  const stopStored = subscribeStored(onChange);
  return () => {
    clearInterval(id);
    stopStored();
  };
}

function read(): SkyPeriod {
  const now = new Date();
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(PRAYER_STORAGE_KEY);
  } catch {
    // sin acceso al almacenamiento: horas aproximadas
  }
  const times = prayerTimesFor(parsePrayerSettings(raw), now);
  return skyAt(now, times ?? undefined);
}
const readOnServer = () => null;

export function useSkyPeriod(): SkyPeriod | null {
  return useSyncExternalStore(subscribe, read, readOnServer);
}
