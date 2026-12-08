"use client";

import { useSyncExternalStore } from "react";

// La hora actual, al minuto. Se mira cada pocos segundos y solo avisa al cambiar de minuto.
// En el servidor devuelve null (no sabemos qué hora es donde está la usuaria).

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 10_000);
  return () => clearInterval(id);
}

const minute = () => Math.floor(Date.now() / 60_000);

// Devuelve la hora en milisegundos, redondeada a minuto; el número solo cambia
// al pasar de minuto, así que no repinta de más.
export function useNow(): number | null {
  const now = useSyncExternalStore(subscribe, minute, () => null);
  return now === null ? null : now * 60_000;
}
