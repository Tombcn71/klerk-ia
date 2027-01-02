import { Pool, type PoolClient } from "pg";

/** Connections to the database. Nothing waits forever: a query without an answer fails after ten seconds and its connection is dropped. */
export function makePool(max: number): Pool {
  const pool = new Pool({
    // `channel_binding` is a Neon default that the driver does not need.
    connectionString: process.env.DATABASE_URL?.replace(/([?&])channel_binding=[^&]*&?/, "$1").replace(/[?&]$/, ""),
    max,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
    query_timeout: 10_000,
  });
  // A connection the database closed while it was not in use; the next query opens a new one.
  pool.on("error", (e) => console.error("idle database connection lost", e.message));
  return pool;
}

type Query = <T extends object[] = Record<string, unknown>[]>(text: TemplateStringsArray, ...values: unknown[]) => Promise<T>;
type Sql = Query & {
  /** A value for a jsonb column. */
  json: (v: unknown) => string;
  /** Everything inside happens, or nothing. */
  begin: <T>(work: (tx: Sql) => Promise<T>) => Promise<T>;
};

/*
 * sql`select … where id = ${id}`: values always travel apart from the text, never inside it.
 * Each query goes to the database in one piece. A driver that first asks for the types and then sends the values leaves the
 * query open when Vercel pauses the function in between, and everything that needs the same table waits for it.
 */
function tagged(on: Pool | PoolClient): Sql {
  const query: Query = async <T extends object[]>(text: TemplateStringsArray, ...values: unknown[]) =>
    (await on.query(text.reduce((q, part, i) => `${q}$${i}${part}`), values)).rows as unknown as T;
  return Object.assign(query, {
    json: (v: unknown) => JSON.stringify(v),
    begin: async <T>(work: (tx: Sql) => Promise<T>): Promise<T> => {
      const connection = await (on as Pool).connect();
      try {
        await connection.query("begin");
        const result = await work(tagged(connection));
        await connection.query("commit");
        connection.release();
        return result;
      } catch (e) {
        connection.release(true); // closing the connection undoes everything
        throw e;
      }
    },
  });
}

let pool: Pool | undefined;
let client: Sql | undefined;
const shared = () => (pool ??= makePool(3));

/** Lazy Postgres client (Neon). Returns null when no database is configured. */
export function db(): Sql | null {
  if (!process.env.DATABASE_URL) return null;
  return (client ??= tagged(shared()));
}

/**
 * Adds columns and indexes that are not there yet. It looks first: "alter table … if not exists" locks the whole table even
 * when there is nothing to add, and then every page has to wait.
 */
export async function complete(table: string, columns: Record<string, string>, indexes: Record<string, string> = {}): Promise<void> {
  const sql = db();
  if (!sql) return;
  const rows = await sql<{ name: string }[]>`
    select column_name::text as name from information_schema.columns where table_schema = current_schema() and table_name = ${table}
    union all select indexname::text from pg_indexes where schemaname = current_schema() and tablename = ${table}`;
  const there = new Set(rows.map((r) => r.name));
  for (const [name, type] of Object.entries(columns)) {
    if (!there.has(name)) await shared().query(`alter table ${table} add column if not exists ${name} ${type}`);
  }
  for (const [name, on] of Object.entries(indexes)) {
    if (!there.has(name)) await shared().query(`create index if not exists ${name} on ${table} ${on}`);
  }
}

let ready: Promise<void> | undefined;

/** Create the leads table on first use. */
export function ensureLeadsTable(): Promise<void> {
  const sql = db();
  if (!sql) return Promise.resolve();
  return (ready ??= sql`
    create table if not exists klerk_leads (
      id uuid primary key default gen_random_uuid(),
      created_at timestamptz not null default now(),
      company text not null,
      source text not null default 'demo',
      name text not null,
      phone text not null,
      email text,
      place text,
      floor text,
      preferred_day text,
      description text,
      items jsonb not null default '[]',
      total_cents integer,
      price_accepted boolean not null default false,
      conversation jsonb not null default '[]',
      notified boolean not null default false
    )
  `
    .then(() => complete("klerk_leads", {
      user_id: "text",
      appointment_start: "timestamptz",
      in_calendar: "boolean not null default false",
      assigned_to: "text not null default ''",
      assigned_name: "text not null default ''",
    }, { klerk_leads_user_idx: "(user_id, created_at desc)" }))
    .then(() => undefined)
    .catch((e) => {
      ready = undefined; // a failed connection must not be remembered: the next request tries again
      throw e;
    }));
}
