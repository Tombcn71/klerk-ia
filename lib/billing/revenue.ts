import type Stripe from "stripe";

/**
 * What a subscription brings in per month, in euro cents and without VAT: yearly payments spread over twelve months,
 * lasting discounts taken off. Trials, failed payments and free accounts are 0.
 */
export function monthlyCents(sub: Stripe.Subscription, now = Date.now()): number {
  if (sub.status !== "active") return 0;
  let cents = 0;
  for (const item of sub.items.data) {
    const every = item.price.recurring;
    if (!every) continue;
    const months = (every.interval === "year" ? 12 : 1) * every.interval_count;
    let amount = (item.price.unit_amount ?? 0) * (item.quantity ?? 1);
    for (const d of sub.discounts) {
      const coupon = typeof d === "string" ? null : d.source.coupon;
      if (!coupon || typeof coupon === "string" || typeof d === "string") continue;
      if (coupon.duration === "once" || (d.end && d.end * 1000 <= now)) continue;
      amount = coupon.percent_off ? amount * (1 - coupon.percent_off / 100) : amount - (coupon.amount_off ?? 0);
    }
    cents += Math.max(0, amount) / months;
  }
  return Math.round(cents);
}

/** Cents per month for every subscription that is being paid, by subscription id. Null when Stripe cannot be reached. */
export async function paidSubscriptions(s: Stripe | null): Promise<Map<string, number> | null> {
  if (!s) return null;
  try {
    const paid = new Map<string, number>();
    const options = { timeout: 8000, maxNetworkRetries: 1 };
    for await (const sub of s.subscriptions.list({ status: "active", limit: 100, expand: ["data.discounts.source.coupon"] }, options)) {
      const cents = monthlyCents(sub);
      if (cents > 0) paid.set(sub.id, cents);
    }
    return paid;
  } catch (e) {
    console.error("revenue from Stripe failed", e instanceof Error ? e.message : e);
    return null;
  }
}
