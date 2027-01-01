import { redirect } from "next/navigation";
import { requireOffice, viewer, type Viewer } from "@/lib/auth/session";
import { getAccount, hasAccess } from "./accounts";

/** For dashboard pages: only with a running trial or subscription, otherwise on to the packages. */
export async function requireAccess(): Promise<Viewer & { officeId: string }> {
  const who = await requireOffice();
  if (!hasAccess(await getAccount(who.officeId))) redirect("/dashboard/suscripcion");
  return who;
}

/** For API routes: the office, or null when nobody is signed in or no trial or subscription is running. */
export async function officeWithAccess(): Promise<string | null> {
  const officeId = (await viewer())?.officeId;
  return officeId && hasAccess(await getAccount(officeId)) ? officeId : null;
}
