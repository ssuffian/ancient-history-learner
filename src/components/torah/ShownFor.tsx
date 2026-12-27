"use client";

import type { ReactNode } from "react";
import type { Voice } from "@/lib/torah/schema";
import { shows } from "@/lib/torah/voices";
import { useVoice } from "@/lib/torah/voice-store";

/** Shown when the filter allows at least one of these voices. The Torah alone does not count. */
export function ShownFor({ voices, children }: { voices: Voice[]; children: ReactNode }) {
  const filter = useVoice();
  return voices.some((v) => v !== "torah" && shows(filter, v)) ? <>{children}</> : null;
}
