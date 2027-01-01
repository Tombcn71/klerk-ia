import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AccountScreen } from "@/components/design/account-screen";
import { googleLogin, microsoftLogin } from "@/lib/auth/server";
import { safeNext } from "@/lib/auth/next";
import { viewer } from "@/lib/auth/session";
import { paymentsOn } from "@/lib/billing/accounts";

export const metadata: Metadata = {
  title: "Crear cuenta — Klerk IA",
  description: "Crea tu espacio de trabajo de Klerk IA y pruébalo 14 días gratis.",
  robots: { index: false, follow: false },
};

async function Content({ searchParams }: PageProps<"/[lang]/registro">) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const next = safeNext(one(q.redirect_url), "/dashboard");
  if (await viewer()) redirect(next);
  // Only a colleague who was invited signs up here; everyone else starts by choosing a package.
  if (paymentsOn && next !== "/invitacion") redirect("/precios");
  return <AccountScreen mode="signup" next={next} google={googleLogin()} microsoft={microsoftLogin()} returned={one(q.error)} invited={next === "/invitacion"} />;
}

export default function AanmeldenPage(props: PageProps<"/[lang]/registro">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
