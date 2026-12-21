import type { ReactNode } from "react";
import { PLAZA, type GardenVariant } from "@/lib/garden";

// El decorado del patio de la fuente: la plaza de baldosas, la fuente en medio,
// dos bancos y dos farolas. Está en las coordenadas del paisaje (las mismas que
// las plantas), así que se dibuja dentro del SVG de GardenField.
//
// La plaza va siempre al fondo. El resto de piezas lleva su "y" (dónde toca el
// suelo) para ordenarlas junto con las plantas: lo de más abajo tapa a lo de arriba.

type Piece = { key: string; y: number; node: ReactNode };

// Dónde va cada pieza y a qué tamaño, en cada paisaje
const SPOTS = {
  wide: {
    fountain: { x: 720, y: 615, scale: 0.95 },
    benches: [
      { x: 505, y: 675, scale: 1 },
      { x: 935, y: 675, scale: 1 },
    ],
    lamps: [
      { x: 440, y: 585, scale: 1 },
      { x: 1000, y: 585, scale: 1 },
    ],
  },
  tall: {
    fountain: { x: 195, y: 565, scale: 0.5 },
    benches: [
      { x: 92, y: 604, scale: 0.45 },
      { x: 298, y: 604, scale: 0.45 },
    ],
    lamps: [
      { x: 58, y: 540, scale: 0.5 },
      { x: 332, y: 540, scale: 0.5 },
    ],
  },
} as const;

const STONE = "#e8dbc6";
const STONE_LIGHT = "#f2e9db";
const STONE_EDGE = "#c8b192";
const WATER = "#9fd0dd";
const IRON = "#4b5d55";
const WOOD = "#b9875a";
const WOOD_DARK = "#9a6c45";

function Plaza({ variant }: { variant: GardenVariant }) {
  const { cx, cy, rx, ry } = PLAZA[variant];
  const rings = [0.78, 0.56, 0.34];
  const spokes = 16;
  return (
    <g>
      {/* Sombra del borde, para que la plaza "pise" el césped */}
      <ellipse cx={cx} cy={cy + ry * 0.06} rx={rx + 6} ry={ry + 6} fill="#5f7f5c" opacity="0.18" />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={STONE} stroke={STONE_EDGE} strokeWidth={variant === "wide" ? 5 : 3} />
      {/* Baldosas: anillos y radios */}
      <g stroke={STONE_EDGE} strokeWidth={variant === "wide" ? 1.6 : 1} opacity="0.55" fill="none">
        {rings.map((k) => (
          <ellipse key={k} cx={cx} cy={cy} rx={rx * k} ry={ry * k} />
        ))}
        {Array.from({ length: spokes }, (_, i) => {
          const a = (i / spokes) * Math.PI * 2;
          const inner = 0.34;
          return (
            <line
              key={i}
              x1={cx + Math.cos(a) * rx * inner}
              y1={cy + Math.sin(a) * ry * inner}
              x2={cx + Math.cos(a) * rx}
              y2={cy + Math.sin(a) * ry}
            />
          );
        })}
      </g>
      {/* Un aro de baldosas rosadas alrededor de la fuente */}
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx * 0.45}
        ry={ry * 0.45}
        fill="none"
        stroke="#e7c3c6"
        strokeWidth={variant === "wide" ? 10 : 6}
        opacity="0.7"
      />
    </g>
  );
}

function Fountain() {
  return (
    <g>
      <ellipse cx="0" cy="8" rx="160" ry="30" fill="#4f6b52" opacity="0.2" />
      {/* El pilón de abajo */}
      <path d="M-140 -30 L-140 0 A140 34 0 0 0 140 0 L140 -30 Z" fill={STONE} stroke={STONE_EDGE} strokeWidth="3" />
      <ellipse cx="0" cy="-30" rx="140" ry="34" fill={STONE_LIGHT} stroke={STONE_EDGE} strokeWidth="3" />
      <ellipse cx="0" cy="-30" rx="124" ry="27" fill={WATER} />
      <ellipse cx="-30" cy="-36" rx="54" ry="8" fill="#ffffff" opacity="0.35" />
      {/* El pie y la taza de arriba */}
      <rect x="-15" y="-132" width="30" height="102" rx="6" fill={STONE} stroke={STONE_EDGE} strokeWidth="3" />
      <path d="M-62 -132 Q0 -92 62 -132 Z" fill={STONE} stroke={STONE_EDGE} strokeWidth="3" />
      <ellipse cx="0" cy="-132" rx="62" ry="12" fill={STONE_LIGHT} stroke={STONE_EDGE} strokeWidth="3" />
      <ellipse cx="0" cy="-132" rx="52" ry="8.5" fill={WATER} />
      <rect x="-6" y="-170" width="12" height="38" rx="4" fill={STONE} stroke={STONE_EDGE} strokeWidth="2.5" />
      <circle cx="0" cy="-176" r="10" fill={STONE_LIGHT} stroke={STONE_EDGE} strokeWidth="2.5" />
      {/* El agua que cae: un hilo arriba y cuatro chorros de la taza al pilón */}
      <g fill="none" stroke="#c9eaf2" strokeWidth="4" strokeLinecap="round" className="fountain-flow">
        <path d="M0 -186 Q-22 -212 -40 -140" />
        <path d="M0 -186 Q22 -212 40 -140" />
        <path d="M-60 -130 Q-92 -110 -96 -40" />
        <path d="M60 -130 Q92 -110 96 -40" />
        <path d="M-34 -124 Q-50 -90 -52 -36" />
        <path d="M34 -124 Q50 -90 52 -36" />
      </g>
    </g>
  );
}

