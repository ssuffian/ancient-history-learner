/** Whether a year follows from ages the Torah states, or needs the rabbis' reading as well. */
export function Basis({ basis }: { basis: "stated" | "tradition" }) {
  return (
    <span className="ml-1 whitespace-nowrap rounded-sm border border-[var(--limestone-line)] px-1.5 py-0.5 font-sans text-xs font-normal tracking-normal text-foreground/75">
      {basis === "stated" ? "From the ages in the text" : "Rabbinic count"}
    </span>
  );
}
