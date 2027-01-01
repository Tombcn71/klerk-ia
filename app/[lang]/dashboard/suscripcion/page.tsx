import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardLoading } from "@/components/design/dashboard-loading";
import { redirect } from "next/navigation";
import { requireOffice } from "@/lib/auth/session";
import { Page } from "@/components/design/pages/dashboard-suscripcion";
import { getAccount, hasAccess } from "@/lib/billing/accounts";
import { claimByEmail } from "@/lib/billing/start";
import { isInterval, isPlan } from "@/lib/billing/stripe";

export const metadata: Metadata = {
  title: "Suscripción — Klerk IA",
  description: "El espacio de trabajo de Klerk IA: suscripción.",
  robots: { index: false, follow: false },
};

async function Billing({ searchParams }: { searchParams: PageProps<"/[lang]/dashboard/suscripcion">["searchParams"] }) {
  const who = await requireOffice();
  const { officeId, role } = who;
  if (role !== "owner") {
    return (
      <div className="dash">
        <header className="dash-head">
          <h1>Suscripción</h1>
          <p>La suscripción la gestiona el propietario de la oficina.</p>
        </header>
      </div>
    );
  }
  const account = await getAccount(officeId);
  if (!hasAccess(account) && (await claimByEmail(who))) redirect("/dashboard");
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const plan = one(q.plan);
  const interval = one(q.interval);
  const status = one(q.status);
  return (
    <Page
      account={
        account && {
          plan: account.plan,
          interval: account.interval,
          status: account.status,
          trialEnd: account.trialEnd?.toISOString() ?? null,
          periodEnd: account.periodEnd?.toISOString() ?? null,
          cancelAtPeriodEnd: account.cancelAtPeriodEnd,
        }
      }
      preselect={isPlan(plan) && isInterval(interval) ? { plan, interval } : undefined}
      notice={status === "success" || status === "cancelled" ? status : null}
    />
  );
}

export default function DashboardAbonnementPage(props: PageProps<"/[lang]/dashboard/suscripcion">) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <Billing searchParams={props.searchParams} />
    </Suspense>
  );
}
