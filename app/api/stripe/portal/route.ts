import { NextResponse } from "next/server";
import { viewer } from "@/lib/auth/session";
import { getAccount } from "@/lib/billing/accounts";
import { siteUrl, stripe } from "@/lib/billing/stripe";

/** Opens Stripe's customer portal (invoices, card, change plan, cancel) for the owner of the office. */
export async function POST(request: Request) {
  const who = await viewer();
  const officeId = who?.officeId;
  if (!officeId) return NextResponse.json({ error: "auth" }, { status: 401 });
  if (who.role !== "owner") return NextResponse.json({ error: "owner" }, { status: 403 });
  const s = stripe();
  if (!s) return NextResponse.json({ error: "not-configured" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { lang?: unknown } | null;
  const prefix = "";
  const account = await getAccount(officeId);
  if (!account?.customerId) return NextResponse.json({ error: "no-customer" }, { status: 404 });

  const session = await s.billingPortal.sessions.create({
    customer: account.customerId,
    return_url: `${siteUrl(request)}${prefix}/dashboard/suscripcion`,
  });
  return NextResponse.json({ url: session.url });
}
