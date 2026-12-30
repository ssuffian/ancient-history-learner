import type { Metadata } from "next";
import { WhenWhereFor } from "@/components/torah/WhenWhereFor";

export const metadata: Metadata = { title: "Periods", description: "The history behind the stories in ten periods, up to 70 CE: what happened, who was around, and where." };

export default function WhenWherePage() {
  return <WhenWhereFor />;
}
