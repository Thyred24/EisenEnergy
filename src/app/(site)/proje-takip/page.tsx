import type { Metadata } from "next";
import { ProjectTrackView } from "@/features/builder/ProjectTrackView";

export const metadata: Metadata = { title: "Proje takip", description: "Takip numaranızla proje talebinizin aşamasını görün.", robots: { index: false } };
export default function Page() { return <ProjectTrackView />; }