function Bench() {
  return (
    <g>
      <ellipse cx="0" cy="3" rx="70" ry="9" fill="#4f6b52" opacity="0.2" />
      {/* Patas y respaldo de hierro */}
      <g fill={IRON}>
        <rect x="-56" y="-34" width="6" height="34" rx="2" />
        <rect x="50" y="-34" width="6" height="34" rx="2" />
        <rect x="-56" y="-72" width="5" height="40" rx="2" />
        <rect x="51" y="-72" width="5" height="40" rx="2" />
      </g>
      {/* Listones de madera */}
      <rect x="-62" y="-40" width="124" height="9" rx="3" fill={WOOD} />
      <rect x="-62" y="-32" width="124" height="3" fill={WOOD_DARK} />
      <rect x="-60" y="-72" width="120" height="9" rx="3" fill={WOOD} />
      <rect x="-60" y="-58" width="120" height="8" rx="3" fill={WOOD} />
    </g>
  );
}

function Lamp({ lit }: { lit: boolean }) {
  return (
    <g>
      <ellipse cx="0" cy="2" rx="18" ry="5" fill="#4f6b52" opacity="0.22" />
      {lit && <circle cx="0" cy="-186" r="80" fill="url(#lamp-glow)" />}
      <g fill={IRON}>
        <rect x="-12" y="-12" width="24" height="12" rx="3" />
        <rect x="-4" y="-170" width="8" height="160" />
        <rect x="-15" y="-172" width="30" height="5" rx="2" />
        {/* El tejadillo */}
        <path d="M-18 -202 L0 -216 L18 -202 Z" />
      </g>
      {/* El farol */}
      <path
        d="M-12 -202 H12 L9 -172 H-9 Z"
        fill={lit ? "#ffe9a8" : "#f4ecd8"}
        stroke={IRON}
        strokeWidth="2.5"
      />
      <line x1="0" y1="-202" x2="0" y2="-172" stroke={IRON} strokeWidth="1.5" />
    </g>
  );
}

const at = (spot: { x: number; y: number; scale: number }, node: ReactNode) => (
  <g transform={`translate(${spot.x} ${spot.y}) scale(${spot.scale})`}>{node}</g>
);

// El brillo de las farolas, que solo se ve de noche
export function CourtyardDefs() {
  return (
    <radialGradient id="lamp-glow">
      <stop offset="0" stopColor="#fff0b8" stopOpacity="1" />
      <stop offset="0.35" stopColor="#ffe6a0" stopOpacity="0.55" />
      <stop offset="1" stopColor="#ffe6a0" stopOpacity="0" />
    </radialGradient>
  );
}

// La plaza (siempre al fondo)
export function CourtyardFloor({ variant }: { variant: GardenVariant }) {
  return <Plaza variant={variant} />;
}

// Las piezas que se ordenan con las plantas
export function courtyardPieces(variant: GardenVariant, night: boolean): Piece[] {
  const spots = SPOTS[variant];
  return [
    { key: "fountain", y: spots.fountain.y, node: at(spots.fountain, <Fountain />) },
    ...spots.benches.map((spot, i) => ({ key: `bench-${i}`, y: spot.y, node: at(spot, <Bench />) })),
    ...spots.lamps.map((spot, i) => ({ key: `lamp-${i}`, y: spot.y, node: at(spot, <Lamp lit={night} />) })),
  ];
}
