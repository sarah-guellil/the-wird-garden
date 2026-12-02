// Cómo se organiza una sesión de memorizar (sin interfaz, fácil de probar).
//
// La sesión es una lista de "unidades" de trabajo, una detrás de otra:
// - aleya corta: la aleya entera con el 6446
// - aleya larga: cada trozo con el 6446 y, al final, la aleya entera de memoria
// - al terminar una sura: la sura entera de memoria y, si queda más, elegir si seguir hoy
// - al acabar cada tercio: enlazarlo; y desde el segundo, enlazar todo lo de hoy seguido
import type { Ayah } from "./quran";
import { SURAHS, surahPages } from "./surahs";

export type Step = { kind: "read" | "memory"; count: number };

// Todas las unidades llevan ayahIndex: la aleya en la que "estás" mientras la haces
// (para las que abarcan varias aleyas, la última).
export type Unit =
  | { type: "ayah"; ayahIndex: number; steps: Step[] } // aleya corta, con el 6446
  | {
      type: "piece";
      ayahIndex: number;
      piece: number;
      pieces: number;
      steps: Step[];
    } // trozo de una aleya larga
  | { type: "join"; ayahIndex: number; steps: Step[] } // aleya larga entera, tras sus trozos
  | { type: "surah"; ayahIndex: number; surah: number; steps: Step[] } // la sura entera, al terminarla
  | { type: "choice"; ayahIndex: number; surah: number; steps: Step[] } // ¿seguir hoy o mañana?
  | {
      type: "link";
      ayahIndex: number;
      from: number;
      to: number;
      steps: Step[];
    }; // aleyas [from, to) seguidas

export const METHOD_6446: Step[] = [
  { kind: "read", count: 6 },
  { kind: "memory", count: 4 },
  { kind: "read", count: 4 },
  { kind: "memory", count: 6 },
];
const recite = (count: number): Step[] => [{ kind: "memory", count }];

// A partir de cuántas palabras una aleya se considera larga y se trocea
const LONG_AYAH = 20;
// Marcas de pausa del Corán (ۖ ۗ ۘ ۙ ۚ ۛ ۜ): ahí se puede parar, así que ahí cortamos
const PAUSE = /[\u06D6-\u06DC]/;

// Trocea una aleya larga en frases, cortando en sus pausas.
// Devuelve grupos de palabras. Una aleya corta es un solo grupo.
export function splitAyah(words: string[]): string[][] {
  if (words.length <= LONG_AYAH) return [words];

  const pieces: string[][] = [];
  let piece: string[] = [];
  words.forEach((word) => {
    piece.push(word);
    // Cortamos en una pausa si el trozo ya tiene unas cuantas palabras,
    // o a la fuerza si se hace demasiado largo (por si la aleya no tiene pausas)
    if ((piece.length >= 6 && PAUSE.test(word)) || piece.length >= 14) {
      pieces.push(piece);
      piece = [];
    }
  });
  if (piece.length > 0) pieces.push(piece);

  // Un último trozo muy corto (menos de 4 palabras) se une al anterior
  const last = pieces.at(-1)!;
  if (pieces.length > 1 && last.length < 4)
    pieces.splice(-2, 2, [...pieces.at(-2)!, ...last]);
  return pieces;
}

// Las palabras de cada aleya, en texto
export const ayahWords = (ayah: Ayah) => ayah.words.map((w) => w.text);

// Cuántas veces se recita una sura entera al terminarla:
// 3 si tiene hasta 3 páginas; 1 si es más larga (el repaso diario hace el resto)
export function surahRepeats(surah: number) {
  const [start, end] = surahPages(surah);
  return end - start <= 3 ? 3 : 1;
}

// Construye la lista de unidades de la sesión.
// partSizes dice cuántas aleyas tiene cada tercio de hoy, en orden (por ejemplo [8, 5]).
export function buildSession(
  ayahs: Ayah[],
  partSizes = [ayahs.length],
): Unit[] {
  const units: Unit[] = [];
  let start = 0;

  partSizes.forEach((size, part) => {
    const end = start + size;

    for (let ayahIndex = start; ayahIndex < end; ayahIndex++) {
      const ayah = ayahs[ayahIndex];
      const pieces = splitAyah(ayahWords(ayah));
      if (pieces.length === 1) {
        units.push({ type: "ayah", ayahIndex, steps: METHOD_6446 });
      } else {
        pieces.forEach((_, piece) =>
          units.push({
            type: "piece",
            ayahIndex,
            piece,
            pieces: pieces.length,
            steps: METHOD_6446,
          }),
        );
        units.push({ type: "join", ayahIndex, steps: recite(3) });
      }

      // ¿Era la última aleya de su sura? Entonces, la sura entera de memoria…
      if (ayah.number === SURAHS[ayah.surah - 1].ayahs) {
        units.push({
          type: "surah",
          ayahIndex,
          surah: ayah.surah,
          steps: recite(surahRepeats(ayah.surah)),
        });
        // …y si todavía queda algo para hoy, eliges si seguir o dejarlo para mañana
        if (ayahIndex < ayahs.length - 1)
          units.push({
            type: "choice",
            ayahIndex,
            surah: ayah.surah,
            steps: [],
          });
      }
    }

    // Enlazar el tercio (si tiene más de una aleya)…
    if (size > 1)
      units.push({
        type: "link",
        ayahIndex: end - 1,
        from: start,
        to: end,
        steps: recite(3),
      });
    // …y desde el segundo tercio, todo lo de hoy seguido (1 y 2; luego la página entera)
    if (part > 0)
      units.push({
        type: "link",
        ayahIndex: end - 1,
        from: 0,
        to: end,
        steps: recite(3),
      });

    start = end;
  });
  return units;
}