import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardLoading } from "@/components/design/dashboard-loading";
import { requireAccess } from "@/lib/billing/access";
import { Page } from "@/components/design/pages/dashboard-entrenar";
import { assistantView, getAssistantForOffice } from "@/lib/assistants";

export const metadata: Metadata = {
  title: "Entrena a Klerk — Klerk IA",
  description: "Tu web, tus precios y tus documentos.",
  robots: { index: false, follow: false },
};

async function Setup() {
  const { officeId } = await requireAccess();
  const a = await getAssistantForOffice(officeId);
  return <Page assistant={a && assistantView(a)} />;
}

export default function DashboardTrainPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <Setup />
    </Suspense>
  );
}
