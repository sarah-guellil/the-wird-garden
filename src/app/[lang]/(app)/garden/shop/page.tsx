import { Shop } from "@/components/garden/Shop";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

// La boutique de Yasmin: se compran sobres de semillas con las semillas ganadas
export default async function ShopPage() {
  const t = await getDictionary();
  const locale = await getLocale();
  return <Shop t={t.shop} names={t.flowers} zones={t.myGarden.zones} locale={locale} />;
}
