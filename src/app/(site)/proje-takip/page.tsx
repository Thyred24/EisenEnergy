import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { ProjectTrackView } from "@/features/builder/ProjectTrackView";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "projectTrack", index: false });
export default function Page() { return <ProjectTrackView />; }
