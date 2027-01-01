import type Stripe from "stripe";
import type { Viewer } from "@/lib/auth/session";
import { cancelMail, sendMail } from "@/lib/auth/mail";
import { getAccount, hasAccess, saveSubscription } from "./accounts";
import { fromLookupKey, stripe } from "./stripe";

/*
 * A new customer first picks a plan and leaves their payment details at Stripe, and makes the account after that.
 * Until then the subscription belongs to nobody: `office_id` in its metadata is empty. The id of the checkout, which only
 * the payer has (in the address after paying and in the mail), ties it to the account.
 */

const SESSION_ID = /^cs_(test|live)_\w{10,200}$/;
/** Someone who closes the screen after paying gets the link by mail; whoever carries on straight away never sees that mail. */
const REMINDER_DELAY = "in 30 min";

const seconds = (n: number | null | undefined) => (n ? new Date(n * 1000) : null);
const planOf = (sub: Stripe.Subscription) => {
  const price = sub.items.data[0]?.price;
  return fromLookupKey(price?.lookup_key ?? price?.metadata?.klerk_key);
};
const running = (sub: Stripe.Subscription) => sub.status === "trialing" || sub.status === "active" || sub.status === "past_due";

/** Copies a subscription from Stripe to the database. */
export async function sync(sub: Stripe.Subscription, officeId = sub.metadata?.office_id): Promise<void> {
  const plan = planOf(sub);
  await saveSubscription({
    customerId: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    officeId,
    subscriptionId: sub.id,
    plan: plan?.plan ?? null,
    interval: plan?.interval ?? null,
    status: sub.status,
    trialEnd: seconds(sub.trial_end),
    periodEnd: seconds(sub.items.data[0]?.current_period_end),
    cancelAtPeriodEnd: sub.cancel_at_period_end,
  });
}

export type Started = { state: "open"; id: string; email: string; name: string } | { state: "claimed" | "unknown" };

async function find(id: string | undefined): Promise<{ session: Stripe.Checkout.Session; sub: Stripe.Subscription } | null> {
  const s = stripe();
  if (!s || !id || !SESSION_ID.test(id)) return null;
  const session = await s.checkout.sessions.retrieve(id, { expand: ["subscription"] }).catch(() => null);
  if (!session || session.status !== "complete" || !session.subscription || typeof session.subscription === "string") return null;
  return { session, sub: session.subscription };
}

/** What the screen after paying needs to know about a checkout. */
export async function readStart(id: string | undefined): Promise<Started> {
  const found = await find(id);
  if (!found) return { state: "unknown" };
  const { session, sub } = found;
  if (sub.metadata?.office_id) return { state: "claimed" };
  if (!running(sub)) return { state: "unknown" };
  return { state: "open", id: session.id, email: session.customer_details?.email ?? "", name: session.customer_details?.name ?? "" };
}

async function assign(sub: Stripe.Subscription, officeId: string): Promise<boolean> {
  const s = stripe();
  const owner = sub.metadata?.office_id;
  if (!s || !running(sub) || (owner && owner !== officeId)) return false;
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const updated = await s.subscriptions.update(sub.id, { metadata: { office_id: officeId } });
  await Promise.all([
    s.customers.update(customer, { metadata: { office_id: officeId } }),
    sync(updated, officeId),
    sub.metadata?.reminder_id ? cancelMail(sub.metadata.reminder_id) : undefined,
  ]);
  return true;
}

/** Ties a paid checkout to the office of the person who just made their account. True when the office can start. */
export async function claimStart(who: Viewer, id: string | undefined): Promise<boolean> {
  if (!who.officeId || who.role !== "owner") return false;
  if (hasAccess(await getAccount(who.officeId))) return true;
  const found = await find(id);
  if (!found) return false;
  return assign(found.sub, who.officeId);
}

/** For someone who paid but signed in without the link: their confirmed e-mail address leads to the subscription. */
export async function claimByEmail(who: Viewer): Promise<boolean> {
  const s = stripe();
  if (!s || !who.officeId || who.role !== "owner") return false;
  const customers = await s.customers.list({ email: who.email, limit: 10, expand: ["data.subscriptions"] }).catch(() => null);
  for (const c of customers?.data ?? []) {
    const free = c.subscriptions?.data.find((sub) => running(sub) && !sub.metadata?.office_id);
    if (free) return assign(free, who.officeId);
  }
  return false;
}

/** Called when a checkout is paid without an account: plans the mail with the link to finish. */
export async function planReminder(session: Stripe.Checkout.Session, sub: Stripe.Subscription, siteUrl: string): Promise<void> {
  const s = stripe();
  const email = session.customer_details?.email;
  if (!s || !email || sub.metadata?.office_id || sub.metadata?.reminder_id) return;
  const id = await sendMail({
    to: email,
    subject: "Tu prueba ya ha empezado, elige tu contraseña",
    lines: ["Tus 14 días gratis han empezado. Solo te falta elegir una contraseña y podrás configurar a Klerk."],
    button: { label: "Elige tu contraseña", url: `${siteUrl}/bienvenida?start=${session.id}` },
    scheduledAt: REMINDER_DELAY,
  });
  if (id) await s.subscriptions.update(sub.id, { metadata: { reminder_id: id } });
}
