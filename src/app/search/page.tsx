import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchPage } from "@/components/find/SearchPage";
import { TorahPage } from "@/components/torah/TorahPage";

export const metadata: Metadata = { title: "Search", description: "Heard a name, a story or a saying? Type it in and find out what it is." };

export default function Page() {
  return (
    <TorahPage title="What did you hear?" intro="Type a name, a story or a saying, even if you are not sure how to spell it. Or ask a question in your own words." filter={false}>
      <Suspense><SearchPage /></Suspense>
    </TorahPage>
  );
}
