import Link from "next/link";
import { Suspense } from "react";
import { LearnSession } from "@/components/learn/LearnSession";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { ayahsInPortion, nextThird, portionFrom } from "@/lib/portion";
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
    <div className="flex flex-1 items-center justify-center py-20">
      <p className="rounded-full bg-surface/80 px-5 py-2 text-ink-soft backdrop-blur">
        {t.learn.loading}
      </p>
    </div>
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
      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="max-w-md rounded-3xl bg-surface/85 p-8 text-center shadow-sm backdrop-blur">
          <h1 className="font-display text-3xl">{t.learn.error.title}</h1>
          <p className="mt-3 text-ink-soft">{t.learn.error.text}</p>
          <Link
            href={`/${locale}/today`}
            className="mt-6 inline-block font-semibold text-rose-deep"
          >
            ← {t.learn.back}
          </Link>
        </div>
      </div>
    );
  }

  return (
    // key: si cambia el trozo (por ejemplo, con "Memorizar más"), la sesión empieza de cero
    <LearnSession
      key={data.parts[0].ayahs[0].key}
      t={t.learn}
      locale={locale}
      method={method}
      perDay={perDay}
      parts={data.parts}
      translator={data.translation?.name ?? null}
      reciter={data.reciter}
    />
  );
}

// Lo que toca hoy, en tercios. Cada tercio es { page, part, ayahs }.
// - Por aleyas: un solo trozo, desde la aleya que toca.
// - Por tercios: el tercio de esa aleya y, si son 2 al día, el siguiente.
// - Por páginas: los 3 tercios de su página (y los de la siguiente, si son 2 páginas).
async function loadPortion(
  locale: string,
  where: { from: string | null; page: number; part: number },
  method: Method,
  perDay: number,
) {
  const translation = await getTranslation(locale);
  const firstPage = where.from ? await getAyahPage(where.from) : where.page;

  // Las páginas que hagan falta, cada una pedida una sola vez
  const pages = new Map<number, Ayah[]>();
  const pageAyahs = async (page: number) => {
    if (!pages.has(page))
      pages.set(page, await getPageAyahs(page, translation?.id ?? null));
    return pages.get(page)!;
  };

  // Qué tercios tocan: [página, tercio]
  let wanted: [number, number][];
  let parts: { page: number; part: number | null; ayahs: Ayah[] }[] = [];
  if (method === "ayah") {
    const all = await pageAyahs(firstPage);
    const portion = where.from
      ? portionFrom(all, method, where.from, perDay).ayahs
      : ayahsInPortion(all, method, where.part, perDay);
    parts = [{ page: firstPage, part: null, ayahs: portion }];
    wanted = [];
  } else if (method === "third") {
    const start = where.from
      ? portionFrom(await pageAyahs(firstPage), method, where.from, perDay).part
      : where.part;
    wanted = [[firstPage, start]];
    while (wanted.length < perDay) wanted.push(nextThird(...wanted.at(-1)!));
  } else {
    wanted = [];
    for (let i = 0; i < perDay; i++)
      wanted.push([firstPage + i, 1], [firstPage + i, 2], [firstPage + i, 3]);
  }

  for (const [page, part] of wanted) {
    if (page > 604) break;
    const ayahs = ayahsInPortion(await pageAyahs(page), "third", part, 1);
    parts.push({ page, part, ayahs });
  }
  parts = parts.filter((p) => p.ayahs.length > 0);
  if (parts.length === 0)
    throw new Error("Esta parte de la página no tiene aleyas");

  // El audio es un extra: si falla, se puede memorizar igual (sin el botón de escuchar)
  let reciter: string | null = null;
  try {
    const recitation = await getRecitation();
    if (recitation) {
      const audio: Record<string, string> = {};
      for (const page of new Set(parts.map((p) => p.page)))
        Object.assign(audio, await getPageAudio(page, recitation.id));
      // Copias nuevas de cada aleya con su audio (no tocamos lo que viene de la caché)
      parts = parts.map((p) => ({
        ...p,
        ayahs: p.ayahs.map((a) => ({ ...a, audio: audio[a.key] ?? null })),
      }));
      reciter = recitation.name;
    }
  } catch (error) {
    console.error(error);
  }
  return { parts, translation, reciter };
}