"use client";

import Link from "next/link";
import { addDays, longDate } from "@/lib/torah/calendar";
import type { Calendar } from "@/lib/torah/schema";
import { useToday } from "@/lib/torah/use-today";

const LINK = "text-lapis underline underline-offset-2";

/** When a portion is next read, or a holiday next comes, counted from the reader's own day. */
export function NextTime({ id, built, weeks, holidays, names }: {
  id: string; built: string; weeks: Calendar["weeks"]; holidays: Calendar["holidays"];
  /** Portion id to its name. */
  names: Record<string, string>;
}) {
  const day = useToday(built);
  const week = weeks.find((w) => w.date >= day);
  const next = holidays.find((h) => h.end >= day);
  const others = week?.portions.filter((p) => p !== id) ?? [];
  return (
    <>
      {week ? longDate(week.date)
        : next ? <>Sundown on {longDate(addDays(next.start, -1))}</>
        : id === "vezot-haberachah" ? <>On <Link href="/holidays/simchat-torah" className={LINK}>Simchat Torah</Link></>
        : "Not in the dates kept here"}
      {week && <span className="block text-sm text-foreground/70">With {week.haftarah} from the Prophets</span>}
      {others.length > 0 && <span className="block text-sm text-foreground/70">Read together with {others.map((p) => <Link key={p} href={`/calendar/${p}`} className={LINK}>{names[p]}</Link>)}</span>}
    </>
  );
}
