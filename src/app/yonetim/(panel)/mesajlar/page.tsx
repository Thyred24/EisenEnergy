import { MessagesView } from "@/features/admin/AdminViews";
import { requireAdminPage } from "@/lib/auth/server";
import { getStore } from "@/lib/store/server";

export default async function Page() {
  await requireAdminPage();
  return <MessagesView messages={await getStore().all("messages")} />;
}
