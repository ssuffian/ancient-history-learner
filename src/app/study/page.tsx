import type { Metadata } from "next";
import { StudyPage } from "@/components/study/StudyPage";
import { TorahPage } from "@/components/torah/TorahPage";

export const metadata: Metadata = { title: "Study", description: "What you saved from this site, in your own groups, with your notes." };

export default function Page() {
  return (
    <TorahPage title="Study" intro="Everything you have saved from this site. Put it in groups, and add your own notes." filter={false}>
      <StudyPage />
    </TorahPage>
  );
}
