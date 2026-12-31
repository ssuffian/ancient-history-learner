/** At the top of the pages that sum up what whole communities believe and do. */
export function Simplified({ where }: { where: string }) {
  return (
    <aside aria-label="About this page" className="max-w-2xl space-y-2 rounded-sm border-l-4 border-[var(--bronze)] bg-[color-mix(in_srgb,var(--bronze)_10%,var(--background))] px-4 py-3">
      <p className="leading-relaxed"><strong className="font-semibold">This page is a simplification, and most of it was summarized by AI.</strong> It makes generalizations and assumptions. A few sentences cannot describe what millions of people believe and do, and members of a group may describe it differently.</p>
      <p className="leading-relaxed">The AI worked mostly from Wikipedia, and it can make mistakes. Follow the links {where} to check what it says.</p>
    </aside>
  );
}
