import { ProgressView } from "@/components/progress/ProgressView";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

// Progreso: la flor del Corán, con un pétalo por sura
export default async function ProgressPage() {
  const t = await getDictionary();
  const locale = await getLocale();
  return <ProgressView t={t.progress} locale={locale} />;
}