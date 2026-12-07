"use client";

import { Plant } from "@/components/garden/SeedlingPlant";
import { onboardingGarden, stageAt, type OnboardingVariant } from "@/lib/onboardingGarden";
import { frontMarkup, groundMarkup, SCENE_VIEWBOX, skyMarkup } from "@/lib/skyScene";

// El paisaje del cuestionario inicial, en dos capas con Aya en medio:
//  - "back": cielo, colinas, césped y el jardín, que crece con "progress" (de 0 a 1),
//    con las briznas de primer plano y el tinte de la hora, que solo se mezcla bien
//    con lo que tiene debajo si va dentro del mismo SVG.
//  - "front": otra vez las briznas, por encima de Aya, para que sus pies queden
//    entre la hierba.
// Siempre es la tarde (como en la portada), para que la entrada a la app sea
// una continuación de la portada. En el móvil se usa el paisaje alto, con el
// horizonte arriba, y a partir de pantallas medianas el ancho.

const VARIANTS: OnboardingVariant[] = ["onboardingWide", "onboardingTall"];

// "Wide" a partir de md, "tall" por debajo
const visibility = (variant: OnboardingVariant) =>
  variant === "onboardingWide" ? "hidden md:block" : "md:hidden";

export function OnboardingScene({ layer, progress = 0 }: { layer: "back" | "front"; progress?: number }) {
  return (
    <>
      {VARIANTS.map((variant) => (
        <svg
          key={variant}
          viewBox={SCENE_VIEWBOX[variant]}
          preserveAspectRatio="xMidYMax slice"
          className={`pointer-events-none absolute inset-0 h-full w-full ${visibility(variant)} ${layer === "back" ? "z-0" : "z-20"}`}
          aria-hidden="true"
        >
          {layer === "back" ? (
            <>
              {/* Es nuestro propio dibujo, nunca texto de la usuaria */}
              <g
                dangerouslySetInnerHTML={{
                  __html: skyMarkup(variant, "asr", 0.5) + groundMarkup(variant),
                }}
              />
              {onboardingGarden(variant).map((spot, i) => (
                <g key={i}>
                  <ellipse
                    cx={spot.x}
                    cy={spot.y}
                    rx={spot.scale * 25}
                    ry={spot.scale * 5.4}
                    fill="#6f9a6c"
                    opacity="0.25"
                  />
                  <g transform={`translate(${spot.x} ${spot.y}) scale(${spot.scale})`}>
                    <Plant stage={stageAt(spot.t, progress)} kind={spot.kind} />
                  </g>
                </g>
              ))}
              <g dangerouslySetInnerHTML={{ __html: frontMarkup(variant, "asr") }} />
            </>
          ) : (
            <g dangerouslySetInnerHTML={{ __html: frontMarkup(variant, "asr", "blades") }} />
          )}
        </svg>
      ))}
    </>
  );
}
