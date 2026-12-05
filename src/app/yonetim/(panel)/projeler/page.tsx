import { ProjectsView } from "@/features/admin/AdminViews";
import { requireAdminPage } from "@/lib/auth/server";
import { getStore } from "@/lib/store/server";

export default async function Page() {
  await requireAdminPage();
  return <ProjectsView projects={await getStore().all("projects")} />;
}
