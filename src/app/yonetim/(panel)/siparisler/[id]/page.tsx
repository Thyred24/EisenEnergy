import { notFound } from "next/navigation";
import { OrderDetailView } from "@/features/admin/AdminViews";
import { requireAdminPage } from "@/lib/auth/server";
import { getStore } from "@/lib/store/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const order = (await getStore().all("orders")).find((o) => o.id === id);
  if (!order) notFound();
  return <OrderDetailView order={order} />;
}
