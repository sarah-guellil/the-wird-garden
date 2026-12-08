import { Yasmin } from "@/components/characters/Yasmin";
import { PLANTS } from "./SeedlingPlant";

// El puesto de Yasmin, la entrada a la boutique desde el jardín: toldo rosa, el
// cartel, ella detrás del mostrador y unas macetas en las estanterías.
// Se dibuja con la base en (0, 0) y centrado; mide unos 340 de ancho por 330 de alto.
// Los textos llegan de fuera para poder traducirlos.

const SHELF_POTS = [
  { x: -104, row: 0, plant: PLANTS.daisy },
  { x: -66, row: 0, plant: PLANTS.violet },
  { x: 64, row: 0, plant: PLANTS.lavender },
  { x: 102, row: 0, plant: PLANTS.tulip },
  { x: -104, row: 1, plant: PLANTS.tulipMauve },
  { x: -66, row: 1, plant: PLANTS.rose },
  { x: 64, row: 1, plant: PLANTS.daisy },
  { x: 102, row: 1, plant: PLANTS.violet },
];

const SCALLOPS = 10;
const SCALLOP_WIDTH = 340 / SCALLOPS;

export function Stall({ sign, card, enter }: { sign: string; card: string; enter: string }) {
  return (
    <g>
      <ellipse cx="0" cy="4" rx="190" ry="10" fill="#4f7a4e" opacity=".3" />

      {/* La pared de atrás con dos estantes de macetas */}
      <rect x="-130" y="-258" width="260" height="170" fill="#f8e9d9" />
      <rect x="-130" y="-258" width="260" height="26" fill="rgba(120,80,60,.12)" />
      {[-208, -158].map((y, row) => (
        <g key={y}>
          <rect x="-126" y={y} width="252" height="7" fill="#c39a6b" />
          {SHELF_POTS.filter((pot) => pot.row === row).map((pot) => (
            <g key={pot.x} transform={`translate(${pot.x} ${y})`}>
              <path d="M-9 -9H9L7 0H-7Z" fill="#d9a27f" />
              <g transform="translate(0 -9) scale(.3)">{pot.plant}</g>
            </g>
          ))}
        </g>
      ))}

      {/* Yasmin, asomada por encima del mostrador */}
      <g transform="translate(0 -146)">
        <circle r="40" fill="#fff" />
        <g transform="translate(-36 -36)">
          <Yasmin size={72} />
        </g>
      </g>

      {/* El mostrador */}
      <rect x="-148" y="-100" width="296" height="100" fill="#c9a37a" />
      <path
        d="M-100 -92V0M-50 -92V0M0 -92V0M50 -92V0M100 -92V0"
        stroke="rgba(90,55,30,.2)"
        strokeWidth="2"
      />
      <rect
        x="-156"
        y="-110"
        width="312"
        height="14"
        rx="3"
        fill="#ead2ab"
        stroke="#b48a5c"
        strokeWidth="2"
      />
      <rect
        x="-62"
        y="-84"
        width="124"
        height="52"
        rx="8"
        fill="#fffaf2"
        stroke="#b48a5c"
        strokeWidth="2.5"
      />
      <text x="0" y="-64" textAnchor="middle" fontSize="17" fill="#6b4a38" className="font-display">
        {card}
      </text>
      <text x="0" y="-46" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ad5c76">
        {enter}
      </text>
      {/* Un jarrón con flores sobre el mostrador */}
      <g transform="translate(-112 -110)">
        <path
          d="M-14 0C-18 -14 -10 -24 -9 -28H9C10 -24 18 -14 14 0Z"
          fill="#cfe3f0"
          stroke="#9fc0d6"
          strokeWidth="1.6"
        />
        <g transform="translate(-4 -26) scale(.42)">{PLANTS.rose}</g>
        <g transform="translate(7 -27) scale(.38)">{PLANTS.tulipMauve}</g>
      </g>

      {/* Postes, toldo y cartel */}
      <rect x="-140" y="-266" width="12" height="266" fill="#b88c5f" />
      <rect x="128" y="-266" width="12" height="266" fill="#b88c5f" />
      {Array.from({ length: SCALLOPS }, (_, i) => (
        <path
          key={i}
          d={`M${-170 + i * SCALLOP_WIDTH} -268h${SCALLOP_WIDTH}v34a${SCALLOP_WIDTH / 2} 12 0 0 1 ${-SCALLOP_WIDTH} 0Z`}
          fill={i % 2 ? "#fff9f6" : "#d98ba0"}
        />
      ))}
      <rect x="-170" y="-282" width="340" height="16" rx="4" fill="#d98ba0" />
      <rect
        x="-104"
        y="-322"
        width="208"
        height="38"
        rx="9"
        fill="#ead2b0"
        stroke="#b68e60"
        strokeWidth="3"
      />
      <text
        x="0"
        y="-296"
        textAnchor="middle"
        fontSize="23"
        fill="#6b4a38"
        className="font-display"
      >
        {sign}
      </text>

      {/* Bombillas colgadas bajo el toldo */}
      <path d="M-150 -222Q0 -194 150 -222" stroke="#8d6a45" strokeWidth="1.5" fill="none" />
      {Array.from({ length: 11 }, (_, i) => (
        <circle
          key={i}
          cx={-150 + i * 30}
          cy={-222 + 14 * Math.sin((i / 10) * Math.PI)}
          r="4.6"
          fill="#ffe9a8"
          stroke="#e0b45c"
          strokeWidth="1"
        />
      ))}
    </g>
  );
}
