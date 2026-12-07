import { landingGarden } from "@/lib/landingGarden";
import {
  frontMarkup,
  groundMarkup,
  SCENE_SIZES,
  SCENE_VIEWBOX,
  skyMarkup,
} from "@/lib/skyScene";
import { BlossomTree } from "@/components/garden/plants";
import { Plant } from "@/components/garden/SeedlingPlant";

// El paisaje de la portada: cielo, césped y un jardín que crece de izquierda a derecha.
// Es solo dibujo y se pinta en el servidor.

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
