// Piezas pequeñas de la pantalla de Hoy: dibujos y la barra de progreso con flor.

// Un brote en una maceta: lo nuevo que vas a plantar hoy
export function SproutIcon({ size = 64 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <ellipse cx="24" cy="40" rx="14" ry="4" fill="#cdb8a0" />
      <path d="M12 36h24l-3 8H15Z" fill="#d9a27f" />
      <rect x="10" y="33" width="28" height="5" rx="2.5" fill="#c98f6c" />
      <path d="M24 33V19" stroke="#6a8f6f" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 24C16 24 12 18 12 13C19 13 24 17 24 24Z" fill="#97b79a" />
      <path d="M24 20C31 20 35 14 35 9C28 9 24 13 24 20Z" fill="#7fa383" />
    </svg>
  );
}

// Una regadera: regar es repasar
export function WateringCanIcon({ size = 48 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <path d="M10 20h22l-2 20H12Z" fill="#9fc0d6" stroke="#7fa6c0" strokeWidth="1.4" />
      <path d="M32 24l10-8" stroke="#7fa6c0" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M40 12l5 3-4 6Z" fill="#9fc0d6" />
      <path d="M10 24C4 24 4 34 10 34" stroke="#7fa6c0" strokeWidth="2.4" fill="none" />
      <path d="M16 24v12" stroke="#fff" strokeWidth="2" opacity="0.5" />
      <path d="M43 25c2 2 3 3.5 3 5a3 3 0 0 1-6 0c0-1.5 1-3 3-5Z" fill="#8fb8d6" />
    </svg>
  );
}

// Un visto verde dentro de un círculo: tarea hecha
export function DoneIcon({ size = 64 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <circle cx="24" cy="24" r="20" fill="var(--sage)" />
      <path
        d="M14 25l7 7 13-14"
        fill="none"
        stroke="var(--surface)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Una flor de 8 pétalos que se va "encendiendo" según avanza el día
function ProgressFlower({ fraction }: { fraction: number }) {
  const petals = 8;
  const lit = fraction > 0 ? Math.max(1, Math.round(fraction * petals)) : 0;
  return (
    <svg viewBox="-16 -16 32 32" width="34" height="34" aria-hidden="true">
      {Array.from({ length: petals }, (_, i) => (
        <ellipse
          key={i}
          cy="-8.4"
          rx="4.5"
          ry="7.5"
          fill={i < lit ? "var(--rose)" : "var(--surface)"}
          stroke={i < lit ? "var(--rose-deep)" : "var(--border)"}
          strokeWidth="1"
          transform={`rotate(${i * 45})`}
        />
      ))}
      <circle r="4" fill={lit > 0 ? "var(--gold)" : "var(--border)"} />
    </svg>
  );
}

// Barra de lo que llevas hoy, con una flor al final del trazo
export function WirdBar({ fraction }: { fraction: number }) {
  return (
    <div className="relative mx-4 my-2">
      <div className="h-3 rounded-full bg-rose-soft">
        <div
          className="h-3 rounded-full bg-sage transition-[width] duration-700"
          style={{ width: `${fraction * 100}%` }}
        />
      </div>
      <div
        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-700"
        style={{ left: `${fraction * 100}%` }}
      >
        <ProgressFlower fraction={fraction} />
      </div>
    </div>
  );
}
