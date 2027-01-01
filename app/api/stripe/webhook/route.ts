import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { planReminder, sync } from "@/lib/billing/start";
import { siteUrl, stripe } from "@/lib/billing/stripe";

/** Stripe tells us here what happens to a subscription; the database only mirrors it. */
export async function POST(request: Request) {
  const s = stripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!s || !secret || !signature) return NextResponse.json({ error: "not-configured" }, { status: 503 });

  let event: Stripe.Event;
  try {
    event = s.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "signature" }, { status: 400 });
  }

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      await sync(event.data.object as Stripe.Subscription);
      break;
    }
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode === "subscription" && typeof session.subscription === "string") {
        const sub = await s.subscriptions.retrieve(session.subscription);
        await sync(sub);
        await planReminder(session, sub, siteUrl(request));
      }
      break;
    }
  }
  return NextResponse.json({ received: true });
}
