import { NextResponse } from "next/server";
import { viewer } from "@/lib/auth/session";
import { getAccount, hasAccess, paymentsOn, saveCustomer } from "@/lib/billing/accounts";
import { isInterval, isPlan, priceFor, siteUrl, stripe } from "@/lib/billing/stripe";
import { clientIp, rateLimit } from "@/lib/demo/rate-limit";
import { trialDays } from "@/lib/pricing";

/**
 * Starts the Stripe Checkout (14 days free) and returns its address. Someone new comes straight from the pricing page and
 * makes an account afterwards (/bienvenida); for someone who is signed in the subscription goes to their office right away.
 */
export async function POST(request: Request) {
  if (!rateLimit(`checkout:${clientIp(request)}`, 30)) return NextResponse.json({ error: "rate" }, { status: 429 });
  const s = stripe();
  // Without payments the plan buttons lead straight to making an account.
  if (!paymentsOn) return NextResponse.json({ url: (await viewer()) ? "/dashboard" : "/registro" });
  if (!s) return NextResponse.json({ error: "not-configured" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { plan?: unknown; interval?: unknown; lang?: unknown } | null;
  if (!isPlan(body?.plan) || !isInterval(body?.interval)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const lang = "es";
  const site = siteUrl(request);

  const who = await viewer();
  const officeId = who?.officeId ?? undefined;
  if (who && (!officeId || who.role !== "owner")) return NextResponse.json({ error: "owner" }, { status: 403 });

  let customer: string | undefined;
  if (who && officeId) {
    const account = await getAccount(officeId);
    // Someone with a running subscription changes plan in the Stripe portal, not through a second checkout.
    if (hasAccess(account)) return NextResponse.json({ error: "has-subscription" }, { status: 409 });
    customer = account?.customerId ?? undefined;
    if (!customer) {
      customer = (await s.customers.create({ email: who.email, name: who.name || undefined, metadata: { office_id: officeId } })).id;
      await saveCustomer(officeId, customer);
    }
  }

  const price = await priceFor(s, body.plan, body.interval);
  if (!price) return NextResponse.json({ error: "no-price" }, { status: 500 });

  const session = await s.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    subscription_data: { trial_period_days: trialDays, ...(officeId && { metadata: { office_id: officeId } }) },
    ...(customer && { customer, client_reference_id: officeId, customer_update: { name: "auto", address: "auto" } }),
    locale: lang,
    // Named here on purpose: left to the Stripe dashboard, Checkout drops iDEAL for a subscription. No separate direct debit:
    // paying with iDEAL already sets that up for the months after.
    allowed_payment_method_types: ["ideal", "card"],
    allow_promotion_codes: true,
    billing_address_collection: "required",
    // Stripe Tax works out the VAT: reverse charge (0%) for a business in another EU country, the set rate in Spain.
    // Reverse charge needs the customer's VAT number, so it has to be filled in.
    automatic_tax: { enabled: true },
    tax_id_collection: { enabled: true, required: "if_supported" },
    success_url: officeId ? `${site}/dashboard/suscripcion?status=success` : `${site}/bienvenida?start={CHECKOUT_SESSION_ID}`,
    cancel_url: officeId ? `${site}/dashboard/suscripcion?status=cancelled` : `${site}/precios`,
  });
  return NextResponse.json({ url: session.url });
}
