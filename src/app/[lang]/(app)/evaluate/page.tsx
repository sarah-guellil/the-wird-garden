import Link from "next/link";
import { Suspense } from "react";
import { EvaluateSession } from "@/components/evaluate/EvaluateSession";
import { EvaluateStart } from "@/components/evaluate/EvaluateStart";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { pagesOf } from "@/lib/evaluation";
import { getPageAyahs, getTranslation, type Ayah } from "@/lib/quran";

// Evaluación inicial: /es/evaluate?surah=112 (sura entera) o ?surah=2&page=5 (una página).
// Sin parámetros, la parte del cliente busca la siguiente parte pendiente (o enseña el resumen).
export default function EvaluatePage({
  searchParams,
}: PageProps<"/[lang]/evaluate">) {
  return (
    <Suspense fallback={<Loading />}>
      <EvaluateContent searchParams={searchParams} />
    </Suspense>
  );
}

async function Loading() {
  const t = await getDictionary();
  return (
    <p className="m-auto rounded-full bg-surface/85 px-5 py-2 text-ink-soft backdrop-blur">
      {t.learn.loading}
    </p>
  );
}

async function EvaluateContent({
  searchParams,
}: Pick<PageProps<"/[lang]/evaluate">, "searchParams">) {
  const params = await searchParams;
  const t = await getDictionary();
  const locale = await getLocale();

  const surah = Number(params.surah);
  const page = params.page ? Number(params.page) : null;
  const to = params.to ? Number(params.to) : null;

  // Sin una sura válida: que el navegador decida a dónde ir
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
    return <EvaluateStart t={t.evaluate} locale={locale} />;
  }

  // Pedimos las aleyas. Si falla la API, data se queda en null y avisamos.
  let data: Awaited<ReturnType<typeof loadPart>> | null = null;
  try {
    data = await loadPart(locale, surah, page, to);
  } catch (error) {
    console.error(error);
  }

  if (!data) {
    return (
      <div className="m-auto flex max-w-md flex-col items-center rounded-3xl bg-surface/90 p-8 text-center shadow-sm backdrop-blur">
        <h1 className="font-display text-3xl">{t.learn.error.title}</h1>
        <p className="mt-3 text-ink-soft">{t.learn.error.text}</p>
        <Link
          href={`/${locale}/today`}
          className="mt-6 font-semibold text-rose-deep"
        >
          ← {t.learn.back}
        </Link>
      </div>
    );
  }

  return (
    // key: al pasar a otra parte, la pantalla empieza de cero
    <EvaluateSession
      key={`${surah}-${page}-${to}`}
      t={t.evaluate}
      learn={t.learn}
      locale={locale}
      surah={surah}
      page={page}
      to={to}
      ayahs={data.ayahs}
      translator={data.translation?.name ?? null}
    />
  );
}

// Las aleyas de la parte: las de esa sura en esa página (o dos páginas), o la sura entera
async function loadPart(
  locale: string,
  surah: number,
  page: number | null,
  to: number | null,
) {
  const translation = await getTranslation(locale);
  const { pages: all, maybe } = pagesOf(surah);
  const pages = page
    ? [page, ...(to && to > page ? [to] : [])]
    : [...all, ...(maybe ? [maybe] : [])];

  // Una aleya que empieza en una página y acaba en la siguiente sale en las dos:
  // la juntamos en una sola, con todas sus palabras
  const ayahs = new Map<string, Ayah>();
  for (const p of pages) {
    for (const ayah of await getPageAyahs(p, translation?.id ?? null)) {
      if (ayah.surah !== surah) continue;
      const before = ayahs.get(ayah.key);
      ayahs.set(
        ayah.key,
        before ? { ...before, words: [...before.words, ...ayah.words] } : ayah,
      );
    }
  }
  if (ayahs.size === 0) throw new Error("Esta parte no tiene aleyas");
  return { ayahs: [...ayahs.values()], translation };
}