import { Badge } from "@/components/ui/badge";
import { Provenance, Certainty } from "@/lib/schema";
import { z } from "zod";

type Prov = z.infer<typeof Provenance>;
type Cert = z.infer<typeof Certainty>;

const PROV_CLASS: Record<Prov, string> = {
  biblical: "bg-amber-100 text-amber-900",
  "extra-biblical": "bg-sky-100 text-sky-900",
  archaeology: "bg-emerald-100 text-emerald-900",
  scholarly: "bg-violet-100 text-violet-900",
  "ai-synthesis": "bg-zinc-200 text-zinc-700 italic",
};
const CERT_CLASS: Record<Cert, string> = {
  attested: "bg-emerald-600 text-white",
  textual: "bg-amber-600 text-white",
  traditional: "bg-sky-700 text-white",
  debated: "bg-orange-500 text-white",
  unattested: "bg-zinc-500 text-white",
};

export function ClaimBadge({ provenance, certainty }: { provenance: Prov; certainty: Cert }) {
  return (
    <span className="inline-flex gap-1">
      <Badge className={PROV_CLASS[provenance]}>{provenance}</Badge>
      <Badge className={CERT_CLASS[certainty]}>{certainty}</Badge>
    </span>
  );
}
