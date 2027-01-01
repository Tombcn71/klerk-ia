"use client";

import { euro, plans as plansData } from "@/lib/pricing";
import { GoogleLogo, MicrosoftLogo } from "./provider-logos";
import { useLang } from "./link";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  CreditCard,
  FileText,
  Sparkles,
} from "lucide-react";
import { Switch } from "./ui/switch";
import { ConnectSetup, TrainSetup, type AssistantView } from "./assistant-setup";
import { LookSetup } from "./look-setup";

type Screen = "train" | "connect" | "look" | "billing";
const titles: Record<Screen, { title: string; subtitle: string }> = {
  train: {
    title: "Entrena a Klerk",
    subtitle: "Tu web, tus precios y tus documentos. Así Klerk lo sabe todo sobre tu negocio.",
  },
  connect: {
    title: "Conexiones",
    subtitle: "Conecta tu agenda y pon a Klerk en tu web.",
  },
  look: {
    title: "El aspecto de Klerk",
    subtitle: "Así se ve Klerk en tu web.",
  },
  billing: {
    title: "Tu suscripción",
    subtitle: "Elige lo que te encaje. Puedes cancelar cuando quieras.",
  },
};

export function SaasScreen({
  screen,
  billing,
  assistant,
}: {
  screen: Screen;
  billing?: React.ComponentProps<typeof Billing>;
  assistant?: AssistantView | null;
}) {
  const info = titles[screen];
  return (
    <div className="dash">
      <header className="dash-head">
        <h1>{info.title}</h1>
        <p>{info.subtitle}</p>
      </header>
      {screen === "train" ? <TrainSetup initial={assistant ?? null} /> : screen === "connect" ? <ConnectSetup key={assistant?.key ?? "untrained"} initial={assistant ?? null} /> : screen === "look" ? <LookSetup initial={assistant ?? null} /> : <Billing {...billing} />}
    </div>
  );
}

export type BillingAccount = {
  plan: string | null;
  interval: "month" | "year" | null;
  status: string | null;
  trialEnd: string | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
};

const dateText = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }) : "";

