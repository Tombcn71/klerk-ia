import { amsterdamToUtc } from "@/lib/demo/appointment";
import { accessToken, busyTimes, createEvent, type Busy, type NewEvent } from "./providers";
import { bookedInWeek } from "@/lib/requests";
import { renewToken, type CalendarConnection } from "./store";

export type Slot = { start: string; label: string };

const pad = (n: number) => String(n).padStart(2, "0");
const DAY_FMT = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", weekday: "long", day: "numeric", month: "long" });
const TIME_FMT = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" });
const todayAmsterdam = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(now); // YYYY-MM-DD

const overlaps = (busy: Busy[], start: number, end: number) => busy.some((b) => b.start < end && b.end > start);

/** Signs in to someone's calendar and keeps the connection alive by storing a renewed token. */
async function signIn(c: CalendarConnection): Promise<string> {
  const { token, renewed } = await accessToken(c.provider, c.refreshToken);
  // The old token still works for now, so a failed save must not stop the booking.
  if (renewed) await renewToken(c, renewed).catch((e) => console.error("calendar token not renewed", e instanceof Error ? e.message : e));
  return token;
}

/** How far ahead a visitor can ask for a day. */
const MAX_DAYS_AHEAD = 90;

/** When someone is busy. Null when their calendar cannot be read right now: colleagues then simply take over. */
async function busyOf(c: CalendarConnection, from: Date, to: Date): Promise<{ c: CalendarConnection; token: string; busy: Busy[] } | null> {
  try {
    const token = await signIn(c);
    return { c, token, busy: await busyTimes(c.provider, token, from, to) };
  } catch (e) {
    console.error("calendar skipped", c.provider, e instanceof Error ? e.message : e);
    return null;
  }
}

async function readAll(calendars: CalendarConnection[], from: Date, to: Date) {
  const read = (await Promise.all(calendars.map((c) => busyOf(c, from, to)))).filter((x) => x !== null);
  if (read.length === 0) throw new Error("no calendar could be read");
  return read;
}

const words = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !["senor", "senora", "sr", "sra", "srta", "don", "dona", "de", "del", "la", "mr", "mrs"].includes(w));

/** The colleagues a visitor can mean with a name: "Ana", "Ana García" or "la señora García". */
export function named(calendars: CalendarConnection[], asked: string): CalendarConnection[] {
  const want = words(asked);
  if (want.length === 0) return [];
  const all = (a: string[], b: string[]) => a.length > 0 && a.every((w) => b.includes(w));
  const found = calendars.filter((c) => all(want, words(c.name)) || all(words(c.name), want));
  // An account name written as one word, like "AnaGarcia".
  return found.length > 0 ? found : calendars.filter((c) => /^\S*[a-z][A-Z]\S*$/.test(c.name) && want.join("").length >= 3 && words(c.name).join("").startsWith(want.join("")));
}

/** Times at which at least one of these people is free, inside their own working days and hours: all of them on `date` (YYYY-MM-DD), or else the first few in the next two weeks. */
export async function freeSlots(calendars: CalendarConnection[], { date: only, now = new Date() }: { date?: string; now?: Date } = {}): Promise<Slot[]> {
  const days = only ? 1 : 3;
  const perDay = only ? Infinity : 3;
  const minStart = now.getTime() + 2 * 3600000; // never offer a time that is almost now
  const [y, m, d] = todayAmsterdam(now).split("-").map(Number);
  const ahead = only ? Math.round((Date.parse(only) - Date.UTC(y, m - 1, d)) / 86400000) : 0;
  if (!(ahead >= 0 && ahead <= MAX_DAYS_AHEAD)) return [];
  const last = only ? ahead + 1 : 15;
  const from = new Date(Math.max(now.getTime(), now.getTime() + (ahead - 1) * 86400000));
  const people = await readAll(calendars, from, new Date(now.getTime() + (last + 1) * 86400000));
  const out: Slot[] = [];
  let daysUsed = 0;
  for (let i = ahead; i < last && daysUsed < days; i++) {
    const day = new Date(Date.UTC(y, m - 1, d + i, 12));
    const iso = day.getUTCDay() || 7;
    const date = `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`;
    const open = new Map<string, number>();
    for (const { c, busy } of people) {
      const { settings } = c;
      if (!settings.days.includes(iso)) continue;
      for (let min = settings.startHour * 60; min + settings.minutes <= settings.endHour * 60; min += Math.max(30, settings.minutes)) {
        const local = `${date}T${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
        const start = amsterdamToUtc(local);
        if (start === null || start < minStart || overlaps(busy, start, start + settings.minutes * 60000)) continue;
        open.set(local, start);
      }
    }
    const picked = [...open].sort(([, a], [, b]) => a - b).slice(0, perDay);
    if (picked.length === 0) continue;
    out.push(...picked.map(([start, at]) => ({ start, label: `${DAY_FMT.format(at)} a las ${TIME_FMT.format(at)}` })));
    daysUsed++;
  }
  return out;
}

/** Whether a time falls inside someone's own working days and hours, whatever the visitor or the model asked for. */
function works({ settings }: CalendarConnection, start: number, end: number): boolean {
  const local = new Date(start).toLocaleString("sv-SE", { timeZone: "Europe/Madrid" }); // YYYY-MM-DD HH:mm:ss
  const [y, mo, d] = local.slice(0, 10).split("-").map(Number);
  const dow = new Date(Date.UTC(y, mo - 1, d, 12)).getUTCDay() || 7;
  const minutes = Number(local.slice(11, 13)) * 60 + Number(local.slice(14, 16));
  return settings.days.includes(dow) && minutes >= settings.startHour * 60 && minutes + (end - start) / 60000 <= settings.endHour * 60;
}

export type Booking = { state: "booked"; by: CalendarConnection } | { state: "taken" | "none" };

/** Puts the appointment in the calendar of someone who is free; of several, whoever has the fewest appointments that week. */
export async function book(calendars: CalendarConnection[], start: number, end: number, event: (c: CalendarConnection) => Omit<NewEvent, "start" | "end">): Promise<Booking> {
  if (calendars.length === 0 || calendars[0].settings.mode !== "direct") return { state: "none" };
  const atWork = calendars.filter((c) => works(c, start, end));
  if (atWork.length === 0) return { state: "taken" };
  const free = (await readAll(atWork, new Date(start - 1), new Date(end + 1))).filter(({ busy }) => !overlaps(busy, start, end));
  if (free.length === 0) return { state: "taken" };
  if (free.length > 1) {
    const load = await bookedInWeek(calendars[0].officeId, new Date(start));
    free.sort((a, b) => (load.get(a.c.userId) ?? 0) - (load.get(b.c.userId) ?? 0));
  }
  const { c, token } = free[0];
  await createEvent(c.provider, token, { ...event(c), start: new Date(start).toISOString(), end: new Date(end).toISOString() });
  return { state: "booked", by: c };
}
