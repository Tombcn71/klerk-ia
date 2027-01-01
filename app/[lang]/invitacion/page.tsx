import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { InvitationScreen } from "@/components/design/account-screen";
import { openInvitations, viewer } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Invitación — Klerk IA",
  robots: { index: false, follow: false },
};

async function Content() {
  const who = await viewer();
  if (!who) redirect("/registro?redirect_url=/invitacion");
  return <InvitationScreen email={who.email} invitations={await openInvitations(who.email)} hasOffice={Boolean(who.officeId)} />;
}

export default function UitnodigingPage() {
  return (
    <Suspense>
      <Content />
    </Suspense>
  );
}
