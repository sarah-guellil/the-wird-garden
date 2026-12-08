import { MyGarden } from "@/components/garden/MyGarden";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

// Mi jardín: lo que has comprado en la boutique y ya está plantado
export default async function GardenPage() {
  const t = await getDictionary();
  const locale = await getLocale();
  return <MyGarden t={t.myGarden} locale={locale} />;
}
