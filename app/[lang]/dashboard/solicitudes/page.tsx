import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardLoading } from "@/components/design/dashboard-loading";
import { requireAccess } from "@/lib/billing/access";
import { RequestCard } from "@/components/design/dashboard-views";
import { requestsFor } from "@/lib/requests";

export const metadata: Metadata = {
  title: "Solicitudes — Klerk IA",
  description: "Todas las citas y solicitudes que Klerk ha recogido para ti.",
  robots: { index: false, follow: false },
};

async function Requests() {
  const { officeId } = await requireAccess();
  const list = await requestsFor(officeId);
  return (
    <div className="dash">
      <header className="dash-head">
        <h1>Solicitudes</h1>
        <p>Todas las citas y solicitudes que Klerk ha recogido para ti.</p>
      </header>
      {list.length === 0 ? (
        <section className="dash-card">
          <p className="dash-empty">Todavía no hay solicitudes. En cuanto un visitante pida una cita o un presupuesto, aparecerá aquí.</p>
        </section>
      ) : (
        <div className="dash-list">
          {list.map((r) => (
            <RequestCard key={r.id} r={r} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DashboardAanvragenPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <Requests />
    </Suspense>
  );
}
