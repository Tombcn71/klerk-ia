import { randomUUID } from "node:crypto";
import { complete, db } from "@/lib/demo/db";
import { officeMembers } from "@/lib/auth/office";
import { sendMail } from "@/lib/auth/mail";
import { plans } from "@/lib/pricing";
import { getAccount } from "./accounts";

/*
 * One conversation = one chat on the customer's website in which the visitor asked at least one question.
 * Only a random number and the time are kept, never what was said. Above the limit Klerk keeps answering.
 */

let ready: Promise<void> | undefined;

function ensureTables(): Promise<void> {
  const sql = db();
  if (!sql) return Promise.resolve();
  return (ready ??= sql`
    create table if not exists klerk_conversations (
      office_id text not null,
      id text not null,
      created_at timestamptz not null default now(),
      primary key (office_id, id)
    )
  `
    .then(() => complete("klerk_conversations", {}, { klerk_conversations_month_idx: "(office_id, created_at)" }))
    .then(() => sql`
      create table if not exists klerk_usage_mails (
        office_id text not null,
        month text not null,
        plan_limit integer not null,
        percent integer not null,
        primary key (office_id, month, plan_limit, percent)
      )
    `)
    .then(() => undefined)
    .catch((e) => {
      ready = undefined; // a failed connection must not be remembered: the next request tries again
      throw e;
    }));
}

/** Conversations since the first of this month, Spanish time. */
export async function monthConversations(officeId: string): Promise<number> {
  const sql = db();
  if (!sql) return 0;
  await ensureTables();
  const [r] = await sql<{ n: number }[]>`
    select count(*)::int as n from klerk_conversations
    where office_id = ${officeId} and created_at >= date_trunc('month', now(), 'Europe/Madrid')`;
  return r?.n ?? 0;
}

const planOf = (name: string | null | undefined) => plans.find((p) => p.name.toLowerCase() === name?.toLowerCase());

/** How many conversations the plan holds per month; null when the plan is unknown. */
export const planLimit = (plan: string | null | undefined): number | null => planOf(plan)?.conversations ?? null;

/** Counts a conversation once, however many questions it has, and warns the owner when the limit comes near. */
export async function countConversation(officeId: string, conversation: unknown, siteUrl: string): Promise<void> {
  const sql = db();
  if (!sql) return;
  await ensureTables();
  const id = typeof conversation === "string" && /^[a-f0-9]{32}$/.test(conversation) ? conversation : randomUUID();
  const added = await sql`insert into klerk_conversations (office_id, id) values (${officeId}, ${id}) on conflict do nothing returning id`;
  if (added.length > 0) await warn(officeId, siteUrl);
}

async function warn(officeId: string, siteUrl: string): Promise<void> {
  const sql = db();
  const plan = planOf((await getAccount(officeId))?.plan);
  if (!sql || !plan) return;
  const limit = plan.conversations;
  const used = await monthConversations(officeId);
  const percent = used >= limit ? 100 : used >= limit * 0.8 ? 80 : 0;
  if (!percent) return;

  // Whoever writes the row sends the mail, so each warning goes out once a month, also with two visitors at the same time.
  const month = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit" }).format(new Date());
  const mine = await sql`
    insert into klerk_usage_mails (office_id, month, plan_limit, percent) values (${officeId}, ${month}, ${limit}, ${percent})
    on conflict do nothing returning percent`;
  if (mine.length === 0) return;

  const owner = (await officeMembers(officeId)).find((m) => m.owner);
  const sent =
    owner &&
    (await sendMail({
      to: owner.email,
      subject: percent === 100 ? `Has usado tus ${limit} conversaciones de este mes` : `Has usado ${used} de tus ${limit} conversaciones`,
      lines: [
        percent === 100
          ? `Este mes Klerk ha tenido ${used} conversaciones. Con eso has usado las ${limit} conversaciones de tu plan ${plan.name}.`
          : `Este mes Klerk ha tenido ${used} de las ${limit} conversaciones de tu plan ${plan.name}.`,
        "No tienes que hacer nada: Klerk sigue respondiendo en tu web con normalidad. El día 1 del mes la cuenta empieza de nuevo.",
      ],
      button: { label: "Ver tu resumen", url: `${siteUrl}/dashboard` },
    }).catch(() => undefined));
  // Not sent: the next conversation tries again.
  if (!sent) await sql`delete from klerk_usage_mails where office_id = ${officeId} and month = ${month} and plan_limit = ${limit} and percent = ${percent}`;
}

/** The same count for every office at once, for the admin. */
export async function monthCountsByOffice(): Promise<Map<string, number>> {
  const sql = db();
  if (!sql) return new Map();
  await ensureTables();
  const rows = await sql<{ office_id: string; n: number }[]>`
    select office_id, count(*)::int as n from klerk_conversations
    where created_at >= date_trunc('month', now(), 'Europe/Madrid') group by office_id`;
  return new Map(rows.map((r) => [r.office_id, r.n]));
}
