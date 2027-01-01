import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardLoading } from "@/components/design/dashboard-loading";
import { requireAccess } from "@/lib/billing/access";
import { SaasScreen } from "@/components/design/saas-screens";
import { assistantView, getAssistantForOffice } from "@/lib/assistants";

export const metadata: Metadata = {
  title: "El aspecto de Klerk — Klerk IA",
  description: "Nombre, color y foto de tu asistente.",
  robots: { index: false, follow: false },
};

async function Setup() {
  const { officeId } = await requireAccess();
  const a = await getAssistantForOffice(officeId);
  return <SaasScreen screen="look" assistant={a && assistantView(a)} />;
}

export default function DashboardUiterlijkPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <Setup />
    </Suspense>
  );
}
