// The demos we made for companies, with the link to send. Only for the admin; the demo itself is in lib/demo/store.ts.
import { db } from "@/lib/demo/db";
import type { MadeDemo } from "./crm";

let ready: Promise<void> | undefined;
function ensureTable(): Promise<void> {
  const sql = db();
  if (!sql) return Promise.resolve();
  return (ready ??= sql`
    create table if not exists klerk_demos (
      id text primary key,
      name text not null,
      site text not null,
      link text not null,
      created_at timestamptz not null default now()
    )
  `
    .then(() => undefined)
    .catch((e) => {
      ready = undefined; // a failed connection must not be remembered: the next request tries again
      throw e;
    }));
}

export async function rememberDemo(d: { id: string; name: string; site: string; link: string }): Promise<void> {
  const sql = db();
  if (!sql) return;
  await ensureTable();
  await sql`insert into klerk_demos (id, name, site, link) values (${d.id}, ${d.name}, ${d.site}, ${d.link}) on conflict do nothing`;
}

/** Newest first. */
export async function listDemos(): Promise<MadeDemo[]> {
  const sql = db();
  if (!sql) return [];
  await ensureTable();
  const rows = await sql<{ id: string; name: string; site: string; link: string; created_at: Date }[]>`select * from klerk_demos order by created_at desc limit 300`;
  return rows.map(({ created_at, ...d }) => ({ ...d, at: created_at.toISOString() }));
}
