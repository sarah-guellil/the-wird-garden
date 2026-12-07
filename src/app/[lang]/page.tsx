import Image from "next/image";
import Link from "next/link";
import { AyaFull } from "@/components/characters/AyaFull";
import { PLANTS } from "@/components/garden/SeedlingPlant";
import { HeroScene } from "@/components/landing/HeroScene";
import {
  BlossomTree,
  Daisy,
  Hydrangea,
  Lavender,
  Rose,
  Tulip,
  Violet,
} from "@/components/garden/plants";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SproutIcon, WateringCanIcon } from "@/components/today/TodayParts";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

// Las plantas de "Cada sura, una planta": una o dos por tarjeta, de la más pequeña a la más grande.
// height es la altura en píxeles de cada una, y viewBox, la caja que la encuadra.
const gardenPlants = [
  [
    { el: <Daisy />, viewBox: "-20 -56 40 60", height: 92 },
    { el: <Violet />, viewBox: "-14 -40 28 44", height: 66 },
  ],
  [
    { el: <Rose />, viewBox: "-24 -72 48 76", height: 112 },
    { el: <Tulip />, viewBox: "-16 -72 32 76", height: 112 },
  ],
  [
    { el: <Hydrangea />, viewBox: "-34 -66 68 70", height: 100 },
    { el: <Lavender />, viewBox: "-18 -56 36 60", height: 90 },
  ],
  [{ el: <BlossomTree />, viewBox: "-56 -146 112 150", height: 170 }],
];

// Iconos de las funcionalidades (trazo fino, como los de la app)
const featureIcons = [
  <path key="plan" d="M4 6h16M4 12h16M4 18h10" />,
  <g key="audio">
    <path d="M5 9v6h4l5 4V5L9 9Z" />
    <path d="M17 9a4 4 0 0 1 0 6" />
  </g>,
  <g key="eye">
    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
    <path d="M4 4l16 16" />
  </g>,
  <path key="chat" d="M5 6h14v10H9l-4 4Z" />,
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm font-semibold tracking-[0.2em] text-mauve uppercase">
      {children}
    </p>
  );
}

function PrimaryButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-3 rounded-2xl bg-rose-deep px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-rose-deep/30 transition hover:-translate-y-0.5 hover:shadow-xl sm:px-8 sm:py-4 sm:text-lg"
    >
      {children}
      <span aria-hidden="true">→</span>
    </Link>
  );
}

// La ola que une una sección con la de arriba: se pinta del color de esa sección
function Wave({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`absolute inset-x-0 z-20 -top-[49px] h-[50px] w-full md:-top-[89px] md:h-[90px] ${className}`}
    >
      <path d="M0 90C220 20 460 80 740 38S1200 10 1440 58V90Z" fill="currentColor" />
    </svg>
  );
}

