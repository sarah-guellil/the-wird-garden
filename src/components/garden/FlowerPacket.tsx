import { useId } from "react";
import type { GardenKind } from "@/lib/landingGarden";
import { PLANTS } from "./SeedlingPlant";

// Sobre de semillas de una flor: papel crema con el borde de arriba en zigzag,
// una banda del color de la flor, la flor en una ventanita y su nombre debajo.
// Lo usan el resumen del cuestionario y, más adelante, la boutique de Yasmin.
// El tamaño lo decide quien lo use (con className); la proporción es siempre la misma.

// Color de la banda y del borde, fondo de la ventanita y tamaño de la flor [ancho, alto]
const LOOK: Record<GardenKind, { accent: string; tint: string; size: [number, number] }> = {
  daisy: { accent: "#e9cf86", tint: "#fdf6dc", size: [30, 54] },
  violet: { accent: "#b79ad6", tint: "#f1eaf8", size: [24, 44] },
  tulip: { accent: "#e8a0b4", tint: "#fdecef", size: [28, 70] },
  tulipMauve: { accent: "#b79ad6", tint: "#f1eaf8", size: [28, 70] },
  lavender: { accent: "#a98cc4", tint: "#efe8f6", size: [28, 58] },
  rose: { accent: "#d97b86", tint: "#fbe6e8", size: [26, 68] },
  hydrangea: { accent: "#93b4e0", tint: "#e8eff9", size: [62, 62] },
};

// El borde de arriba, en zigzag, y el resto del sobre
const PAPER = (() => {
  let top = "";
  for (let x = 129, i = 0; x >= 5; x -= 8, i++) top += ` L${x} ${i % 2 ? 11 : 18}`;
  return `M5 18 L5 164 Q5 167 8 167 L126 167 Q129 167 129 164 L129 18${top} Z`;
})();

export function FlowerPacket({
  kind,
  name,
  label,
  className,
}: {
  kind: GardenKind;
  name: string; // "Margarita"
  label: string; // "Semillas"
  className?: string;
}) {
  const clipId = useId();
  const { accent, tint, size } = LOOK[kind];
  // La flor se ajusta a la ventanita: ni más alta de 78 ni más ancha de 80
  const scale = Math.min(78 / size[1], 80 / size[0], 1.15);

  return (
    <svg viewBox="0 0 134 170" className={className} role="img" aria-label={`${label}: ${name}`}>
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="67" cy="90" rx="46" ry="47" />
        </clipPath>
      </defs>
      {/* Sombra y papel */}
      <path d={PAPER} transform="translate(2.5 3)" fill="rgba(70,40,30,.2)" />
      <path d={PAPER} fill="#fff9ef" stroke="#e7d3b8" strokeWidth="1.4" />
      {/* Banda de color con la palabra "Semillas" */}
      <rect x="5.7" y="19" width="122.6" height="22" fill={accent} opacity=".32" />
      <text
        x="67"
        y="34.5"
        textAnchor="middle"
        fontSize="8"
        letterSpacing="2.4"
        fontWeight="700"
        fill="#8a6f78"
        className="uppercase"
      >
        {label}
      </text>
      {/* La ventanita con la flor */}
      <ellipse cx="67" cy="90" rx="47" ry="48" fill={tint} stroke={accent} strokeWidth="1.6" />
      <g clipPath={`url(#${clipId})`}>
        <ellipse cx="67" cy="128" rx="46" ry="12" fill="#cfe0c8" opacity=".8" />
        <g transform={`translate(67 124) scale(${scale})`}>{PLANTS[kind]}</g>
      </g>
      <text
        x="67"
        y="158"
        textAnchor="middle"
        fontSize={name.length > 12 ? 14.5 : 17}
        fill="#3d2b33"
        className="font-display"
      >
        {name}
      </text>
    </svg>
  );
}
