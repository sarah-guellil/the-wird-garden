"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { SHOP_PLANTS } from "@/components/garden/SeedlingPlant";
import { CourtyardDefs, CourtyardFloor, courtyardPieces } from "@/components/garden/Courtyard";
import { Stall } from "@/components/garden/Stall";
import {
  gardenLayout,
  placements,
  STALL,
  type Garden,
  type GardenVariant,
  type Zone,
} from "@/lib/garden";
import { SCENE_SIZES, SCENE_VIEWBOX, periodTint } from "@/lib/skyScene";
import { useSkyPeriod } from "@/lib/useSkyPeriod";

// Lo que hay plantado en tu jardín, dibujado sobre el suelo del paisaje de la app
// (el que pinta SkyBackdrop). Usa el mismo SVG y el mismo recorte que el paisaje,
// así que cada planta cae exactamente donde le toca, sea cual sea la pantalla.
// Va fijo, por encima del fondo y por debajo del contenido de la página.
//
// El tinte de la hora (naranja al atardecer, azul de noche) se aplica con un filtro,
// porque la mezcla normal solo funciona dentro del SVG del fondo.

// Se dibuja solo el paisaje que toca (ancho a partir de md, que son 768 px, y alto por
// debajo), no los dos con uno oculto: Yasmin usa identificadores que no pueden repetirse
// y algunos navegadores no encuentran lo que hay dentro de un SVG oculto.
const WIDE = "(min-width: 768px)";

function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const readWide = () => window.matchMedia(WIDE).matches;
const readWideOnServer = () => null;

type Props = {
  garden: Garden;
  zone: Zone;
  locale: string;
  stall: { label: string; sign: string; card: string; enter: string };
};

// "rgba(255,200,120,.5)" → el color y su opacidad por separado
function splitColor(rgba: string) {
  const match = rgba.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
  if (!match) return { color: "#ffffff", opacity: 0 };
  return { color: `rgb(${match[1]},${match[2]},${match[3]})`, opacity: Number(match[4]) };
}

export function GardenField({ garden, zone, locale, stall }: Props) {
  const period = useSkyPeriod();
  const wide = useSyncExternalStore(subscribeWide, readWide, readWideOnServer);
  if (!period || wide === null) return null;

  const variant: GardenVariant = wide ? "wide" : "tall";
  const { w, h } = SCENE_SIZES[variant];
  const spot = STALL[variant];
  const tint = periodTint(period);
  const { color, opacity } = tint ? splitColor(tint.color) : { color: "#fff", opacity: 0 };
  const night = period === "isha" || period === "fajr";

  // Las plantas y, en el patio, la fuente, los bancos y las farolas, todo junto
  // y ordenado de más lejos a más cerca (lo de delante tapa a lo de atrás)
  const plants = placements(garden, zone, gardenLayout(variant, zone)).map(
    ({ x, y, scale, item, index }) => ({
      key: `plant-${index}`,
      y,
      node: (
        <g>
          <ellipse cx={x} cy={y} rx={scale * 25} ry={scale * 5.4} fill="#6f9a6c" opacity="0.28" />
          <g transform={`translate(${x} ${y}) scale(${scale})`}>
            {/* Brotan al llegar y se mecen con la brisa */}
            <g className="garden-grow" style={{ animationDelay: `${Math.min(index * 0.05, 1)}s` }}>
              {item === "blossomTree" ? (
                SHOP_PLANTS[item]
              ) : (
                <g className="garden-sway" style={{ animationDelay: `${-((index * 0.7) % 3)}s` }}>
                  {SHOP_PLANTS[item]}
                </g>
              )}
            </g>
          </g>
        </g>
      ),
    }),
  );
  const pieces = zone === "courtyard" ? courtyardPieces(variant, night) : [];
  const scene = [...plants, ...pieces].sort((a, b) => a.y - b.y);

  return (
    <div className="sky-fade-in pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <svg
        viewBox={SCENE_VIEWBOX[variant]}
        // El mismo recorte que el paisaje: se cubre la pantalla, pegado abajo
        preserveAspectRatio="xMidYMax slice"
        className="h-full w-full"
      >
        <defs>
          {zone === "courtyard" && <CourtyardDefs />}
          {tint && (
            <filter
              id="garden-tint"
              filterUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={w}
              height={h}
              colorInterpolationFilters="sRGB"
            >
              <feFlood floodColor={color} floodOpacity={opacity} result="light" />
              <feBlend in="light" in2="SourceGraphic" mode={tint.blend} result="lit" />
              <feComposite in="lit" in2="SourceGraphic" operator="in" />
            </filter>
          )}
        </defs>
        <g filter={tint ? "url(#garden-tint)" : undefined}>
          <g aria-hidden="true">
            {zone === "courtyard" && <CourtyardFloor variant={variant} />}
            {scene.map(({ key, node }) => (
              <g key={key}>{node}</g>
            ))}
          </g>
          {/* La entrada a la boutique: el puesto de Yasmin, solo en el prado */}
          {zone === "meadow" && (
            <Link
              href={`/${locale}/garden/shop`}
              aria-label={stall.label}
              className="group pointer-events-auto cursor-pointer outline-none"
            >
              <g transform={`translate(${spot.x} ${spot.y}) scale(${spot.scale})`}>
                <Stall sign={stall.sign} card={stall.card} enter={stall.enter} />
                {/* Zona para pulsar, que además marca el foco del teclado */}
                <rect
                  x="-176"
                  y="-328"
                  width="352"
                  height="340"
                  rx="14"
                  fill="transparent"
                  stroke="#ad5c76"
                  strokeWidth="5"
                  strokeDasharray="14 9"
                  className="opacity-0 transition-opacity group-hover:opacity-70 group-focus-visible:opacity-100"
                />
              </g>
            </Link>
          )}
        </g>
      </svg>
    </div>
  );
}
