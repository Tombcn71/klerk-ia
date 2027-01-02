// The requests (appointments, quotes) Klerk collected for one owner: what the dashboard shows.
import { db, ensureLeadsTable } from "@/lib/demo/db";

export type OwnerRequest = {
  id: string;
  createdAt: Date;
  name: string;
  phone: string;
  email: string | null;
  place: string | null;
  when: string | null;
  appointmentStart: Date | null;
  inCalendar: boolean;
  /** Whose calendar it is in; empty when the office has only one. */
  colleague: string;
  description: string | null;
  totalCents: number | null;
  items: { matched: string; quantity: number; unit?: string }[];
  priceAccepted: boolean;
  conversation: { role: string; content: string }[];
};

type Row = {
  id: string; created_at: Date; name: string; phone: string; email: string | null; place: string | null;
  preferred_day: string | null; appointment_start: Date | null; in_calendar: boolean; assigned_name: string; description: string | null;
  total_cents: number | null; items: OwnerRequest["items"]; price_accepted: boolean; conversation: OwnerRequest["conversation"];
};

export async function requestsFor(officeId: string, limit = 100): Promise<OwnerRequest[]> {
  const sql = db();
  if (!sql) return [];
  await ensureLeadsTable();
  const rows = await sql<Row[]>`select * from klerk_leads where user_id = ${officeId} order by created_at desc limit ${limit}`;
  return rows.map((r) => ({
    id: r.id, createdAt: r.created_at, name: r.name, phone: r.phone, email: r.email, place: r.place, when: r.preferred_day,
    appointmentStart: r.appointment_start, inCalendar: r.in_calendar, colleague: r.assigned_name, description: r.description, totalCents: r.total_cents,
    items: r.items ?? [], priceAccepted: r.price_accepted, conversation: r.conversation ?? [],
  }));
}

/** How many appointments each colleague already got from Klerk in the (Dutch) week of this moment, by user id. */
export async function bookedInWeek(officeId: string, at: Date): Promise<Map<string, number>> {
  const sql = db();
  if (!sql) return new Map();
  await ensureLeadsTable();
  const rows = await sql<{ id: string; n: number }[]>`
    select assigned_to as id, count(*)::int as n from klerk_leads
    where user_id = ${officeId} and in_calendar and assigned_to <> ''
      and date_trunc('week', appointment_start at time zone 'Europe/Amsterdam') = date_trunc('week', ${at}::timestamptz at time zone 'Europe/Amsterdam')
    group by assigned_to`;
  return new Map(rows.map((r) => [r.id, r.n]));
}

/** Counts since the start of this month: all requests, and those with an appointment. */
export async function monthCounts(officeId: string): Promise<{ requests: number; appointments: number }> {
  const sql = db();
  if (!sql) return { requests: 0, appointments: 0 };
  await ensureLeadsTable();
  const [r] = await sql<{ requests: number; appointments: number }[]>`
    select count(*)::int as requests, count(appointment_start)::int as appointments
    from klerk_leads where user_id = ${officeId} and created_at >= date_trunc('month', now())`;
  return r ?? { requests: 0, appointments: 0 };
}
