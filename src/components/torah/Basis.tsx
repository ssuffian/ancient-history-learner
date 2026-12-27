/** Whether a year follows from ages the Torah states, or needs the rabbis' reading as well. */
export function Basis({ basis }: { basis: "stated" | "tradition" }) {
  return (
    <span className="ml-1 rounded-sm border border-[var(--limestone-line)] px-1.5 py-0.5 text-xs font-normal text-foreground/75">
      {basis === "stated" ? "From the ages in the text" : "Rabbinic count"}
    </span>
  );
}
