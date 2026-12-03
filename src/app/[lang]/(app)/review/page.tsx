import Link from "next/link";
import { Suspense } from "react";
import { ReviewSession } from "@/components/review/ReviewSession";
import { ReviewStart } from "@/components/review/ReviewStart";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { indexOf, pageOfIndex } from "@/lib/pages";
import { getPageAyahs, getTranslation, type Ayah } from "@/lib/quran";

// Repaso: /es/review?unit=p-582&from=78:1&to=78:30
// Sin parámetros, la parte del cliente busca el siguiente trozo que toca (o dice que ya has terminado).
export default function ReviewPage({ searchParams }: PageProps<"/[lang]/review">) {
  return (
    <Suspense fallback={<Loading />}>
      <ReviewContent searchParams={searchParams} />
    </Suspense>
  );
}

async function Loading() {
  const t = await getDictionary();
  return <p className="flex flex-1 items-center justify-center py-20 text-ink-soft">{t.learn.loading}</p>;
}

const KEY = /^\d{1,3}:\d{1,3}$/;

async function ReviewContent({ searchParams }: Pick<PageProps<"/[lang]/review">, "searchParams">) {
  const params = await searchParams;
  const t = await getDictionary();
  const locale = await getLocale();

  const unit = typeof params.unit === "string" ? params.unit : null;
  const from = typeof params.from === "string" && KEY.test(params.from) ? params.from : null;
  const to = typeof params.to === "string" && KEY.test(params.to) ? params.to : null;

  // Sin un trozo válido: que el navegador decida a dónde ir
  if (!unit || !from || !to || indexOf(from) < 0 || indexOf(to) < indexOf(from)) {
    return <ReviewStart t={t.review} locale={locale} />;
  }

  // Pedimos las aleyas. Si falla la API, data se queda en null y avisamos.
  let data: Awaited<ReturnType<typeof loadRange>> | null = null;
  try {
    data = await loadRange(locale, from, to);
  } catch (error) {
    console.error(error);
  }

  if (!data) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <h1 className="font-display text-3xl">{t.learn.error.title}</h1>
        <p className="mt-3 text-ink-soft">{t.learn.error.text}</p>
        <Link href={`/${locale}/today`} className="mt-6 font-semibold text-rose-deep">
          ← {t.learn.back}
        </Link>
      </div>
    );
  }

  return (
    // key: al pasar a otro trozo, la pantalla empieza de cero
    <ReviewSession
      key={unit}
      t={t.review}
      learn={t.learn}
      locale={locale}
      unitId={unit}
      ayahs={data.ayahs}
      translator={data.translation?.name ?? null}
    />
  );
}

// Las aleyas de "from" a "to", pidiendo las páginas en las que están
async function loadRange(locale: string, from: string, to: string) {
  const translation = await getTranslation(locale);
  const start = indexOf(from);
  const end = indexOf(to);

  // Una aleya que empieza en una página y acaba en la siguiente sale en las dos:
  // la juntamos en una sola, con todas sus palabras
  const ayahs = new Map<string, Ayah>();
  // (por eso pedimos también la página siguiente: ahí puede acabar la última aleya)
  const last = Math.min(604, pageOfIndex(end) + 1);
  for (let page = pageOfIndex(start); page <= last; page++) {
    for (const ayah of await getPageAyahs(page, translation?.id ?? null)) {
      const index = indexOf(ayah.key);
      if (index < start || index > end) continue;
      const before = ayahs.get(ayah.key);
      ayahs.set(ayah.key, before ? { ...before, words: [...before.words, ...ayah.words] } : ayah);
    }
  }
  if (ayahs.size === 0) throw new Error("Este trozo no tiene aleyas");
  return { ayahs: [...ayahs.values()], translation };
}