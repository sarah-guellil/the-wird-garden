import Link from "next/link";
import { Suspense } from "react";
import { LearnSession } from "@/components/learn/LearnSession";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { ayahsInPortion, partsPerPage, portionFrom } from "@/lib/portion";
import {
  getAyahPage,
  getPageAudio,
  getPageAyahs,
  getRecitation,
  getTranslation,
  type Ayah,
} from "@/lib/quran";
import type { Method } from "@/lib/plan";

// Memorizar: /es/learn?from=78:10&method=third&perDay=1
// "from" es la aleya por la que vas; el servidor busca su página y el trozo que toca.
// (También funciona la forma antigua, con ?page=582&part=1.)
// Los datos del Corán se piden en el servidor (aquí), y la sesión interactiva va en <LearnSession>.
export default function LearnPage({
  searchParams,
}: PageProps<"/[lang]/learn">) {
  return (
    // Suspense: mientras llegan los datos de la API se ve el mensaje de carga
    <Suspense fallback={<Loading />}>
      <LearnContent searchParams={searchParams} />
    </Suspense>
  );
}

async function Loading() {
  const t = await getDictionary();
  return (
    <p className="flex flex-1 items-center justify-center py-20 text-ink-soft">
      {t.learn.loading}
    </p>
  );
}

const METHODS: Method[] = ["ayah", "third", "page"];

async function LearnContent({
  searchParams,
}: Pick<PageProps<"/[lang]/learn">, "searchParams">) {
  const params = await searchParams;
  const t = await getDictionary();
  const locale = await getLocale();

  // Leemos y comprobamos lo que viene en la URL
  const from =
    typeof params.from === "string" && /^\d{1,3}:\d{1,3}$/.test(params.from)
      ? params.from
      : null;
  const method = METHODS.includes(params.method as Method)
    ? (params.method as Method)
    : "third";
  const perDay = Math.max(1, Number(params.perDay) || 1);
  const page = Math.min(604, Math.max(1, Number(params.page) || 1));
  const part = Math.min(3, Math.max(1, Number(params.part) || 1));

  // Pedimos los datos. Si falla la API (sin claves, sin internet…), data se queda en null
  // y enseñamos un mensaje claro en vez de romper la página.
  let data: Awaited<ReturnType<typeof loadPortion>> | null = null;
  try {
    data = await loadPortion(locale, { from, page, part }, method, perDay);
  } catch (error) {
    console.error(error);
  }

  if (!data) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-6 py-20 text-center">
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

  const fill = (text: string, vars: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""));
  const partInfo =
    method === "third"
      ? {
          label: fill(t.learn.partOf, { n: data.part, total: partsPerPage(method) }),
          n: data.part,
          total: partsPerPage(method),
        }
      : null;

  return (
    // key: si cambia el trozo (por ejemplo, con "Memorizar más"), la sesión empieza de cero
    <LearnSession
      key={`${data.page}-${data.ayahs[0].key}`}
      t={t.learn}
      locale={locale}
      page={data.page}
      part={partInfo}
      method={method}
      perDay={perDay}
      ayahs={data.ayahs}
      translator={data.translation?.name ?? null}
      reciter={data.reciter}
    />
  );
}

// Trae las aleyas de la página, se queda con las del trozo que toca y les añade el audio
async function loadPortion(
  locale: string,
  where: { from: string | null; page: number; part: number },
  method: Method,
  perDay: number,
) {
  const translation = await getTranslation(locale);
  const page = where.from ? await getAyahPage(where.from) : where.page;
  const all = await getPageAyahs(page, translation?.id ?? null);

  let ayahs: Ayah[];
  let part = where.part;
  if (where.from) {
    ({ ayahs, part } = portionFrom(all, method, where.from, perDay));
  } else {
    ayahs = ayahsInPortion(all, method, part, perDay);
  }
  if (ayahs.length === 0)
    throw new Error("Esta parte de la página no tiene aleyas");

  // El audio es un extra: si falla, se puede memorizar igual (sin el botón de escuchar)
  let reciter: string | null = null;
  try {
    const recitation = await getRecitation();
    if (recitation) {
      const audio = await getPageAudio(page, recitation.id);
      // Copias nuevas de cada aleya con su audio (no tocamos lo que viene de la caché)
      ayahs = ayahs.map((a) => ({ ...a, audio: audio[a.key] ?? null }));
      reciter = recitation.name;
    }
  } catch (error) {
    console.error(error);
  }
  return { ayahs, translation, reciter, page, part };
}