import { ProductsAdminView } from "@/features/admin/AdminViews";
import { requireAdminPage } from "@/lib/auth/server";
import { getStore } from "@/lib/store/server";
import { getLocale } from "@/i18n/server";
import { getCatalog } from "@/lib/services/catalog";

export default async function Page() {
  const user = await requireAdminPage();
  return <ProductsAdminView products={await getCatalog(getStore(), { includeUnpublished: true, locale: await getLocale() })} canEdit={user.role !== "engineer"} />;
}
