import { MyGarden } from "@/components/garden/MyGarden";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

// El patio de la fuente: la segunda zona del jardín, a la derecha del prado
export default async function CourtyardPage() {
  const t = await getDictionary();
  const locale = await getLocale();
  return <MyGarden t={t.myGarden} locale={locale} zone="courtyard" />;
}
