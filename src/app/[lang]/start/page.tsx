import { Onboarding } from "@/components/onboarding/Onboarding";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

// Cuestionario inicial: Aya hace unas preguntas y prepara el plan.
// Ocupa la pantalla entera (con su propia cabecera), como la portada.
export default async function StartPage() {
  const t = await getDictionary();
  const locale = await getLocale();

  return <Onboarding t={t.onboarding} flowers={t.flowers} locale={locale} />;
}
