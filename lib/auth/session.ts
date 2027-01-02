import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/demo/db";
import { getAssistantForOffice } from "@/lib/assistants";
import { isAdmin, WATCH_COOKIE } from "./admin";
import { auth } from "./server";

export type Role = "owner" | "member";
export type Viewer = {
  userId: string;
  name: string;
  email: string;
  /** Everything (assistant, requests, files, subscription) belongs to the office. Null while an invitation is waiting for an answer. */
  officeId: string | null;
  role: Role;
  /** Name of the customer an admin is looking along with; the office is then that customer's. */
  watching?: string;
};

/** What to call an office: its business when Klerk knows the website, otherwise the name of the office. Null when it does not exist. */
export async function officeName(officeId: string): Promise<string | null> {
  const sql = db();
  if (!sql) return null;
  const [row] = await sql<{ name: string }[]>`select name from klerk_offices where id = ${officeId}`;
  return row ? (await getAssistantForOffice(officeId))?.data.site.name || row.name : null;
}

/** The office someone works in: the one joined last. */
export async function officeOf(userId: string): Promise<{ officeId: string; role: Role } | null> {
  const sql = db();
  if (!sql) return null;
  const [row] = await sql<{ organizationId: string; role: string }[]>`
    select "organizationId", role from klerk_office_members where "userId" = ${userId} order by "createdAt" desc, id limit 1`;
  return row ? { officeId: row.organizationId, role: row.role === "owner" ? "owner" : "member" } : null;
}

export type OpenInvitation = { id: string; officeId: string; office: string };

export async function openInvitations(email: string): Promise<OpenInvitation[]> {
  const sql = db();
  if (!sql) return [];
  return sql<OpenInvitation[]>`
    select i.id, i."organizationId" as "officeId", o.name as office
    from klerk_office_invitations i join klerk_offices o on o.id = i."organizationId"
    where lower(i.email) = ${email.toLowerCase()} and i.status = 'pending' and i."expiresAt" > now()
    order by i."createdAt" desc`;
}

/** Nobody fills in an organisation: the first visit makes the office. The fixed id keeps two requests at once from making two. */
async function createOffice(userId: string, name: string): Promise<{ officeId: string; role: Role }> {
  const sql = db();
  if (!sql) throw new Error("no database");
  const id = `kantoor_${userId}`;
  await sql.begin(async (tx) => {
    await tx`insert into klerk_offices (id, name, slug, "createdAt") values (${id}, ${`Oficina de ${name}`.slice(0, 100)}, ${id.toLowerCase()}, now()) on conflict do nothing`;
    await tx`insert into klerk_office_members (id, "organizationId", "userId", role, "createdAt") values (${`${id}_owner`}, ${id}, ${userId}, 'owner', now()) on conflict do nothing`;
  });
  return { officeId: id, role: "owner" };
}

/** Who is signed in, checked against the database; null when nobody is. */
export const viewer = cache(async (): Promise<Viewer | null> => {
  const watched = (await cookies()).get(WATCH_COOKIE)?.value;
  const watching = watched && (await isAdmin()) ? await officeName(watched) : null;
  // As a colleague, not as the owner: the subscription and the colleagues stay with the customer.
  if (watched && watching) return { userId: "admin", name: "Martina", email: "", officeId: watched, role: "member", watching };
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id: userId, name, email } = session.user;
  let office = await officeOf(userId);
  if (!office && (await openInvitations(email)).length === 0) office = await createOffice(userId, name);
  return { userId, name, email, officeId: office?.officeId ?? null, role: office?.role ?? "member" };
});

/** For dashboard pages: the signed-in person and their office, or on to the right screen. */
export async function requireOffice(): Promise<Viewer & { officeId: string }> {
  const v = await viewer();
  if (!v) redirect("/acceder");
  if (!v.officeId) redirect("/invitacion");
  return { ...v, officeId: v.officeId };
}
