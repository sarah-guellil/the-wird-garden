// El contador de repeticiones: un botón grande con el número de toques y "Toca".
// Al llegar a la meta se queda en una ✓ verde.

type Props = {
  reps: number; // repeticiones hechas en este paso
  count: number; // repeticiones que pide el paso
  finished: boolean; // ya no queda nada por repetir
  label: string; // "Toca" / "Toca al decirla"
  onTap: () => void;
};

export function RepCounter({ reps, count, finished, label, onTap }: Props) {
  return (
    <button
      type="button"
      onClick={onTap}
      disabled={finished}
      aria-label={finished ? undefined : `${reps} / ${count} · ${label}`}
      className="flex h-24 min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-3xl border-[1.5px] border-rose/40 bg-surface/90 shadow-[0_10px_22px_rgba(173,92,118,.22)] backdrop-blur transition-transform active:scale-95 disabled:border-sage/60 sm:w-44 sm:flex-none"
    >
      {finished ? (
        <span className="font-display text-4xl text-sage">✓</span>
      ) : (
        <>
          <span className="font-display text-3xl leading-none whitespace-nowrap">
            {reps} / {count}
          </span>
          <span className="rounded-full bg-rose-deep px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-surface">
            {label}
          </span>
        </>
      )}
    </button>
  );
}
