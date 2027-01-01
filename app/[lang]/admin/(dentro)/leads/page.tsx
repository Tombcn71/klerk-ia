import type { Metadata } from "next";
import { Suspense } from "react";
import { CrmBoard } from "@/components/design/crm-board";
import { DashboardLoading } from "@/components/design/dashboard-loading";
import { requireAdmin } from "@/lib/admin";
import { dutchDay, hostOf } from "@/lib/crm";
import { listDemos } from "@/lib/demos";
import { lastDays, listProspects } from "@/lib/prospects";

export const metadata: Metadata = { title: "Leads — Klerk IA", robots: { index: false, follow: false } };

async function Crm() {
  await requireAdmin();
  const [prospects, days, demos] = await Promise.all([listProspects(), lastDays(), listDemos()]);
  // Oldest first, so the newest demo of a website is the one that stays.
  const links = Object.fromEntries(demos.reverse().map((d) => [hostOf(d.site), d.link]));
  return <CrmBoard links={links} prospects={prospects} days={days} today={dutchDay()} tomorrow={dutchDay(1)} />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <Crm />
    </Suspense>
  );
}
