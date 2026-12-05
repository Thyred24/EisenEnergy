import { AdminShell } from "@/features/admin/AdminShell";
import { requireAdminPage } from "@/lib/auth/server";
import { getStore } from "@/lib/store/server";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdminPage();
  const store = getStore();
  const [projects, orders, messages] = await Promise.all([store.all("projects"), store.all("orders"), store.all("messages")]);
  const counts = {
    projects: projects.filter((p) => p.status === "new").length,
    orders: orders.filter((o) => o.status === "received").length,
    messages: messages.filter((m) => !m.handled).length,
  };
  return <AdminShell user={{ name: user.name, email: user.email, role: user.role }} counts={counts}>{children}</AdminShell>;
}
