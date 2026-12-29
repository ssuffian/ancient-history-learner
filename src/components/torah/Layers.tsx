import { cn } from "@/lib/utils";

export interface LayersOn { biblical: boolean; authorship: boolean; scholarship: boolean }
/** Modern scholarship waits until the reader asks for it. */
export const LAYERS_AT_FIRST: LayersOn = { biblical: true, authorship: true, scholarship: false };
export const LAYER_INK = { biblical: "var(--bronze)", authorship: "var(--lapis)", scholarship: "var(--voice-scholars)" };
const NAMES = [["biblical", "Biblical"], ["authorship", "Authorship"], ["scholarship", "Modern scholarship"]] as const;

/** Turns the three kinds of things on a timeline on and off, and says what each one is. */
export function Layers({ on, set, says }: { on: LayersOn; set: (on: LayersOn) => void; says: Record<keyof LayersOn, string> }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Show on the timeline</legend>
      <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-3">
        {NAMES.map(([id, name]) => (
          <li key={id}>
            <label className="flex min-h-11 cursor-pointer items-start gap-2.5 py-1">
              <input type="checkbox" checked={on[id]} onChange={(e) => set({ ...on, [id]: e.target.checked })} className="mt-0.5 size-5 shrink-0" style={{ accentColor: LAYER_INK[id] }} aria-describedby={`layer-${id}`} aria-label={name} />
              <span className={cn("leading-snug", !on[id] && "text-foreground/75")}>
                <span className="block font-semibold">{name}</span>
                <span id={`layer-${id}`} className="block text-sm text-foreground/75">{says[id]}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
