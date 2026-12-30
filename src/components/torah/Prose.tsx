import { Children, type ReactNode } from "react";
import { MDXRemote } from "next-mdx-remote/rsc";
import { Words } from "./Words";

/** Plain text gets tappable glossary words. Links and emphasis inside it are left alone. */
const marked = (children: ReactNode) => Children.map(children, (c) => (typeof c === "string" ? <Words text={c} /> : c));

/** A long write-up from a content file, with glossary words that can be tapped. `top`: no heading stands over it on the page, so its own are one level up. */
export function Prose({ source, top }: { source: string; top?: boolean }) {
  return <MDXRemote source={source} components={{ ...(top && { h3: "h2" }), p: ({ children }) => <p>{marked(children)}</p>, li: ({ children }) => <li>{marked(children)}</li> }} />;
}
