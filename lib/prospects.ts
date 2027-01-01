// The companies we want as customers: who was called, who got the demo and who to call back. Only for the admin.
import { complete, db } from "@/lib/demo/db";
import { dutchDay, type Day, type EventKind, type Prospect } from "./crm";

let ready: Promise<void> | undefined;
function ensureTables(): Promise<void> {
  const sql = db();
  if (!sql) return Promise.resolve();
  return (ready ??= sql`
    create table if not exists klerk_prospects (
      id uuid primary key default gen_random_uuid(),
      place_id text unique,
      name text not null,
      phone text not null default '',
      website text not null default '',
      city text not null default '',
      contact text not null default '',
      notes text not null default '',
      follow_up date,
      created_at timestamptz not null default now()
    )
  `
    .then(() => sql`
      create table if not exists klerk_prospect_events (
        id uuid primary key default gen_random_uuid(),
        prospect_id uuid not null,
        kind text not null,
        created_at timestamptz not null default now()
      )
    `)
    .then(() => complete("klerk_prospect_events", {}, { klerk_prospect_events_idx: "(prospect_id, created_at desc)" }))
    .catch((e) => {
      ready = undefined; // a failed connection must not be remembered: the next request tries again
      throw e;
    }));
}

async function open() {
  const sql = db();
  if (!sql) throw new Error("no database");
  await ensureTables();
  return sql;
}

type Row = Omit<Prospect, "placeId" | "followUp"> & { place_id: string | null; follow_up: string | null };

export async function listProspects(): Promise<Prospect[]> {
  const sql = await open();
  const rows = await sql<Row[]>`
    select p.id, p.place_id, p.name, p.phone, p.website, p.city, p.contact, p.notes, p.follow_up::text as follow_up,
      coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'kind', e.kind, 'at', e.created_at) order by e.created_at desc)
        from klerk_prospect_events e where e.prospect_id = p.id), '[]'::jsonb) as events
    from klerk_prospects p order by p.created_at desc, p.name limit 2000`;
  return rows.map(({ place_id, follow_up, ...r }) => ({ ...r, placeId: place_id, followUp: follow_up }));
}

/** Companies called, sent a demo and won per day, today first. Two clicks on one company count once. */
export async function lastDays(days = 7): Promise<Day[]> {
  const sql = await open();
  const rows = await sql<{ day: string; kind: EventKind; n: number }[]>`
    select to_char(created_at at time zone 'Europe/Madrid', 'YYYY-MM-DD') as day, kind, count(distinct prospect_id)::int as n
    from klerk_prospect_events where created_at > now() - make_interval(days => ${days + 1}) group by 1, 2`;
  const count = (day: string, kind: EventKind) => rows.find((r) => r.day === day && r.kind === kind)?.n ?? 0;
  return Array.from({ length: days }, (_, i) => dutchDay(-i)).map((day) => ({ day, gebeld: count(day, "gebeld"), demo: count(day, "demo"), klant: count(day, "klant") }));
}

export type NewProspect = Pick<Prospect, "placeId" | "name" | "phone" | "website" | "city" | "notes">;

/** Returns how many were new; a company that is already in the list stays as it is. */
export async function addProspects(list: NewProspect[]): Promise<number> {
  const sql = await open();
  let added = 0;
  for (const p of list) {
    const rows = await sql`
      insert into klerk_prospects (place_id, name, phone, website, city, notes)
      values (${p.placeId}, ${p.name}, ${p.phone}, ${p.website}, ${p.city}, ${p.notes}) on conflict do nothing returning id`;
    added += rows.length;
  }
  return added;
}

export async function knownPlaces(placeIds: string[]): Promise<Set<string>> {
  const sql = await open();
  const rows = await sql<{ place_id: string }[]>`select place_id from klerk_prospects where place_id = any(${placeIds})`;
  return new Set(rows.map((r) => r.place_id));
}

/** A step was taken. A call that was due is done; a customer or a refusal needs no more calls. */
export async function addEvent(id: string, kind: EventKind): Promise<void> {
  const sql = await open();
  await sql`insert into klerk_prospect_events (prospect_id, kind) select id, ${kind} from klerk_prospects where id = ${id}`;
  if (kind === "klant" || kind === "geen") await sql`update klerk_prospects set follow_up = null where id = ${id}`;
  else await sql`update klerk_prospects set follow_up = null where id = ${id} and follow_up <= ${dutchDay()}`;
}

/** Takes back one step, for a wrong click. */
export async function removeEvent(eventId: string): Promise<void> {
  const sql = await open();
  await sql`delete from klerk_prospect_events where id = ${eventId}`;
}

export async function setFollowUp(id: string, day: string | null): Promise<void> {
  const sql = await open();
  await sql`update klerk_prospects set follow_up = ${day} where id = ${id}`;
}

export async function updateProspect(id: string, p: Pick<Prospect, "name" | "phone" | "website" | "city" | "contact" | "notes">): Promise<void> {
  const sql = await open();
  await sql`update klerk_prospects set name = ${p.name}, phone = ${p.phone}, website = ${p.website}, city = ${p.city},
    contact = ${p.contact}, notes = ${p.notes} where id = ${id}`;
}

/** The calls stay in the daily count: they were made. */
export async function deleteProspect(id: string): Promise<void> {
  const sql = await open();
  await sql`delete from klerk_prospects where id = ${id}`;
}
