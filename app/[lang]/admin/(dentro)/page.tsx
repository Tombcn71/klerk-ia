import type { Metadata } from "next";
import { Suspense } from "react";
import { Eye } from "lucide-react";
import { DashboardLoading } from "@/components/design/dashboard-loading";
import { listCustomers, requireAdmin, type Customer } from "@/lib/admin";
import { paidSubscriptions } from "@/lib/billing/revenue";
import { stripe } from "@/lib/billing/stripe";
import { planLimit } from "@/lib/billing/usage";
import { watchAction } from "../actions";

export const metadata: Metadata = { title: "Clientes — Klerk IA", robots: { index: false, follow: false } };

const day = (d: Date) => new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "long" }).format(d);

/** Whole euros without decimals, otherwise with cents. */
const money = (cents: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(cents / 100);

function subscription(c: Customer, paid: Map<string, number> | null): string {
  if (!c.status) return "Sin suscripción";
  const plan = c.plan ? c.plan.charAt(0).toUpperCase() + c.plan.slice(1) : "Suscripción";
  const end = c.cancels ? ", después se cancela" : "";
  if (c.status === "trialing") return `${plan}, prueba hasta el ${c.trialEnd ? day(c.trialEnd) : "desconocido"}${end}`;
  if (c.status === "active") return `${plan}, ${paid && !paid.has(c.subscriptionId ?? "") ? "gratis" : "pagando"}${end}`;
  if (c.status === "past_due") return `${plan}, pago fallido`;
  return `${plan}, cancelada`;
}

async function Customers() {
  await requireAdmin();
  const [list, paid] = await Promise.all([listCustomers(), paidSubscriptions(stripe())]);
  const total = paid ? [...paid.values()].reduce((a, b) => a + b, 0) : 0;
  return (
    <div className="dash">
      <header className="dash-head">
        <h1>Hola de nuevo, Martina.</h1>
      </header>
      <section className="dash-stats" aria-label="Ingresos">
        <div className="dash-stat">
          <span>Ingresos mensuales</span>
          <strong>{paid ? money(total) : "–"}</strong>
          <small>{paid ? `de ${paid.size} ${paid.size === 1 ? "cliente que paga" : "clientes que pagan"}, IVA no incluido` : "Stripe no está disponible ahora"}</small>
        </div>
      </section>
      <h2>Clientes ({list.length})</h2>
      {list.length === 0 && <p className="dash-empty">Todavía no hay clientes.</p>}
      <div className="dash-list">
        {list.map((c) => {
          const limit = planLimit(c.plan);
          return (
            <article key={c.officeId} className="dash-request">
              <header>
                <div>
                  <strong>{c.name}</strong>
                  <span className={`dash-badge ${c.status === "active" || c.status === "trialing" ? "appointment" : ""}`}>{subscription(c, paid)}</span>
                </div>
                <small>desde el {day(c.since)}</small>
              </header>
              <p className="dash-contact">
                <a href={`mailto:${c.email}`}>{c.email}</a>
                {c.site && (
                  <a href={c.site} target="_blank" rel="noopener noreferrer">
                    {new URL(c.site).hostname.replace(/^www\./, "")}
                  </a>
                )}
              </p>
              <p className="dash-empty">
                Este mes: {c.conversations}
                {limit ? ` de ${limit}` : ""} conversaciones, {c.requests} {c.requests === 1 ? "solicitud" : "solicitudes"}.
                <br />
                {c.missing.length === 0 ? "Todo está configurado." : `Falta todavía: ${c.missing.join(", ")}.`}
              </p>
              <form action={watchAction}>
                <input type="hidden" name="office" value={c.officeId} />
                <button type="submit" className="button button-outline">
                  <Eye size={15} /> Ver su panel
                </button>
              </form>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <Customers />
    </Suspense>
  );
}
