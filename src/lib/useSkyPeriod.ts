"use client";

import { useSyncExternalStore } from "react";
import { skyAt, type SkyPeriod } from "./sky";

// La hora de oración en la que estamos (la que decide el cielo). Se vuelve a mirar
// cada minuto, por si cambia con la página abierta.
// En el servidor no sabemos qué hora es donde está la usuaria, así que allí
// devuelve null y quien lo use dibuja el cielo al llegar al navegador.

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
}

const read = (): SkyPeriod => skyAt(new Date());
const readOnServer = () => null;

export function useSkyPeriod(): SkyPeriod | null {
  return useSyncExternalStore(subscribe, read, readOnServer);
}
