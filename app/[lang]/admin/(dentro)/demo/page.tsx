import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardLoading } from "@/components/design/dashboard-loading";
import { DemoMaker } from "@/components/design/demo-maker";
import { requireAdmin } from "@/lib/admin";
import { hostOf, stageOf } from "@/lib/crm";
import { listDemos } from "@/lib/demos";
import { listProspects } from "@/lib/prospects";

export const metadata: Metadata = { title: "Demo — Klerk IA", robots: { index: false, follow: false } };

async function Demos({ searchParams }: { searchParams: PageProps<"/[lang]/admin/demo">["searchParams"] }) {
  await requireAdmin();
  const q = await searchParams;
  const [demos, prospects] = await Promise.all([listDemos(), listProspects()]);
  // A company from the call list with the same website: then "Enviada" also counts there.
  const byHost = new Map(prospects.filter((p) => hostOf(p.website)).map((p) => [hostOf(p.website), p]));
  const list = demos.map((d) => {
    const p = byHost.get(hostOf(d.site));
    return { ...d, prospectId: p?.id ?? null, sent: p ? ["demo", "klant"].includes(stageOf(p)) : false };
  });
  const site = typeof q.site === "string" ? q.site.slice(0, 300) : "";
  return <DemoMaker key={site} demos={list} site={site} />;
}

export default function AdminDemoPage(props: PageProps<"/[lang]/admin/demo">) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <Demos searchParams={props.searchParams} />
    </Suspense>
  );
}
