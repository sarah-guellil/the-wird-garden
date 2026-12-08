// La semilla: la moneda de la boutique de Yasmin. Una forma para dibujar dentro de
// otro SVG (SeedShape, centrada en 0,0 y de unos 16 de alto) y un icono suelto.

export function SeedShape({
  color = "#c9a06a",
  shine = "#e5c999",
}: {
  color?: string;
  shine?: string;
}) {
  return (
    <g transform="rotate(-18)">
      <path d="M0 -8C5.5 -4 6.5 3 0 8C-6.5 3 -5.5 -4 0 -8Z" fill={color} />
      <path
        d="M-0.6 -5C1.6 -2 2.2 1.6 -0.6 5"
        stroke={shine}
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}

export function SeedIcon({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="-8 -9 16 18"
      width={size}
      height={size * 1.125}
      className={className}
      aria-hidden="true"
    >
      <SeedShape />
    </svg>
  );
}
