/**
 * Minimal ambient type shim for `rdf-ext`, which ships no `.d.ts`.
 * We use only the default factory's `dataset()` builder, whose result must be a
 * `DatasetCore` (accepted by `rdf-validate-shacl`) that is also iterable of quads.
 */
declare module "rdf-ext" {
  import type { DatasetCore, Quad } from "@rdfjs/types";

  interface RdfExtFactory {
    dataset(quads?: Iterable<Quad>): DatasetCore & Iterable<Quad>;
  }

  const rdf: RdfExtFactory;
  export default rdf;
}
