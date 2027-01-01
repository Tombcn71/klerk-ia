import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AccountScreen } from "@/components/design/account-screen";
import { googleLogin, microsoftLogin } from "@/lib/auth/server";
import { safeNext } from "@/lib/auth/next";
import { viewer } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Acceder — Klerk IA",
  description: "Accede a tu espacio de trabajo de Klerk IA.",
  robots: { index: false, follow: false },
};

async function Content({ searchParams }: PageProps<"/[lang]/acceder">) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const next = safeNext(one(q.redirect_url), "/dashboard");
  if (await viewer()) redirect(next);
  return <AccountScreen mode="login" next={next} google={googleLogin()} microsoft={microsoftLogin()} returned={one(q.error)} invited={next === "/invitacion"} />;
}

export default function InloggenPage(props: PageProps<"/[lang]/acceder">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
