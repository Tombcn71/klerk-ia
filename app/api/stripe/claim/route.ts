import { NextResponse } from "next/server";
import { viewer } from "@/lib/auth/session";
import { claimStart } from "@/lib/billing/start";
import { siteUrl } from "@/lib/billing/stripe";

/** The last step of signing up: the account is there, the paid checkout is tied to it, and the dashboard opens. */
export async function GET(request: Request) {
  const start = new URL(request.url).searchParams.get("start") ?? "";
  const base = siteUrl(request);
  const who = await viewer();
  if (!who) return NextResponse.redirect(`${base}/bienvenida?start=${encodeURIComponent(start)}`);
  if (!who.officeId) return NextResponse.redirect(`${base}/invitacion`);
  const ok = await claimStart(who, start).catch((e) => {
    console.error("claim failed", e instanceof Error ? e.message : e);
    return false;
  });
  return NextResponse.redirect(`${base}${ok ? "/dashboard" : "/dashboard/suscripcion"}`);
}
