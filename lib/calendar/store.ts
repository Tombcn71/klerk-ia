import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/demo/db";

export type Provider = "google" | "microsoft";
export type Mode = "direct" | "ask";

export type CalendarSettings = {
  /** 1 = Monday … 7 = Sunday */
  days: number[];
  startHour: number;
  endHour: number;
  minutes: number;
  mode: Mode;
  /** How appointments take place; empty = not set yet. */
  kinds: MeetingKind[];
  address: string;
  videoLink: string;
};

export type MeetingKind = "phone" | "office" | "video" | "onsite";
export const MEETING_KINDS: MeetingKind[] = ["phone", "office", "video", "onsite"];

export const DEFAULT_SETTINGS: CalendarSettings = { days: [1, 2, 3, 4, 5], startHour: 9, endHour: 17, minutes: 30, mode: "direct", kinds: [], address: "", videoLink: "" };

export type CalendarConnection = {
  officeId: string;
  /** The person whose calendar this is. */
  userId: string;
  name: string;
  /** What they sign in with; their own appointments are mailed there. */
  email: string;
  provider: Provider;
  /** The account that was connected, shown to the owner. */
  account: string;
  refreshToken: string;
  settings: CalendarSettings;
};

// Tokens are stored encrypted. Without the key nothing is stored: an empty key would only look like encryption.
function key(): Buffer {
  const secret = process.env.CALENDAR_TOKEN_SECRET;
  if (!secret) throw new Error("CALENDAR_TOKEN_SECRET is missing");
  return createHash("sha256").update(secret).digest();
}

function seal(text: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), body].map((b) => b.toString("base64")).join(".");
}

function open(sealed: string): string {
  const [iv, tag, body] = sealed.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(body), d.final()]).toString("utf8");
}

let ready: Promise<void> | undefined;
/** One row per person per office: every colleague connects their own calendar. */
function ensureTable(): Promise<void> {
  const sql = db();
  if (!sql) return Promise.resolve();
  return (ready ??= sql`
    create table if not exists klerk_agendas (
      office_id text not null,
      user_id text not null,
      provider text not null,
      account text not null default '',
      refresh_token text not null,
      settings jsonb not null,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      primary key (office_id, user_id)
    )
  `.then(() => undefined)
    .catch((e) => {
      ready = undefined; // a failed connection must not be remembered: the next request tries again
      throw e;
    }));
}

type Row = { office_id: string; user_id: string; name: string | null; email: string | null; provider: Provider; account: string; refresh_token: string; settings: Partial<CalendarSettings> };

/** Every calendar of the office, the one that was connected first on top. */
export async function getConnections(officeId: string): Promise<CalendarConnection[]> {
  const sql = db();
  if (!sql) return [];
  await ensureTable();
  const rows = await sql<Row[]>`
    select a.*, u.name, u.email from klerk_agendas a left join klerk_users u on u.id = a.user_id
    where a.office_id = ${officeId} order by a.created_at, a.user_id`;
  return rows.flatMap((row) => {
    try {
      return [
        {
          officeId: row.office_id,
          userId: row.user_id,
          name: row.name ?? "",
          email: row.email ?? "",
          provider: row.provider,
          account: row.account,
          refreshToken: open(row.refresh_token),
          settings: { ...DEFAULT_SETTINGS, ...row.settings },
        },
      ];
    } catch {
      return []; // sealed with another key: treat as not connected
    }
  });
}

/** Whether a calendar is connected, without opening the stored key. */
export async function hasCalendar(officeId: string): Promise<boolean> {
  const sql = db();
  if (!sql) return false;
  await ensureTable();
  return (await sql`select 1 as x from klerk_agendas where office_id = ${officeId} limit 1`).length > 0;
}

/** What holds for the whole office. Days, hours and the video link belong to one person. */
const shared = ({ minutes, mode, kinds, address }: CalendarSettings) => ({ minutes, mode, kinds, address });

/** Connects this person's calendar, next to those of their colleagues. Connecting again keeps their settings. */
export async function saveConnection(officeId: string, userId: string, provider: Provider, account: string, refreshToken: string): Promise<void> {
  const sql = db();
  if (!sql) throw new Error("no database");
  await ensureTable();
  const [first] = await getConnections(officeId);
  const settings: CalendarSettings = { ...DEFAULT_SETTINGS, ...(first && shared(first.settings)) };
  await sql`
    insert into klerk_agendas (office_id, user_id, provider, account, refresh_token, settings)
    values (${officeId}, ${userId}, ${provider}, ${account}, ${seal(refreshToken)}, ${sql.json(settings as never)})
    on conflict (office_id, user_id) do update set provider = excluded.provider, account = excluded.account,
      refresh_token = excluded.refresh_token, updated_at = now()`;
}

/** Stores a renewed token, unless this person disconnected or connected another account in the meantime. */
export async function renewToken(c: CalendarConnection, refreshToken: string): Promise<void> {
  const sql = db();
  if (!sql) return;
  const current = (await getConnections(c.officeId)).find((x) => x.userId === c.userId);
  if (current?.provider !== c.provider || current.refreshToken !== c.refreshToken) return;
  await sql`update klerk_agendas set refresh_token = ${seal(refreshToken)}
    where office_id = ${c.officeId} and user_id = ${c.userId} and provider = ${c.provider}`;
}

/** Saves this person's own days and hours, and what they chose for the whole office. False when they have no calendar. */
export async function saveSettings(officeId: string, userId: string, settings: CalendarSettings): Promise<boolean> {
  const sql = db();
  if (!sql) return false;
  await ensureTable();
  const own = await sql`update klerk_agendas set settings = ${sql.json(settings as never)}, updated_at = now()
    where office_id = ${officeId} and user_id = ${userId} returning user_id`;
  if (own.length === 0) return false;
  await sql`update klerk_agendas set settings = settings || ${sql.json(shared(settings) as never)}::jsonb, updated_at = now()
    where office_id = ${officeId} and user_id <> ${userId}`;
  return true;
}

/** Disconnects one person's calendar; also when a colleague leaves the office. */
export async function deleteConnectionOf(officeId: string, userId: string): Promise<void> {
  const sql = db();
  if (!sql) return;
  await ensureTable();
  await sql`delete from klerk_agendas where office_id = ${officeId} and user_id = ${userId}`;
}

/** Cleans settings coming from the browser. */
export function cleanSettings(raw: unknown): CalendarSettings | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const days = Array.isArray(r.days) ? [...new Set(r.days.map(Number).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))].sort() : null;
  const startHour = Number(r.startHour);
  const endHour = Number(r.endHour);
  const minutes = Number(r.minutes);
  if (!days || days.length === 0 || !Number.isInteger(startHour) || !Number.isInteger(endHour) || startHour < 0 || endHour > 24 || startHour >= endHour) return null;
  if (![15, 30, 45, 60, 90, 120].includes(minutes)) return null;
  const kinds = Array.isArray(r.kinds) ? MEETING_KINDS.filter((k) => (r.kinds as unknown[]).includes(k)) : [];
  const address = typeof r.address === "string" ? r.address.trim().slice(0, 200) : "";
  const videoLink = typeof r.videoLink === "string" ? r.videoLink.trim().slice(0, 300) : "";
  if (kinds.includes("office") && !address) return null;
  if (kinds.includes("video") && !/^https:\/\/\S+$/.test(videoLink)) return null;
  return { days, startHour, endHour, minutes, mode: r.mode === "ask" ? "ask" : "direct", kinds, address, videoLink };
}
