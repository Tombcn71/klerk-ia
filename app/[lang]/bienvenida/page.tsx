import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AccountScreen } from "@/components/design/account-screen";
import { googleLogin, microsoftLogin } from "@/lib/auth/server";
import { viewer } from "@/lib/auth/session";
import { readStart } from "@/lib/billing/start";

export const metadata: Metadata = {
  title: "Bienvenida — Klerk IA",
  robots: { index: false, follow: false },
  // The address holds the key to the subscription, so it is not passed on to other sites.
  referrer: "no-referrer",
};

/** Where Stripe sends a new customer after leaving their payment details: choose a password and start. */
async function Content({ searchParams }: PageProps<"/[lang]/bienvenida">) {
  const q = await searchParams;
  await connection();
  const id = Array.isArray(q.start) ? q.start[0] : q.start;
  const started = await readStart(id);
  const who = await viewer();
  if (started.state !== "open") redirect(started.state === "unknown" ? "/precios" : who ? "/dashboard" : "/acceder");
  const next = `/api/stripe/claim?start=${started.id}`;
  if (who) redirect(next);
  return <AccountScreen mode="signup" next={next} google={googleLogin()} microsoft={microsoftLogin()} started={{ email: started.email, name: started.name }} />;
}

export default function WelkomPage(props: PageProps<"/[lang]/bienvenida">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
