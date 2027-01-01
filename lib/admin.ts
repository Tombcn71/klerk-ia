import { redirect } from "next/navigation";
import { db } from "@/lib/demo/db";
import { isAdmin } from "@/lib/auth/admin";
import { monthCountsByOffice } from "@/lib/billing/usage";
import { getAssistantForOffice } from "@/lib/assistants";
import { getAccount } from "@/lib/billing/accounts";
import { hasCalendar } from "@/lib/calendar/store";
import { monthCounts } from "@/lib/requests";

/** Every admin page and action calls this itself. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/acceder");
}

export type Customer = {
  officeId: string;
  name: string;
  email: string;
  since: Date;
  site: string;
  plan: string | null;
  status: string | null;
  subscriptionId: string | null;
  trialEnd: Date | null;
  cancels: boolean;
  conversations: number;
  requests: number;
  /** What still has to be set up. */
  missing: string[];
};

/** Everyone with an account, newest first, with what they still have to set up. */
export async function listCustomers(): Promise<Customer[]> {
  const sql = db();
  if (!sql) return [];
  const offices = await sql<{ id: string; name: string; email: string; since: Date }[]>`
    select o.id, u.name, u.email, u."createdAt" as since
    from klerk_offices o join klerk_office_members m on m."organizationId" = o.id and m.role = 'owner' join klerk_users u on u.id = m."userId"
    order by u."createdAt" desc limit 200`;
  const conversations = await monthCountsByOffice();
  return Promise.all(
    offices.map(async (o) => {
      const [account, a, calendar, counts] = await Promise.all([getAccount(o.id), getAssistantForOffice(o.id), hasCalendar(o.id), monthCounts(o.id)]);
      const missing = [!a && "leer la web", !a?.prices.trim() && "precios", !a?.notifyEmail && "correo para solicitudes", !calendar && "agenda", !a?.installedAt && "Klerk en la web"];
      return {
        officeId: o.id,
        name: a?.data.site.name || o.name,
        email: o.email,
        since: o.since,
        site: a?.siteUrl ?? "",
        plan: account?.plan ?? null,
        status: account?.status ?? null,
        subscriptionId: account?.subscriptionId ?? null,
        trialEnd: account?.trialEnd ?? null,
        cancels: account?.cancelAtPeriodEnd ?? false,
        conversations: conversations.get(o.id) ?? 0,
        requests: counts.requests,
        missing: missing.filter((m): m is string => Boolean(m)),
      };
    }),
  );
}
