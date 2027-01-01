import { amsterdamToUtc } from "@/lib/demo/appointment";
import { accessToken, busyTimes, createEvent, type Busy, type NewEvent } from "./providers";
import { getConnection, renewToken, type CalendarConnection } from "./store";

export type Slot = { start: string; label: string };

const pad = (n: number) => String(n).padStart(2, "0");
const DAY_FMT = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", weekday: "long", day: "numeric", month: "long" });
const TIME_FMT = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" });
const todayAmsterdam = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(now); // YYYY-MM-DD

const overlaps = (busy: Busy[], start: number, end: number) => busy.some((b) => b.start < end && b.end > start);

/** Signs in to the owner's calendar and keeps the connection alive by storing a renewed token. */
async function signIn(c: CalendarConnection): Promise<string> {
  const { token, renewed } = await accessToken(c.provider, c.refreshToken);
  // The old token still works for now, so a failed save must not stop the booking.
  if (renewed) await renewToken(c, renewed).catch((e) => console.error("calendar token not renewed", e instanceof Error ? e.message : e));
  return token;
}

/** How far ahead a visitor can ask for a day. */
const MAX_DAYS_AHEAD = 90;

/** Open times inside the owner's working days and hours: all of them on `date` (YYYY-MM-DD), or else the first few in the next two weeks. */
export async function freeSlots(c: CalendarConnection, { date: only, now = new Date() }: { date?: string; now?: Date } = {}): Promise<Slot[]> {
  const days = only ? 1 : 3;
  const perDay = only ? Infinity : 3;
  const { settings } = c;
  const minStart = now.getTime() + 2 * 3600000; // never offer a time that is almost now
  const step = Math.max(30, settings.minutes);
  const [y, m, d] = todayAmsterdam(now).split("-").map(Number);
  const ahead = only ? Math.round((Date.parse(only) - Date.UTC(y, m - 1, d)) / 86400000) : 0;
  if (!(ahead >= 0 && ahead <= MAX_DAYS_AHEAD)) return [];
  const last = only ? ahead + 1 : 15;
  const from = new Date(Math.max(now.getTime(), now.getTime() + (ahead - 1) * 86400000));
  const busy = await busyTimes(c.provider, await signIn(c), from, new Date(now.getTime() + (last + 1) * 86400000));
  const out: Slot[] = [];
  let daysUsed = 0;
  for (let i = ahead; i < last && daysUsed < days; i++) {
    const day = new Date(Date.UTC(y, m - 1, d + i, 12));
    const iso = day.getUTCDay() === 0 ? 7 : day.getUTCDay();
    if (!settings.days.includes(iso)) continue;
    const date = `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`;
    const picked: Slot[] = [];
    for (let min = settings.startHour * 60; min + settings.minutes <= settings.endHour * 60 && picked.length < perDay; min += step) {
      const local = `${date}T${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
      const start = amsterdamToUtc(local);
      if (start === null || start < minStart) continue;
      if (overlaps(busy, start, start + settings.minutes * 60000)) continue;
      const when = new Date(start);
      picked.push({ start: local, label: `${DAY_FMT.format(when)} om ${TIME_FMT.format(when)}` });
    }
    if (picked.length > 0) {
      out.push(...picked);
      daysUsed++;
    }
  }
  return out;
}

/** Puts the appointment in the owner's calendar if the time is still free. */
export async function book(officeId: string, event: NewEvent): Promise<"booked" | "taken" | "none"> {
  const c = await getConnection(officeId);
  if (!c || c.settings.mode !== "direct") return "none";
  const start = Date.parse(event.start);
  const end = Date.parse(event.end);
  // Only inside the owner's working days and hours, whatever the visitor or the model asked for.
  const local = new Date(start).toLocaleString("sv-SE", { timeZone: "Europe/Madrid" }); // YYYY-MM-DD HH:mm:ss
  const [y, mo, d] = local.slice(0, 10).split("-").map(Number);
  const dow = new Date(Date.UTC(y, mo - 1, d, 12)).getUTCDay() || 7;
  const minutes = Number(local.slice(11, 13)) * 60 + Number(local.slice(14, 16));
  const span = (end - start) / 60000;
  if (!c.settings.days.includes(dow) || minutes < c.settings.startHour * 60 || minutes + span > c.settings.endHour * 60) return "taken";
  const token = await signIn(c);
  if ((await busyTimes(c.provider, token, new Date(start - 1), new Date(end + 1))).some((b) => b.start < end && b.end > start)) return "taken";
  await createEvent(c.provider, token, event);
  return "booked";
}
