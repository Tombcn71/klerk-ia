import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardLoading } from "@/components/design/dashboard-loading";
import { requireAccess } from "@/lib/billing/access";
import { Page } from "@/components/design/pages/dashboard-asistente";
import { assistantView, getAssistantForOffice } from "@/lib/assistants";

export const metadata: Metadata = {
  title: "Conexiones — Klerk IA",
  description: "Conecta tu agenda y pon a Klerk en tu web.",
  robots: { index: false, follow: false },
};

async function Setup() {
  const { officeId } = await requireAccess();
  const a = await getAssistantForOffice(officeId);
  return <Page assistant={a && assistantView(a)} />;
}

export default function DashboardAssistentPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <Setup />
    </Suspense>
  );
}
