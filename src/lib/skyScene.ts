import type { SkyPeriod } from "./sky";

// El paisaje de fondo de la app: cielo, colinas y césped. Sin flores: el jardín
// de verdad está en "Mi jardín", y aquí solo queremos ambiente.
//
// Se dibuja como texto SVG (en vez de con elementos de React) porque lleva
// cientos de briznas de hierba que nunca cambian. Así se crea una sola vez y el
// navegador lo pinta de golpe. Todo lo que hay dentro lo generamos nosotras,
// nada viene de fuera.
//
// Hay dos formatos: "wide" para pantallas anchas y "tall" para el móvil. Cada
// uno tiene sus propias medidas, y sus identificadores terminan en el nombre del
// formato para que no choquen cuando varios SVG conviven en la página.
// La portada usa los mismos paisajes con el horizonte más abajo ("heroWide" y
// "heroTall"), para dejar sitio al título. El cuestionario inicial también
// tiene los suyos ("onboardingWide" y "onboardingTall"): en el móvil el
// horizonte va arriba del todo porque la tarjeta ocupa casi toda la pantalla.

export type SceneVariant =
  | "wide"
  | "tall"
  | "heroWide"
  | "heroTall"
  | "onboardingWide"
  | "onboardingTall";

export const SCENE_SIZES = {
  wide: { w: 1440, h: 900, horizon: 316, mobile: false },
  tall: { w: 390, h: 844, horizon: 238, mobile: true },
  heroWide: { w: 1440, h: 900, horizon: 580, mobile: false },
  heroTall: { w: 390, h: 844, horizon: 530, mobile: true },
  // 16:9, para que en pantallas de portátil y de escritorio se vea el cielo entero
  onboardingWide: { w: 1440, h: 810, horizon: 378, mobile: false },
  onboardingTall: { w: 390, h: 844, horizon: 190, mobile: true },
} as const;
const SIZES = SCENE_SIZES;

export const SCENE_VIEWBOX: Record<SceneVariant, string> = {
  wide: `0 0 ${SIZES.wide.w} ${SIZES.wide.h}`,
  tall: `0 0 ${SIZES.tall.w} ${SIZES.tall.h}`,
  heroWide: `0 0 ${SIZES.heroWide.w} ${SIZES.heroWide.h}`,
  heroTall: `0 0 ${SIZES.heroTall.w} ${SIZES.heroTall.h}`,
  onboardingWide: `0 0 ${SIZES.onboardingWide.w} ${SIZES.onboardingWide.h}`,
  onboardingTall: `0 0 ${SIZES.onboardingTall.w} ${SIZES.onboardingTall.h}`,
};

// Cada cielo: los tres colores del degradado (arriba, medio y horizonte), dónde
// está el sol, cuántas estrellas hay y el tinte que se pone por encima de todo
// para que el césped también "tome" el color de la hora.
type SkyStyle = {
  top: string;
  middle: string;
  bottom: string;
  // [posición horizontal de 0 a 1, altura sobre el horizonte]; "top" lo pone arriba del todo
  sun: [number, number | "top"] | null;
  sunColor: string;
  stars: number; // 0 = sin estrellas, 1 = cielo lleno
  moon: boolean;
  tint: string | null;
  blend: "soft-light" | "multiply";
};

const STYLES: Record<SkyPeriod, SkyStyle> = {
  fajr: {
    top: "#1d2250",
    middle: "#5a4f86",
    bottom: "#f2a7a0",
    sun: null,
    sunColor: "",
    stars: 0.75,
    moon: true,
    tint: "rgba(95,90,150,.42)",
    blend: "multiply",
  },
  sunrise: {
    top: "#9fb4dd",
    middle: "#f6c4c0",
    bottom: "#ffe2b8",
    sun: [0.14, -48],
    sunColor: "#ffd9a0",
    stars: 0,
    moon: false,
    tint: "rgba(255,190,160,.55)",
    blend: "soft-light",
  },
  dhuhr: {
    top: "#8fcbea",
    middle: "#d3eaf1",
    bottom: "#fff7ea",
    sun: [0.5, "top"],
    sunColor: "#fff0c2",
    stars: 0,
    moon: false,
    tint: null,
    blend: "multiply",
  },
  asr: {
    top: "#b4d6ee",
    middle: "#fbe2c0",
    bottom: "#ffe8b8",
    sun: [0.8, -150],
    sunColor: "#fff0c2",
    stars: 0,
    moon: false,
    tint: "rgba(255,200,120,.5)",
    blend: "soft-light",
  },
  maghrib: {
    top: "#4a3f72",
    middle: "#d9788a",
    bottom: "#fbc98c",
    sun: [0.84, -64],
    sunColor: "#ffb27a",
    stars: 0.15,
    moon: false,
    tint: "rgba(255,130,80,.7)",
    blend: "soft-light",
  },
  isha: {
    top: "#0f1634",
    middle: "#232d5e",
    bottom: "#3d4a80",
    sun: null,
    sunColor: "",
    stars: 1,
    moon: true,
    tint: "rgba(60,72,150,.6)",
    blend: "multiply",
  },
};

