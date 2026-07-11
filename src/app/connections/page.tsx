import { redirect } from "next/navigation";

/**
 * `/connections` is the plain-language alias for the graph view. The route
 * itself still lives at `/web`; this file just forwards there so the honest
 * URL works too.
 */
export default function ConnectionsPage() {
  redirect("/web");
}