export function Billing({
  publicPage = false,
  account = null,
  preselect,
  notice,
}: {
  publicPage?: boolean;
  account?: BillingAccount | null;
  preselect?: { plan: string; interval: "month" | "year" };
  notice?: "success" | "cancelled" | null;
}) {
  const lang = useLang();
  const [annual, setAnnual] = useState((account?.interval ?? preselect?.interval) === "year");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const running = account?.status === "trialing" || account?.status === "active" || account?.status === "past_due";
  const current = running ? account?.plan?.toLowerCase() : null;
  const highlight = (running ? current : preselect?.plan.toLowerCase()) ?? "crecimiento";
  const plans = plansData.map((p) => ({ name: p.name, price: annual ? p.yearly : p.monthly, desc: p.desc, perks: p.perks }));

  // Back from Stripe with the browser's back button: the page is shown as it was left, so the buttons must work again.
  useEffect(() => {
    const reset = () => setBusy(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  // Starts the checkout (new customers) or opens the Stripe portal (everyone with a subscription).
  async function go(path: "checkout" | "portal", plan?: string) {
    setBusy(plan ?? "portal");
    setError(false);
    try {
      const res = await fetch(`/api/stripe/${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan: plan?.toLowerCase(), interval: annual ? "year" : "month", lang }),
      });
      const json = (await res.json().catch(() => null)) as { url?: string } | null;
      if (json?.url) {
        window.location.assign(json.url);
        return;
      }
      // Already a customer, or a colleague: their own page tells how it stands.
      if (publicPage && (res.status === 409 || res.status === 403)) {
        window.location.assign("/dashboard/suscripcion");
        return;
      }
    } catch {
      // falls through to the message
    }
    setError(true);
    setBusy(null);
  }

  const statusPill =
    account?.status === "trialing"
      ? "Prueba gratis"
      : account?.status === "active"
        ? "Activa"
        : account?.status === "past_due"
          ? "Pago fallido"
          : null;

  return (
    <>
      {!publicPage && notice === "success" && (
        <div className="billing-current saas-card">
          <span className="welcome-icon">
            <CheckCircle2 size={22} />
          </span>
          <div>
            <strong>Bienvenido a Klerk.</strong>
            <p>Tu prueba ha empezado. Tu suscripción puede tardar unos segundos en aparecer aquí abajo.</p>
          </div>
        </div>
      )}
      {!publicPage && (
        <div className="billing-current saas-card">
          <span className="welcome-icon">
            <Sparkles size={22} />
          </span>
          {running && account ? (
            <>
              <div>
                <strong>
                  Klerk {plansData.find((p) => p.name.toLowerCase() === current)?.name ?? ""}
                  {account.interval === "year" ? " · jaarlijks" : " · maandelijks"}
                </strong>
                <p>
                  {account.status === "trialing"
                    ? `Tu prueba dura hasta el ${dateText(account.trialEnd)}. Después, tu suscripción empieza sola.`
                    : account.cancelAtPeriodEnd
                      ? `Tu suscripción termina el ${dateText(account.periodEnd)}.`
                      : `Tu próximo pago es el ${dateText(account.periodEnd)}.`}
                </p>
              </div>
              <span className="status-pill">{statusPill}</span>
              <button className="button button-outline" onClick={() => go("portal")} disabled={busy !== null}>
                Gestionar suscripción
              </button>
            </>
          ) : (
            <>
              <div>
                <strong>Empieza gratis con Klerk</strong>
                <p>Elige un plan y pruébalo 14 días gratis. Puedes cancelar cuando quieras.</p>
              </div>
              <span className="status-pill">Sin suscripción todavía</span>
            </>
          )}
        </div>
      )}
      {error && (
        <p className="pricing-disclaimer" role="alert">
          No ha funcionado. Vuelve a intentarlo en un momento o contacta con nosotros.
        </p>
      )}
      <div className="billing-toggle">
        <span>Mensual</span>
        <Switch checked={annual} onCheckedChange={setAnnual} aria-label="Pagar anualmente" />
        <span>
          Anual <b>2 meses gratis</b>
        </span>
      </div>
      <div className="pricing-grid" id="planes">
        {plans.map((plan) => {
          const id = plan.name.toLowerCase();
          const recommended = id === highlight;
          return (
            <article className={`saas-card pricing-card ${recommended ? "recommended-plan" : ""}`} key={plan.name}>
              {recommended && (
                <span className="recommended-label">
                  {publicPage ? "RECOMENDADO" : current === id ? "TU PLAN" : "EL MEJOR COMPAÑERO PARA TU OFICINA"}
                </span>
              )}
              <h2>{plan.name}</h2>
              <p>{publicPage && plan.name === "Crecimiento" ? "Más margen para tu web." : plan.desc}</p>
              <div className="plan-price">
                {plan.price} €
                <span>/ mes</span>
              </div>
              <small>
                {annual
                  ? `Con pago anual · ${euro(plansData.find((x) => x.name === plan.name)!.yearTotal)} al año`
                  : "Cancelable cada mes"}
              </small>
              {publicPage ? (
                <button
                  className={`button ${recommended ? "button-dark" : "button-outline"}`}
                  onClick={() => go("checkout", plan.name)}
                  disabled={busy !== null}
                >
                  Prueba {plan.name} gratis <ArrowUpRight size={16} />
                </button>
              ) : (
                <button
                  className={`button ${recommended ? "button-dark" : "button-outline"}`}
                  onClick={() => (running ? go("portal") : go("checkout", plan.name))}
                  disabled={busy !== null || current === id}
                >
                  {current === id ? "Tu plan" : running ? `Cambiar a ${plan.name}` : `Empieza ${plan.name} gratis`}
                  {current !== id && <ArrowUpRight size={16} />}
                </button>
              )}
              <div className="plan-perks">
                {plan.perks.map((perk) => (
                  <span key={perk}>
                    {perk.includes("Google") ? <GoogleLogo /> : perk.includes("Microsoft") ? <MicrosoftLogo /> : <Check size={15} />}
                    {perk}
                  </span>
                ))}
              </div>
            </article>
          );
        })}
      </div>
      <p className="pricing-disclaimer">IVA no incluido. Klerk es para empresas en España.</p>
      {!publicPage && (
        <article className="saas-card invoices-card">
          <div className="card-heading">
            <div>
              <h2>Facturas</h2>
              <p>Tu resumen de pagos.</p>
            </div>
            <CreditCard size={20} />
          </div>
          {running ? (
            <div className="invoice-empty">
              <FileText size={25} />
              <strong>Tus facturas y datos de pago</strong>
              <button className="text-link" onClick={() => go("portal")} disabled={busy !== null}>
                Verlas en tu gestión <ArrowUpRight size={15} />
              </button>
            </div>
          ) : (
            <div className="invoice-empty">
              <FileText size={25} />
              <strong>Todo limpio.</strong>
              <span>Tu prueba es gratis. Todavía no hay facturas.</span>
            </div>
          )}
        </article>
      )}
    </>
  );
}