// Números aleatorios que siempre salen en el mismo orden para una misma "semilla"
// (así el paisaje no cambia cada vez que se pinta).
function random(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Redondea a un decimal para que el texto SVG no pese de más
const r1 = (n: number) => Math.round(n * 10) / 10;

const dot = (x: number, y: number, r: number, fill: string) =>
  `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${fill}"/>`;

// ---------- Cielo: degradado, estrellas, sol, luna y nubes ----------

// Luna con su fase real. phase: 0 = nueva, 0,5 = llena (ver moonPhase en sky.ts)
function moon(v: SceneVariant, cx: number, cy: number, r: number, phase: number) {
  const c = Math.cos(2 * Math.PI * phase);
  const rx = Math.abs(c) * r;
  const waxing = phase < 0.5;
  // La parte iluminada: un semicírculo y una curva que lo "recorta" más o menos
  const lit = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${r1(rx)} ${r} 0 0 ${c > 0 ? 0 : 1} 0 ${-r}Z`;
  const glowOpacity = 0.25 + (0.75 * (1 - c)) / 2;
  return (
    `<g transform="translate(${cx} ${cy})">` +
    `<circle r="${r * 3}" fill="url(#moon-glow-${v})" opacity="${r1(glowOpacity)}"/>` +
    // La parte oscura se intuye, como cuando se ve la luna entera con luz de ceniza
    `<circle r="${r}" fill="#2c3563" opacity=".55"/>` +
    `<circle r="${r}" fill="none" stroke="rgba(233,239,255,.28)" stroke-width="1"/>` +
    `<clipPath id="moon-lit-${v}"><path d="${lit}" transform="${waxing ? "" : "scale(-1 1)"}"/></clipPath>` +
    `<g clip-path="url(#moon-lit-${v})">` +
    `<circle r="${r}" fill="#f8f1d8"/>` +
    `<circle cx="${-r * 0.25}" cy="${-r * 0.3}" r="${r * 0.22}" fill="#e8dfc2"/>` +
    `<circle cx="${r * 0.3}" cy="${r * 0.25}" r="${r * 0.3}" fill="#ece3c8"/>` +
    `<circle cx="${-r * 0.35}" cy="${r * 0.42}" r="${r * 0.14}" fill="#e8dfc2"/>` +
    `</g></g>`
  );
}

// El cielo de una hora concreta. Cambia con el periodo y con la fase de la luna.
export function skyMarkup(
  variant: SceneVariant,
  period: SkyPeriod,
  moonPhase: number,
) {
  const { w, horizon, mobile } = SIZES[variant];
  const style = STYLES[period];

  let s =
    `<defs>` +
    `<linearGradient id="sky-${variant}" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${style.top}"/>` +
    `<stop offset=".55" stop-color="${style.middle}"/>` +
    `<stop offset="1" stop-color="${style.bottom}"/></linearGradient>` +
    `<radialGradient id="sun-glow-${variant}"><stop offset="0" stop-color="#fff3cf" stop-opacity=".9"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="moon-glow-${variant}"><stop offset="0" stop-color="#e9efff" stop-opacity=".55"/><stop offset="1" stop-color="#e9efff" stop-opacity="0"/></radialGradient>` +
    `</defs>` +
    `<rect width="${w}" height="${horizon + 60}" fill="url(#sky-${variant})"/>`;

  // Estrellas: más abajo (cerca del horizonte) se ven menos
  if (style.stars > 0) {
    const rand = random(5);
    const count = mobile ? 60 : 150;
    for (let i = 0; i < count; i++) {
      const y = rand() * (horizon - 20);
      const opacity =
        style.stars * (0.35 + rand() * 0.65) * (1 - (y / horizon) * 0.6);
      s += dot(
        rand() * w,
        y,
        0.6 + rand() * 1.3,
        `rgba(255,255,255,${r1(opacity * 100) / 100})`,
      );
    }
  }

  if (style.sun) {
    const [fx, dy] = style.sun;
    const x = w * fx;
    const y = dy === "top" ? (mobile ? 96 : 104) : horizon + dy * (mobile ? 0.6 : 1);
    const r = mobile ? 28 : 44;
    s +=
      `<circle cx="${x}" cy="${y}" r="${r * 3.2}" fill="url(#sun-glow-${variant})" opacity="${period === "dhuhr" ? 0.7 : 1}"/>` +
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${style.sunColor}"/>`;
  }

  if (style.moon) {
    s += moon(
      variant,
      w * (mobile ? 0.85 : 0.66),
      mobile ? 128 : 118,
      mobile ? 18 : 32,
      moonPhase,
    );
  }

  // Nubes: solo de día (de noche taparían las estrellas)
  if (!style.moon) {
    // En la portada van más abajo y a los lados, para no pisar el menú ni el título
    const clouds: [number, number, number][] = variant.startsWith("hero")
      ? [
          [0.1, 0.52, 1],
          [0.9, 0.44, 0.85],
        ]
      : [
          [0.16, 0.2, 1],
          [0.46, 0.14, 0.8],
          [0.7, 0.27, 1.05],
          [0.9, 0.12, 0.7],
        ];
    for (const [fx, fy, k] of clouds) {
      if (mobile && (fx > 0.8 || variant === "heroTall")) continue;
      const x = w * fx;
      const y = (mobile ? 130 : 190) * fy * 1.7 + 40;
      s +=
        `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k * (mobile ? 0.6 : 1)})" fill="#fff" opacity="${period === "dhuhr" ? 0.95 : 0.8}">` +
        `<ellipse rx="44" ry="13"/><ellipse cx="-22" cy="-9" rx="22" ry="13"/><ellipse cx="14" cy="-13" rx="26" ry="15"/></g>`;
    }
  }

  return s;
}

// ---------- Suelo: colinas, árboles lejanos y césped ----------

// El suelo no cambia con la hora (el tinte de la capa de delante lo colorea),
// así que se dibuja una sola vez por formato y se guarda.
const groundCache = new Map<SceneVariant, string>();

export function groundMarkup(variant: SceneVariant) {
  const cached = groundCache.get(variant);
  if (cached) return cached;

  const { w, h, horizon: hz, mobile } = SIZES[variant];
  const rand = random(21);
  // 0 en el horizonte y 1 abajo del todo: lo de abajo se dibuja más grande (perspectiva)
  const depth = (y: number) => (y - hz) / (h - hz);
  const grow = (y: number) => (mobile ? 0.21 : 0.3) + depth(y) * (mobile ? 0.8 : 1.1);

  // Colinas
  let s =
    `<path d="M0 ${hz - 70} C${w * 0.18} ${hz - 112} ${w * 0.38} ${hz - 34} ${w * 0.6} ${hz - 74} S${w * 0.9} ${hz - 100} ${w} ${hz - 56} V${hz + 40} H0Z" fill="#e4e9db"/>` +
    `<path d="M0 ${hz - 36} C${w * 0.25} ${hz - 70} ${w * 0.5} ${hz - 12} ${w * 0.75} ${hz - 44} S${w} ${hz - 24} ${w} ${hz - 34} V${hz + 40} H0Z" fill="#d5e1cf"/>`;

  // Árboles redondos, lejanos y apagados, sobre las colinas
  for (let i = 0; i < (mobile ? 9 : 22); i++) {
    const x = rand() * w;
    const y = hz - 38 + rand() * 30;
    const k = 0.6 + rand() * 0.6;
    s +=
      `<g transform="translate(${r1(x)} ${r1(y)}) scale(${r1(k)})">` +
      `<rect x="-1.2" y="-4" width="2.4" height="12" fill="#a9b79f"/>` +
      `<ellipse cx="0" cy="-12" rx="9" ry="13" fill="${i % 2 ? "#bccdb4" : "#aec2a8"}"/></g>`;
  }

  // El césped: un degradado y, encima, briznas y puntitos blancos
  s +=
    `<defs><linearGradient id="grass-${variant}" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#d3e3cb"/><stop offset=".45" stop-color="#b9d3b1"/><stop offset="1" stop-color="#97ba91"/></linearGradient></defs>` +
    `<rect y="${hz - 8}" width="${w}" height="${h - hz + 8}" fill="url(#grass-${variant})"/>`;

  const grassColors = ["#86ad82", "#a9c9a2", "#7fa57b", "#c1dcb9"];
  const blades = mobile ? 420 : 900;
  for (let i = 0; i < blades; i++) {
    const y = hz + 8 + rand() * (h - hz - 8);
    const x = rand() * w;
    const k = grow(y);
    const length = 5 + 15 * k;
    s += `<path d="M${r1(x)} ${r1(y)}q${r1(rand() * 4 - 2)} ${r1(-length / 2)} ${r1(rand() * 6 - 3)} ${r1(-length)}" stroke="${grassColors[i % 4]}" stroke-width="${r1(0.8 + k * 0.9)}" fill="none" stroke-linecap="round" opacity=".75"/>`;
  }

  const flecks = ["#fff", "#fbe9ee", "#fdf3c9"];
  for (let i = 0; i < (mobile ? 55 : 150); i++) {
    const y = hz + 10 + rand() * (h - hz - 10);
    const x = rand() * w;
    s += dot(x, y, 0.9 + grow(y) * 1.3, flecks[i % 3]);
  }

  // Seto en el horizonte
  const hedge = ["#a9c4a6", "#97b79a", "#b6cdb2"];
  for (let x = -10; x < w + 20; x += mobile ? 16 : 22) {
    s += dot(
      x,
      hz + 2,
      (13 + rand() * 8) * (mobile ? 0.8 : 1),
      hedge[Math.floor(rand() * 3)],
    );
  }

  groundCache.set(variant, s);
  return s;
}

// ---------- Capa de delante: briznas grandes, tinte de la hora y luciérnagas ----------

// El tinte de la hora (color y modo de mezcla), para quien dibuje cosas por su
// cuenta encima del paisaje y quiera que "tomen" la misma luz.
export function periodTint(period: SkyPeriod) {
  const { tint, blend } = STYLES[period];
  return tint ? { color: tint, blend } : null;
}

// Con part = "blades" solo salen las briznas, sin tinte ni luciérnagas: sirve para
// ponerlas por encima de un personaje sin que el tinte lo coloree también.
export function frontMarkup(
  variant: SceneVariant,
  period: SkyPeriod,
  part: "all" | "blades" = "all",
) {
  const { w, h, horizon: hz, mobile } = SIZES[variant];
  const style = STYLES[period];
  const rand = random(333);
  const grow = (y: number) =>
    (mobile ? 0.21 : 0.3) + ((y - hz) / (h - hz)) * (mobile ? 0.8 : 1.1);

  // Briznas altas en primer plano, más largas hacia los lados que en el centro
  let s = "";
  const blades = mobile ? 45 : 110;
  const colors = ["#6f9a6c", "#7fa57b", "#5f8a5e"];
  for (let i = 0; i < blades; i++) {
    const x = rand() * w;
    const base = (mobile ? 26 : 40) + rand() * (mobile ? 40 : 70) * Math.min(1, (h - hz) / 450 + 0.3);
    const edge = Math.abs(x - w / 2) / (w / 2);
    const length = base * (0.6 + edge * 0.8);
    s += `<path d="M${r1(x)} ${h + 4}q${r1(rand() * 14 - 7)} ${r1(-length * 0.5)} ${r1(rand() * 20 - 10)} ${r1(-length)}" stroke="${colors[i % 3]}" stroke-width="${r1(2 + rand() * 2.4)}" fill="none" stroke-linecap="round"/>`;
  }

  if (part === "blades") return s;

  // El tinte de la hora, por encima de todo
  if (style.tint) {
    s += `<rect width="${w}" height="${h}" fill="${style.tint}" style="mix-blend-mode:${style.blend}"/>`;
  }

  // De noche, luciérnagas
  if (style.moon) {
    s += `<defs><radialGradient id="firefly-${variant}"><stop offset="0" stop-color="#ffd98a" stop-opacity=".85"/><stop offset=".5" stop-color="#ffc766" stop-opacity=".28"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient></defs>`;
    const fireflies = random(77);
    for (let i = 0; i < (mobile ? 18 : 34); i++) {
      const y = hz + 30 + fireflies() * (h - hz - 40);
      const x = fireflies() * w;
      const k = grow(y);
      s +=
        `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(10 + 14 * k)}" fill="url(#firefly-${variant})" opacity=".55" style="mix-blend-mode:screen"/>` +
        `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(1.4 + 1.6 * k)}" fill="#fff8c4"/>`;
    }
  }

  return s;
}
