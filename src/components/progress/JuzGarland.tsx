import { PALETTES, type FlowerColor } from "@/lib/flower";

// La guirnalda de los 30 juz': un círculo por juz' que se va llenando como un anillo
// y, cuando te lo sabes entero, se rellena del color de tu flor.

type Props = {
  fractions: number[]; // 30 números de 0 a 1: cuánto sabes de cada juz'
  color: FlowerColor;
  title: string;
  label: (n: number, percent: number) => string; // para lectores de pantalla
};

export function JuzGarland({ fractions, color, title, label }: Props) {
  const palette = PALETTES[color];

  return (
    <div className="w-full">
      <p className="mb-2 text-center text-xs font-semibold text-ink-soft">
        {title}
      </p>
      <ol
        aria-label={title}
        className="grid grid-cols-10 justify-items-center gap-y-2 sm:grid-cols-15"
      >
        {fractions.map((fraction, i) => {
          const full = fraction >= 0.999;
          const percent = Math.floor(fraction * 100);
          return (
            <li
              key={i}
              aria-label={label(i + 1, percent)}
              title={label(i + 1, percent)}
              className="relative flex h-8 w-8 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(${palette.stroke} ${fraction * 360}deg, #eadfd3 0)`,
              }}
            >
              <span
                className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold"
                style={{
                  background: full ? palette.fill : "#fffdf8",
                  color: palette.text,
                }}
              >
                {i + 1}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
