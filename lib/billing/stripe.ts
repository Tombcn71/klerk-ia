import Stripe from "stripe";
import { plans } from "@/lib/pricing";

let client: Stripe | undefined;

/** Lazy Stripe client. Returns null while STRIPE_SECRET_KEY is not set. */
export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return (client ??= new Stripe(key));
}

export type Interval = "month" | "year";

export const planIds = plans.map((p) => p.name.toLowerCase());

/** The key under which a price is stored in Stripe (see scripts/stripe-setup.mjs). */
export const lookupKey = (plan: string, interval: Interval) => `klerk_${plan.toLowerCase()}_${interval}`;

export const isPlan = (v: unknown): v is string => typeof v === "string" && planIds.includes(v.toLowerCase());
export const isInterval = (v: unknown): v is Interval => v === "month" || v === "year";

/**
 * The Stripe price for a plan. When the amount in lib/pricing.ts has changed, a new Stripe price takes over the lookup key,
 * so nobody ever pays another amount than the one on the site. Running subscriptions keep the price they started with.
 */
export async function priceFor(s: Stripe, plan: string, interval: Interval): Promise<string | null> {
  const p = plans.find((x) => x.name.toLowerCase() === plan.toLowerCase());
  const key = lookupKey(plan, interval);
  const current = (await s.prices.list({ lookup_keys: [key], active: true })).data[0];
  if (!p || !current) return null;
  const amount = (interval === "year" ? p.yearTotal : p.monthly) * 100;
  if (current.unit_amount === amount) return current.id;
  const next = await s.prices.create({
    product: typeof current.product === "string" ? current.product : current.product.id,
    currency: "eur",
    unit_amount: amount,
    tax_behavior: "exclusive",
    recurring: { interval },
    lookup_key: key,
    transfer_lookup_key: true,
    metadata: { klerk_key: key },
  });
  return next.id;
}

/** Reads plan and interval back from a price's lookup key. */
export function fromLookupKey(key: string | null | undefined): { plan: string; interval: Interval } | null {
  const m = key?.match(/^klerk_([a-z]+)_(month|year)$/);
  return m ? { plan: m[1], interval: m[2] as Interval } : null;
}

/** The site's own address, for return links. */
export function siteUrl(request: Request): string {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || new URL(request.url).origin;
}
