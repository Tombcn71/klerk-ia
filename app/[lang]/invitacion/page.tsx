import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { InvitationScreen } from "@/components/design/account-screen";
import { getAssistantForOffice } from "@/lib/assistants";
import { openInvitations, viewer } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Invitación — Klerk IA",
  robots: { index: false, follow: false },
};

async function Content() {
  const who = await viewer();
  if (!who) redirect("/registro?redirect_url=/invitacion");
  const invitations = await openInvitations(who.email);
  const company = invitations[0] ? (await getAssistantForOffice(invitations[0].officeId))?.data.site.name || invitations[0].office : "";
  return <InvitationScreen email={who.email} company={company} invitations={invitations} hasOffice={Boolean(who.officeId)} />;
}

export default function UitnodigingPage() {
  return (
    <Suspense>
      <Content />
    </Suspense>
  );
}
