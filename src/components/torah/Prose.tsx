import { Children, type ReactNode } from "react";
import { MDXRemote } from "next-mdx-remote/rsc";
import { Words } from "./Words";

/** Plain text gets tappable glossary words. Links and emphasis inside it are left alone. */
const marked = (children: ReactNode) => Children.map(children, (c) => (typeof c === "string" ? <Words text={c} /> : c));

/** A long write-up from a content file, with glossary words that can be tapped. */
export function Prose({ source }: { source: string }) {
  return <MDXRemote source={source} components={{ p: ({ children }) => <p>{marked(children)}</p>, li: ({ children }) => <li>{marked(children)}</li> }} />;
}
