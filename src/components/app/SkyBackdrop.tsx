"use client";

import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { moonPhase } from "@/lib/sky";
import {
  frontMarkup,
  groundMarkup,
  SCENE_VIEWBOX,
  skyMarkup,
  type SceneVariant,
} from "@/lib/skyScene";
import { useSkyPeriod } from "@/lib/useSkyPeriod";

// Fondo de la app: el cielo de la hora que es (con el sol, la luna y las
// estrellas), colinas y césped. Va fijo detrás de todo.
//
// Se va activando página a página, a medida que se rediseñan: añade aquí el
// nombre de la carpeta cuando una página ya esté lista para tener fondo.
// Cuando estén todas, se quita la lista y el fondo va en todas.
const PAGES_WITH_SKY = ["today", "learn", "evaluate", "progress", "profile", "garden"];

const VARIANTS: SceneVariant[] = ["wide", "tall"];

export function SkyBackdrop() {
  const pathname = usePathname();
  // La ruta es /es/today: la primera parte es el idioma y la segunda, la página
  const [, , page, subpage] = pathname.split("/");
  const period = useSkyPeriod();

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

  // La boutique de Yasmin (/garden/shop) es un local cerrado: no tiene cielo
  if (!scenes || !PAGES_WITH_SKY.includes(page) || (page === "garden" && subpage === "shop")) return null;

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
