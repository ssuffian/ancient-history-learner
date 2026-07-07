/**
 * SHACL + structural-invariant validation for the compiled nanopublication
 * dataset (see {@link emitDataset} in `./compile`).
 *
 * Two complementary layers:
 *  - {@link validateDataset} converts the JSON-LD dataset to RDF quads and runs
 *    it against the SHACL shapes in `shapes/*.ttl` (via `rdf-validate-shacl`).
 *  - {@link checkInvariants} is a pure, RDF-free structural pass over the JSON-LD
 *    object catching referential/cardinality problems SHACL cannot easily see
 *    across the nanopublication's named graphs.
 *
 * The build gate (`scripts/lint-kb.ts`) runs both.
 */
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as jsonld from "jsonld";
import * as N3 from "n3";
import rdf from "rdf-ext";
import SHACLValidator from "rdf-validate-shacl";
import type { DatasetCore, Quad } from "@rdfjs/types";

type Dataset = DatasetCore & Iterable<Quad>;

/** Directory holding the `*.ttl` SHACL shapes, resolved relative to this module. */
const SHAPES_DIR = fileURLToPath(new URL("../../../shapes/", import.meta.url));

/**
 * Conceptual provenance agents that are intentionally NOT emitted as first-class
 * `prov:Agent` nodes: the biblical text, a religious tradition, the AI synthesis
 * step, and the project itself. A `prov:wasAttributedTo` pointing at one of these
 * is expected to be node-less and must not count as a dangling reference.
 * (See `agentIri` in `./compile` for how authoring tokens map to these IRIs.)
 */
function isSystemAgent(iri: string): boolean {
  return (
    iri === "kb:agent/biblical" ||
    iri === "kb:agent/ai-synthesis" ||
    iri === "kb:agent/project" ||
    iri.startsWith("kb:agent/tradition/")
  );
}

/** JSON-LD → an RDF/JS dataset of quads (per the confirmed toRDF → N3 wiring). */
export async function datasetToRdf(jsonldDoc: object): Promise<Dataset> {
  const nquads = await jsonld.toRDF(jsonldDoc as jsonld.JsonLdDocument, {
    format: "application/n-quads",
  });
  const quads = new N3.Parser({ format: "application/n-quads" }).parse(String(nquads));
  return rdf.dataset(quads);
}

/** Parse and merge every `shapes/*.ttl` file into a single shapes dataset. */
async function loadShapes(): Promise<Dataset> {
  const files = (await readdir(SHAPES_DIR)).filter((f) => f.endsWith(".ttl"));
  const quads: Quad[] = [];
  for (const file of files) {
    const ttl = await readFile(join(SHAPES_DIR, file), "utf8");
    quads.push(...new N3.Parser().parse(ttl));
  }
  return rdf.dataset(quads);
}

/**
 * Validate the compiled JSON-LD dataset against the SHACL shapes. Returns
 * `conforms` plus a list of human-readable violation messages.
 */
export async function validateDataset(
  jsonldDoc: object,
): Promise<{ conforms: boolean; results: string[] }> {
  const [data, shapes] = await Promise.all([datasetToRdf(jsonldDoc), loadShapes()]);
  const report = await new SHACLValidator(shapes).validate(data);
  const results = report.results.map((r) => {
    const message = r.message.map((m) => m.value).filter(Boolean).join(" ");
    const focus = r.focusNode?.value ?? "?";
    const path = r.path?.value ?? "";
    return `${message || "SHACL violation"} (focus: ${focus}${path ? `, path: ${path}` : ""})`;
  });
  return { conforms: report.conforms, results };
}

// ---- structural invariants (pure, no RDF) ----

interface Node {
  "@id"?: string;
  "@type"?: string | string[];
  [key: string]: unknown;
}

function graphNodes(jsonldDoc: object): Node[] {
  const g = (jsonldDoc as { "@graph"?: unknown })["@graph"];
  return Array.isArray(g) ? (g as Node[]) : [];
}

function hasType(node: Node, type: string): boolean {
  const t = node["@type"];
  return Array.isArray(t) ? t.includes(type) : t === type;
}

/** Extract the inner nodes of a named-graph wrapper (`{ @id, @graph: [...] }`). */
function innerGraph(value: unknown): Node[] {
  if (value == null || typeof value !== "object") return [];
  const g = (value as { "@graph"?: unknown })["@graph"];
  return Array.isArray(g) ? (g as Node[]) : [];
}

/** Collect the `@id`s referenced by a link value (single object or array). */
function refIds(value: unknown): string[] {
  const ids: string[] = [];
  const push = (v: unknown) => {
    if (v && typeof v === "object" && typeof (v as Node)["@id"] === "string") {
      ids.push((v as Node)["@id"] as string);
    }
  };
  if (Array.isArray(value)) value.forEach(push);
  else push(value);
  return ids;
}

/**
 * Structural invariants over the compiled dataset object. Returns a list of
 * violation messages (empty = clean):
 *   1. every `np:Nanopublication` has all three `np:has*` graphs;
 *   2. every `prov:wasAttributedTo` agent IRI has an emitted agent node
 *      (excluding conceptual system agents — see {@link isSystemAgent});
 *   3. every `prov:wasDerivedFrom` source IRI has an emitted source node;
 *   4. no two nanopubs share an `@id`.
 */
export function checkInvariants(jsonldDoc: object): string[] {
  const nodes = graphNodes(jsonldDoc);
  const violations: string[] = [];

  const agentNodeIds = new Set<string>();
  const sourceNodeIds = new Set<string>();
  for (const node of nodes) {
    const id = node["@id"];
    if (typeof id !== "string") continue;
    if (id.startsWith("kb:agent/")) agentNodeIds.add(id);
    if (id.startsWith("kb:source/")) sourceNodeIds.add(id);
  }

  const npNodes = nodes.filter((n) => hasType(n, "np:Nanopublication"));

  // 4. duplicate nanopub @id
  const seen = new Set<string>();
  for (const np of npNodes) {
    const id = np["@id"];
    if (typeof id !== "string") continue;
    if (seen.has(id)) violations.push(`Duplicate nanopublication @id "${id}".`);
    seen.add(id);
  }

  for (const np of npNodes) {
    const id = typeof np["@id"] === "string" ? np["@id"] : "(unknown)";

    // 1. all three named graphs present
    for (const key of ["np:hasAssertion", "np:hasProvenance", "np:hasPublicationInfo"]) {
      if (np[key] == null) {
        violations.push(`Nanopublication "${id}" is missing ${key}.`);
      }
    }

    // 2 & 3: inspect the provenance graph's references
    for (const prov of innerGraph(np["np:hasProvenance"])) {
      for (const agentIri of refIds(prov["prov:wasAttributedTo"])) {
        if (
          agentIri.startsWith("kb:agent/") &&
          !isSystemAgent(agentIri) &&
          !agentNodeIds.has(agentIri)
        ) {
          violations.push(
            `Nanopublication "${id}" attributes to agent "${agentIri}" which has no emitted agent node.`,
          );
        }
      }
      for (const sourceIri of refIds(prov["prov:wasDerivedFrom"])) {
        if (sourceIri.startsWith("kb:source/") && !sourceNodeIds.has(sourceIri)) {
          violations.push(
            `Nanopublication "${id}" is derived from source "${sourceIri}" which has no emitted source node.`,
          );
        }
      }
    }
  }

  return violations;
}
