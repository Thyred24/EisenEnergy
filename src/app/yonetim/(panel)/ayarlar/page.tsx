import { SettingsView } from "@/features/admin/AdminViews";
import { requireAdminPage } from "@/lib/auth/server";
import { getStore } from "@/lib/store/server";
import { integrationStatus } from "@/lib/server";

export default async function Page() {
  await requireAdminPage();
  const store = getStore();
  const [emailLog, audit] = await Promise.all([store.all("emailLog"), store.all("audit")]);
  return <SettingsView integrations={integrationStatus()} emailLog={emailLog} audit={audit} />;
}