export default async function Home() {
  const t = await getDictionary();
  const locale = await getLocale();
  const appHref = `/${locale}/start`;

  return (
    <div className="min-h-screen">
      {/* Cabecera, sobre el cielo. El cielo es siempre claro, así que aquí los colores no cambian con el modo oscuro. */}
      <header className="absolute inset-x-0 top-0 z-20 mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:h-24 sm:px-10">
        <Link href={`/${locale}`} className="flex items-center gap-3 text-[#3d2b33]">
          <Image src="/logo.jpg" alt="" width={48} height={48} className="size-9 rounded-xl sm:size-12" priority />
          <div>
            <p className="font-display text-xl leading-none whitespace-nowrap sm:text-2xl">The Wird Garden</p>
            <p className="mt-1 hidden text-xs tracking-[0.15em] text-[#7a6670] uppercase sm:block">
              {t.header.tagline}
            </p>
          </div>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-5">
          <a
            href="#how-it-works"
            className="hidden font-semibold text-[#5b4650] transition-colors hover:text-[#3d2b33] md:block"
          >
            {t.header.howItWorks}
          </a>
          <div className="rounded-full bg-white/75 backdrop-blur [&_a]:text-[#7a6670]">
            <LanguageSwitcher current={locale} />
          </div>
          <Link href={appHref} className="hidden font-semibold text-[#ad5c76] transition-colors hover:text-[#3d2b33] sm:block">
            {t.header.signIn}
          </Link>
        </nav>
      </header>

      <main>
        {/* Portada: ocupa la pantalla entera. El jardín crece de izquierda a derecha. */}
        <section className="relative flex min-h-svh flex-col overflow-hidden">
          <HeroScene
            variant="heroWide"
            className="absolute inset-0 hidden h-full w-full md:block"
          />
          <HeroScene
            variant="heroTall"
            className="absolute inset-0 h-full w-full md:hidden"
          />

          <div className="relative z-10 mx-auto w-full max-w-4xl px-6 pt-24 text-center text-[#3d2b33] sm:pt-28">
            <p lang="ar" dir="rtl" className="font-display text-2xl leading-loose text-[#9a7f8c] lg:text-4xl">
              مِنَ الوِرْدِ إِلَى الوَرْدِ
            </p>
            <h1 className="mt-1 font-display text-[2.4rem] leading-[1.06] [text-shadow:0_2px_0_rgba(255,255,255,0.6)] sm:text-6xl lg:text-[5rem]">
              {t.hero.titleStart}
              <br />
              <em className="text-[#ad5c76]">{t.hero.titleEnd}</em>
            </h1>
            <div className="mt-[max(3.5rem,calc(50svh-21rem))] sm:mt-20">
              <PrimaryButton href={appHref}>{t.hero.cta}</PrimaryButton>
            </div>
          </div>

          {/* Aya, de pie en el jardín (en el móvil, más pequeña) */}
          <div className="pointer-events-none absolute right-[2%] bottom-1 z-10 hidden flex-col items-center md:flex lg:right-[4%]">
            {/* Aya crece o se encoge con la altura de la pantalla */}
            <div className="[&_svg]:h-[clamp(300px,50svh,520px)] [&_svg]:w-auto">
              <AyaFull height={440} />
            </div>
          </div>
          <div className="pointer-events-none absolute right-2 bottom-1 z-10 md:hidden">
            <AyaFull height={230} />
          </div>
        </section>

        {/* Recita. Recuerda. Florece. */}
        <section id="how-it-works" className="relative bg-background py-16 md:py-28">
          <Wave className="text-background" />
          <div className="mx-auto max-w-6xl px-6 text-center">
            <Eyebrow>{t.steps.eyebrow}</Eyebrow>
            <h2 className="mt-3 font-display text-4xl md:text-6xl">{t.steps.title}</h2>
            <ol className="mt-10 grid gap-5 text-start md:mt-14 md:grid-cols-3">
              {t.steps.items.map((step, i) => (
                <li
                  key={step.title}
                  className="rounded-[2rem] border-[1.5px] border-border bg-surface p-6 shadow-[0_10px_30px_rgba(120,80,90,0.08)] md:p-8"
                >
                  <div className="flex h-28 items-end justify-center md:h-32">
                    {i === 0 && <SproutIcon size={112} />}
                    {i === 1 && <WateringCanIcon size={112} />}
                    {i === 2 && (
                      <svg viewBox="-20 -76 40 80" height="112" aria-hidden="true">
                        <Tulip />
                      </svg>
                    )}
                  </div>
                  <span className="font-display text-5xl leading-none text-rose">{i + 1}</span>
                  <h3 className="mt-2 font-display text-3xl">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Cada sura, una planta */}
        <section className="relative bg-gradient-to-b from-background to-rose-soft py-16 md:py-28">
          <Wave className="text-background" />
          <div className="mx-auto max-w-6xl px-6 text-center">
            <Eyebrow>{t.garden.eyebrow}</Eyebrow>
            <h2 className="mt-3 font-display text-4xl md:text-6xl">{t.garden.title}</h2>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
              {t.garden.text}
            </p>
            <dl className="mt-10 grid grid-cols-2 gap-3 md:mt-14 md:gap-5 lg:grid-cols-4">
              {t.garden.items.map((item, i) => (
                <div
                  key={item.unit}
                  className="flex min-w-0 flex-col items-center rounded-[2rem] border-[1.5px] border-border bg-surface px-3 py-5 shadow-[0_10px_30px_rgba(120,80,90,0.08)] md:px-5 md:py-6"
                >
                  <div className="flex h-44 w-full items-end justify-center gap-1">
                    {gardenPlants[i].map((plant, j) => (
                      <svg
                        key={j}
                        viewBox={plant.viewBox}
                        style={{ height: plant.height }}
                        className="max-w-[48%] min-w-0"
                        aria-hidden="true"
                      >
                        {plant.el}
                      </svg>
                    ))}
                  </div>
                  <dt className="mt-3 text-sm text-ink-soft">{item.unit}</dt>
                  <dd className="mt-1 font-display text-xl md:text-2xl">{item.becomes}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Del wird al ward */}
        <section className="relative bg-rose-soft py-16 md:py-28">
          <Wave className="text-rose-soft" />
          <div className="mx-auto max-w-4xl px-6 text-center">
            <Eyebrow>{t.name.eyebrow}</Eyebrow>
            <h2 className="mt-3 font-display text-4xl md:text-6xl">{t.name.title}</h2>
            <div className="mt-10 flex items-center justify-center gap-2 md:mt-12 md:gap-8">
              <div className="max-w-[340px] flex-1 rounded-[2rem] bg-surface p-5 shadow-[0_10px_30px_rgba(120,80,90,0.08)] md:p-8">
                <p lang="ar" className="pt-2 font-display text-5xl leading-[1.7] text-mauve md:text-7xl">وِرْد</p>
                <p className="font-display text-2xl italic">wird</p>
                <p className="mt-1 text-sm text-ink-soft">{t.name.wirdLabel}</p>
              </div>
              <svg
                viewBox="0 0 110 40"
                className="h-10 w-10 shrink-0 text-rose md:w-[110px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 22C30 4 70 4 100 20" strokeDasharray="2 8" />
                <path d="M90 12l12 9-14 4" />
              </svg>
              <div className="max-w-[340px] flex-1 rounded-[2rem] bg-surface p-5 shadow-[0_10px_30px_rgba(120,80,90,0.08)] md:p-8">
                <p lang="ar" className="pt-2 font-display text-5xl leading-[1.7] text-rose-deep md:text-7xl">وَرْد</p>
                <p className="font-display text-2xl italic">ward</p>
                <p className="mt-1 text-sm text-ink-soft">{t.name.wardLabel}</p>
              </div>
            </div>
            <p className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-ink">
              {t.name.text}
            </p>
          </div>
        </section>

        {/* Funcionalidades */}
        <section className="relative bg-surface py-16 md:py-28">
          <Wave className="text-surface" />
          <div className="mx-auto max-w-5xl px-6 text-center">
            <Eyebrow>{t.features.eyebrow}</Eyebrow>
            <h2 className="mt-3 font-display text-4xl md:text-6xl">{t.features.title}</h2>
            <div className="mt-10 grid gap-x-12 text-start md:mt-14 md:grid-cols-2">
              {t.features.items.map((f, i) => (
                <div key={f.title} className="flex gap-4 border-t-[1.5px] border-border py-5">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rose-soft">
                    <svg
                      viewBox="0 0 24 24"
                      width="26"
                      height="26"
                      fill="none"
                      stroke="var(--rose-deep)"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {featureIcons[i]}
                    </svg>
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold">{f.title}</h3>
                    <p className="mt-1 leading-relaxed text-ink-soft">{f.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Planta el Corán en tu corazón: cierre con una hilera de flores */}
        <section className="relative flex h-[26rem] flex-col items-center overflow-hidden bg-gradient-to-b from-surface via-[#e4efdc] to-[#b9d3b1] pt-14 text-center text-ink md:h-[32rem] md:pt-20">
          <Wave className="text-surface" />
          <div className="relative z-10 px-6">
            <h2 className="font-display text-4xl leading-tight md:text-6xl">
              {t.closing.titleStart}
              <br />
              <em className="text-rose-deep">{t.closing.titleEnd}</em>
            </h2>
            <div className="mt-6 md:mt-9">
              <PrimaryButton href={appHref}>{t.hero.cta}</PrimaryButton>
            </div>
          </div>
          <svg
            viewBox="0 0 1440 190"
            preserveAspectRatio="xMidYMax slice"
            className="absolute inset-x-0 bottom-0 h-36 w-full md:h-48"
            aria-hidden="true"
          >
            {Array.from({ length: 16 }, (_, i) => (
              <g
                key={i}
                transform={`translate(${((i + 0.5) / 16) * 1440} ${186 - (i % 3) * 10}) scale(${1.5 + (i % 4) * 0.2})`}
              >
                {PLANTS[(["daisy", "tulip", "rose", "violet", "lavender", "tulipMauve", "hydrangea", "daisy"] as const)[(i * 5) % 8]]}
              </g>
            ))}
          </svg>
        </section>
      </main>

      {/* Pie */}
      <footer className="bg-[#b9d3b1] text-[#3f5a40]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6 text-sm">
          <p>The Wird Garden · 2026</p>
          <a
            href="https://github.com/sarah-guellil/the-wird-garden"
            className="transition-colors hover:text-[#3d2b33]"
          >
            {t.footer.source}
          </a>
        </div>
      </footer>
    </div>
  );
}
