import {
  PETALS,
  petalColors,
  SIZE,
  type FlowerSettings,
  type PetalState,
} from "@/lib/flower";
import { ARABIC_NAMES, SURAHS } from "@/lib/surahs";

// La flor del Corán, en SVG. Solo dibuja: los estados, el color y la sura elegida le llegan de fuera.

type Props = {
  states: PetalState[]; // states[0] es Al-Fatiha
  settings: FlowerSettings;
  selected: number | null;
  onSelect: (surah: number) => void;
  label: string; // para lectores de pantalla
};

export function QuranFlower({
  states,
  settings,
  selected,
  onSelect,
  label,
}: Props) {
  const arabic = settings.names === "arabic";
  const name = (n: number) =>
    arabic ? ARABIC_NAMES[n - 1] : SURAHS[n - 1].name;
  // Los pétalos de fuera se dibujan primero, para que los de dentro queden encima
  const petals = [...PETALS].reverse();
  const picked = PETALS.find((p) => p.surah === selected);
  // El centro se pinta dorado cuando te sabes Al-Fatiha
  const fatiha = states[0] === "known" ? "#6e4d1a" : "#a8988a";

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="group"
      aria-label={label}
      className="h-auto w-full select-none"
    >
      {petals.map((p) => {
        const colors = petalColors(states[p.surah - 1], settings.color);
        return (
          <path
            key={p.surah}
            d={p.path}
            fill={colors.fill}
            stroke={colors.stroke}
            strokeWidth={colors.width}
            role="button"
            tabIndex={0}
            aria-label={SURAHS[p.surah - 1].name}
            onClick={() => onSelect(p.surah)}
            onKeyDown={(e) => e.key === "Enter" && onSelect(p.surah)}
            className="cursor-pointer outline-none transition-[filter] hover:brightness-95 focus-visible:brightness-90"
          />
        );
      })}

      {/* La sura elegida, con el borde marcado por encima de todo */}
      {picked && (
        <path
          d={picked.path}
          fill="none"
          stroke="#3d2b33"
          strokeWidth={3}
          className="pointer-events-none"
        />
      )}

      {/* Los nombres, encima de los pétalos (sin recoger los toques: los recoge el pétalo) */}
      <g className="pointer-events-none">
        {PETALS.map((p) => {
          const text = name(p.surah);
          const colors = petalColors(states[p.surah - 1], settings.color);
          const size = arabic
            ? 13
            : text.length < 10
              ? 9
              : text.length < 13
                ? 8
                : 7.2;
          return (
            <text
              key={p.surah}
              x={p.label.x}
              y={p.label.y}
              fontSize={size}
              fill={colors.text}
              fontWeight={arabic ? 400 : 700}
              textAnchor="middle"
              dominantBaseline="middle"
              transform={`rotate(${p.label.rotate.toFixed(1)} ${p.label.x.toFixed(1)} ${p.label.y.toFixed(1)})`}
              className={arabic ? "font-display" : "font-sans"}
            >
              {text}
            </text>
          );
        })}
      </g>

      {/* El centro: Al-Fatiha */}
      <g
        role="button"
        tabIndex={0}
        aria-label={SURAHS[0].name}
        onClick={() => onSelect(1)}
        onKeyDown={(e) => e.key === "Enter" && onSelect(1)}
        className="cursor-pointer outline-none"
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={66}
          fill={states[0] === "known" ? "#f3d9a8" : "#fffaf2"}
          stroke={selected === 1 ? "#3d2b33" : "#c9a86a"}
          strokeWidth={selected === 1 ? 3 : 2}
        />
        {Array.from({ length: 28 }, (_, i) => {
          const a = (i * 2 * Math.PI) / 28;
          return (
            <circle
              key={i}
              cx={SIZE / 2 + 52 * Math.sin(a)}
              cy={SIZE / 2 - 52 * Math.cos(a)}
              r={2.2}
              fill="#d9b46a"
            />
          );
        })}
        {/* El nombre de Al-Fatiha, en árabe o transliterado, como los pétalos */}
        <text
          x={SIZE / 2}
          y={SIZE / 2}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={arabic ? 30 : 15}
          fontWeight={arabic ? 400 : 700}
          fill={fatiha}
          className={arabic ? "font-display" : "font-sans"}
        >
          {name(1)}
        </text>
      </g>
    </svg>
  );
}