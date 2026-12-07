"use client";

import { usePathname } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { moonPhase, skyAt, type SkyPeriod } from "@/lib/sky";
import {
  frontMarkup,
  groundMarkup,
  SCENE_VIEWBOX,
  skyMarkup,
  type SceneVariant,
} from "@/lib/skyScene";

// Fondo de la app: el cielo de la hora que es (con el sol, la luna y las
// estrellas), colinas y césped. Va fijo detrás de todo.
//
// Se va activando página a página, a medida que se rediseñan: añade aquí el
// nombre de la carpeta cuando una página ya esté lista para tener fondo.
// Cuando estén todas, se quita la lista y el fondo va en todas.
const PAGES_WITH_SKY = ["today", "learn", "progress", "profile"];

// El cielo se vuelve a mirar cada minuto, por si cambia de hora de oración
// con la página abierta
function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
}

const readPeriod = (): SkyPeriod => skyAt(new Date());

// En el servidor no sabemos qué hora es donde está la usuaria, así que allí no
// se dibuja nada: el fondo aparece al llegar al navegador, con un fundido suave.
const readServerPeriod = () => null;

const VARIANTS: SceneVariant[] = ["wide", "tall"];

export function SkyBackdrop() {
  const pathname = usePathname();
  // La ruta es /es/today: la primera parte es el idioma y la segunda, la página
  const page = pathname.split("/")[2];
  const period = useSyncExternalStore(subscribe, readPeriod, readServerPeriod);

  // Un texto SVG por formato; solo se vuelve a montar al cambiar de periodo
  const scenes = useMemo(() => {
    if (!period) return null;
    const phase = moonPhase(new Date());
    return VARIANTS.map((variant) => ({
      variant,
      markup:
        skyMarkup(variant, period, phase) +
        groundMarkup(variant) +
        frontMarkup(variant, period),
    }));
  }, [period]);

  if (!scenes || !PAGES_WITH_SKY.includes(page)) return null;

  return (
    <div
      aria-hidden="true"
      className="sky-fade-in pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {scenes.map(({ variant, markup }) => (
        <svg
          key={variant}
          viewBox={SCENE_VIEWBOX[variant]}
          // Se cubre toda la pantalla y se recorta lo que sobre, pegado abajo
          preserveAspectRatio="xMidYMax slice"
          // "tall" para el móvil y "wide" a partir de pantallas medianas
          className={`h-full w-full ${variant === "wide" ? "hidden md:block" : "md:hidden"}`}
        >
          {/* Es nuestro propio dibujo, nunca texto de la usuaria */}
          <g dangerouslySetInnerHTML={{ __html: markup }} />
        </svg>
      ))}
    </div>
  );
}
