import { db } from "@/lib/demo/db";

export type OfficeMember = { id: string; userId: string; name: string; email: string; owner: boolean };
export type OfficeInvitation = { id: string; email: string };

export async function officeMembers(officeId: string): Promise<OfficeMember[]> {
  const sql = db();
  if (!sql) return [];
  const rows = await sql<OfficeMember[]>`
    select m.id, u.id as "userId", u.name, u.email, m.role = 'owner' as owner
    from klerk_office_members m join klerk_users u on u.id = m."userId"
    where m."organizationId" = ${officeId} order by m."createdAt"`;
  return rows.map((r) => ({ ...r }));
}

export async function officeInvitations(officeId: string): Promise<OfficeInvitation[]> {
  const sql = db();
  if (!sql) return [];
  const rows = await sql<OfficeInvitation[]>`
    select id, email from klerk_office_invitations
    where "organizationId" = ${officeId} and status = 'pending' and "expiresAt" > now() order by "createdAt"`;
  return rows.map((r) => ({ ...r }));
}
