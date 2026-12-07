import { landingGarden, type GardenKind, type Seedling } from "@/lib/landingGarden";
import {
  frontMarkup,
  groundMarkup,
  SCENE_SIZES,
  SCENE_VIEWBOX,
  skyMarkup,
} from "@/lib/skyScene";
import {
  BlossomTree,
  Daisy,
  Hydrangea,
  Lavender,
  Rose,
  Tulip,
  Violet,
} from "@/components/garden/plants";

// El paisaje de la portada: cielo, césped y un jardín que crece de izquierda a derecha.
// Es solo dibujo y se pinta en el servidor.

export const PLANTS: Record<GardenKind, React.ReactNode> = {
  daisy: <Daisy />,
  violet: <Violet />,
  tulip: <Tulip />,
  tulipMauve: <Tulip color="var(--mauve)" />,
  lavender: <Lavender />,
  rose: <Rose />,
  hydrangea: <Hydrangea />,
};

const STEM = "#6a8f6f";
const LEAF = "#97b79a";
const LEAF_DARK = "#7fa383";

// Una hoja que sale de (0, y) hacia un lado
function SproutLeaf({ y, flip, fill }: { y: number; flip?: boolean; fill: string }) {
  return (
    <path
      d="M0 0C5-8 16-9 21-3C15 3 5 4 0 0Z"
      fill={fill}
      transform={`translate(0 ${y}) scale(${flip ? -1 : 1} 1) rotate(-12)`}
    />
  );
}

// Lo que hay en cada punto, según lo avanzado que esté el jardín por esa parte
function Plant({ stage, kind }: Pick<Seedling, "stage" | "kind">) {
  // Tierra removida con una semilla
  if (stage < 0.1)
    return (
      <>
        <ellipse rx="16" ry="5.5" fill="#a98763" />
        <ellipse cy="-2" rx="9" ry="3" fill="#8f6f4e" />
        <ellipse cx="2" cy="-4" rx="2.6" ry="1.7" fill="#6b4a38" />
      </>
    );
  // Un brotecito
  if (stage < 0.28) {
    const height = 12 + stage * 50;
    return (
      <>
        <ellipse rx="13" ry="4.4" fill="#a98763" />
        <path d={`M0 0V${-height}`} stroke={STEM} strokeWidth="2.6" strokeLinecap="round" />
        <g transform={`translate(0 ${-height * 0.6}) scale(.6)`}>
          <SproutLeaf y={0} fill={LEAF} />
          <SproutLeaf y={0} fill={LEAF} flip />
        </g>
      </>
    );
  }
  // Un tallo con hojas y un capullo rosa
  if (stage < 0.48)
    return (
      <>
        <path d="M0 0V-54" stroke={STEM} strokeWidth="2.8" strokeLinecap="round" />
        <g transform="translate(0 -16) scale(.8)">
          <SproutLeaf y={0} fill={LEAF} />
          <SproutLeaf y={0} fill={LEAF} flip />
        </g>
        <g transform="translate(0 -32) scale(.7)">
          <SproutLeaf y={0} fill={LEAF_DARK} flip />
          <SproutLeaf y={0} fill={LEAF_DARK} />
        </g>
        <path
          d="M-6 -52C-9 -62 -5 -70 0 -75C5 -70 9 -62 6 -52C3 -48 -3 -48 -6 -52Z"
          fill="#e48fa6"
        />
      </>
    );
  // La flor, más pequeña mientras termina de abrirse
  return <g transform={stage < 0.68 ? "scale(.62)" : undefined}>{PLANTS[kind]}</g>;
}

export function HeroScene({
  variant,
  className,
}: {
  variant: "heroWide" | "heroTall";
  className?: string;
}) {
  const { w, h, horizon, mobile } = SCENE_SIZES[variant];
  const garden = landingGarden(variant);

  return (
    <svg
      viewBox={SCENE_VIEWBOX[variant]}
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden="true"
    >
      <g
        dangerouslySetInnerHTML={{
          __html: skyMarkup(variant, "asr", 0.5) + groundMarkup(variant),
        }}
      />

      {/* Un árbol en flor al fondo, a la derecha */}
      <g
        transform={`translate(${w * (mobile ? 0.9 : 0.97)} ${horizon + (h - horizon) * (mobile ? 0.2 : 0.14)}) scale(${mobile ? 0.7 : 1.6})`}
      >
        <BlossomTree />
      </g>

      {garden.map((p, i) => (
        <g key={i}>
          <ellipse
            cx={p.x}
            cy={p.y}
            rx={p.scale * 25}
            ry={p.scale * 5.4}
            fill="#6f9a6c"
            opacity="0.25"
          />
          <g transform={`translate(${p.x} ${p.y}) scale(${p.scale})`}>
            <Plant stage={p.stage} kind={p.kind} />
          </g>
        </g>
      ))}

      <g dangerouslySetInnerHTML={{ __html: frontMarkup(variant, "asr") }} />
    </svg>
  );
}
