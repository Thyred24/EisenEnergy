import { DashboardView } from "@/features/admin/AdminViews";
import { requireAdminPage } from "@/lib/auth/server";
import { getStore } from "@/lib/store/server";
import { integrationStatus } from "@/lib/server";

export default async function Dashboard() {
  await requireAdminPage();
  const store = getStore();
  const [projects, orders, messages] = await Promise.all([store.all("projects"), store.all("orders"), store.all("messages")]);
  return <DashboardView projects={projects} orders={orders} messages={messages} integrations={integrationStatus()} />;
}
