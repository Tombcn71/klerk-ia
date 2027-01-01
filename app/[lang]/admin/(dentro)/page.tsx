import type { Metadata } from "next";
import { Suspense } from "react";
import { CrmBoard } from "@/components/design/crm-board";
import { DashboardLoading } from "@/components/design/dashboard-loading";
import { requireAdmin } from "@/lib/admin";
import { dutchDay } from "@/lib/crm";
import { lastDays, listProspects } from "@/lib/prospects";

export const metadata: Metadata = { title: "Llamar a empresas — Klerk IA", robots: { index: false, follow: false } };

async function Crm() {
  await requireAdmin();
  const [prospects, days] = await Promise.all([listProspects(), lastDays()]);
  return <CrmBoard prospects={prospects} days={days} today={dutchDay()} tomorrow={dutchDay(1)} />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <Crm />
    </Suspense>
  );
}
