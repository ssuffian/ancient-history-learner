import type { Metadata } from "next";
import { WhenWhereFor } from "@/components/torah/WhenWhereFor";

export const metadata: Metadata = { title: "When & where", description: "Where each story happens, who was alive, and what else was going on, up to 70 CE." };

export default function WhenWherePage() {
  return <WhenWhereFor />;
}
