import { notFound } from "next/navigation";
import { ProjectDetailView } from "@/features/admin/AdminViews";
import { requireAdminPage } from "@/lib/auth/server";
import { getStore } from "@/lib/store/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdminPage();
  const { id } = await params;
  const project = (await getStore().all("projects")).find((p) => p.id === id);
  if (!project) notFound();
  return <ProjectDetailView project={project} actor={user.name} />;
}
