// Works out the Christian and Muslim dates, and Lag BaOmer, in content/torah/calendar.json ("others"), for the same years as the Jewish ones.
// Usage: node scripts/other-holidays.mjs
// Lag BaOmer: 18 Iyar in the Hebrew calendar, which Node knows.
// Easter: the usual rules for the Gregorian and Julian calendars. Muslim days: the Umm al-Qura calendar of Saudi Arabia, which Node knows.
import fs from "node:fs";

const FILE = "content/torah/calendar.json";
const DAY = 86_400_000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const calendar = JSON.parse(fs.readFileSync(FILE, "utf8"));
const [first, last] = [calendar.weeks[0].date.slice(0, 4), calendar.weeks.at(-1).date.slice(0, 4)].map(Number);

/** Anonymous Gregorian algorithm. */
function west(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433);
  const month = Math.floor((h + l - 7 * m + 90) / 25);
  return Date.UTC(y, month - 1, (h + l - 7 * m + 33 * month + 19) % 32);
}
/** Meeus’s Julian algorithm, then 13 days on to our own calendar (true from 1900 to 2099). */
function east(y) {
  const d = (19 * (y % 19) + 15) % 30, e = (2 * (y % 4) + 4 * (y % 7) - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  return Date.UTC(y, month - 1, ((d + e + 114) % 31) + 1) + 13 * DAY;
}

const others = [];
const add = (holiday, start, end, who) => others.push({ holiday, start: iso(start), end: iso(end), ...(who && { who }) });
for (let y = first; y <= last; y++) {
  add("christmas", Date.UTC(y, 0, 7), Date.UTC(y, 0, 7), "For churches that keep the older calendar, such as the Russian and Serbian churches");
  add("christmas", Date.UTC(y, 11, 25), Date.UTC(y, 11, 25), "For most churches");
  if (west(y) === east(y)) add("easter", west(y), west(y), "For western and eastern churches together this year");
  else { add("easter", west(y), west(y), "For Catholic and Protestant churches"); add("easter", east(y), east(y), "For most eastern churches"); }
}
const hijri = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", timeZone: "UTC" });
const hebrew = new Intl.DateTimeFormat("en-u-ca-hebrew", { day: "numeric", month: "long", timeZone: "UTC" });
let ramadan;
for (let t = Date.UTC(first, 0, 1); t <= Date.UTC(last + 1, 1, 28); t += DAY) {
  const p = Object.fromEntries(hijri.formatToParts(t).map((x) => [x.type, x.value]));
  const at = `${p.month}/${p.day}`;
  const jewish = Object.fromEntries(hebrew.formatToParts(t).map((x) => [x.type, x.value]));
  if (jewish.month === "Iyar" && jewish.day === "18") add("lag-baomer", t, t);
  if (at === "9/1") ramadan = t;
  if (at === "10/1" && ramadan) add("ramadan", ramadan, t);
  if (at === "12/10") add("eid-al-adha", t, t + 3 * DAY);
  if (at === "1/10") add("ashura", t, t);
}
// The last Ramadan can end in the next year.
calendar.others = others.filter((o) => Number(o.start.slice(0, 4)) <= last).sort((a, b) => a.start.localeCompare(b.start));
fs.writeFileSync(FILE, JSON.stringify(calendar));
console.log(others.map((o) => `${o.start} ${o.end} ${o.holiday}`).join("\n"));
