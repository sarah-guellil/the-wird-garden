// Qué trozo de la página toca memorizar (sin interfaz, fácil de probar).
import type { Ayah } from "./quran";
import type { Method } from "./plan";

const LINES_PER_PAGE = 15;

// Líneas de cada parte, según el método. Tercios: 1-5, 6-10, 11-15. 
export function portionLines(method: Method, part: number): [number, number] {
  if (method === "third") return [(part - 1) * 5 + 1, part * 5];
  return [1, LINES_PER_PAGE]; // página entera (y "por aleyas", que se filtra después)
}

// Cuántas partes tiene una página con cada método
export const partsPerPage = (method: Method) => (method === "third" ? 3 : 1);

// Las aleyas de esa parte. Regla A: una aleya partida entre dos partes va entera
// en la parte donde EMPIEZA. (Las aleyas muy largas se trocearán en la fase 3.)
export function ayahsInPortion(ayahs: Ayah[], method: Method, part: number, perDay: number): Ayah[] {
  // Si la página empieza con el final de una aleya de la página anterior, no la contamos aquí
  const onPage = ayahs.filter((a) => a.words.length > 0);
  if (method === "ayah") return onPage.slice((part - 1) * perDay, part * perDay);

  const [from, to] = portionLines(method, part);
  return onPage.filter((a) => {
    const firstLine = a.words[0].line;
    return firstLine >= from && firstLine <= to;
  });
}


// El trozo de hoy a partir de la aleya que toca ("from"):
// - por tercios: el tercio donde empieza esa aleya, entero (con lo que haya antes y después en él)
// - por aleyas: esa aleya y las siguientes de la página, hasta perDay
// - por página: la página entera
// Devuelve también la parte (el número de tercio), para la cabecera.
export function portionFrom(
  ayahs: Ayah[],
  method: Method,
  from: string,
  perDay: number,
): { ayahs: Ayah[]; part: number } {
  const onPage = ayahs.filter((a) => a.words.length > 0);
  const index = Math.max(
    0,
    onPage.findIndex((a) => a.key === from),
  );
  if (method === "ayah")
    return { ayahs: onPage.slice(index, index + perDay), part: 1 };
  if (method === "page") return { ayahs: onPage, part: 1 };
  const line = onPage[index]?.words[0].line ?? 1;
  const part = Math.min(3, Math.ceil(line / 5));
  return { ayahs: ayahsInPortion(ayahs, method, part, perDay), part };
}

// El tercio que viene después: el siguiente de la página, o el primero de la página siguiente
export const nextThird = (page: number, part: number): [number, number] =>
  part < 3 ? [page, part + 1] : [page + 1, 1];
