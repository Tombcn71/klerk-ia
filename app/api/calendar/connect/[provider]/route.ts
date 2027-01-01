import { NextResponse } from "next/server";
import { viewer } from "@/lib/auth/session";
import { authUrl, configured } from "@/lib/calendar/providers";
import type { Provider } from "@/lib/calendar/store";

/** Sends the owner to Google or Microsoft to allow access to their calendar. */
export async function GET(request: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  if (provider !== "google" && provider !== "microsoft") return NextResponse.json({ error: "invalid" }, { status: 404 });
  const who = await viewer();
  const officeId = who?.officeId;
  const origin = new URL(request.url).origin;
  if (!officeId) return NextResponse.redirect(`${origin}/acceder`);
  // Looking along with a customer: never our own calendar in their office.
  if (who.watching) return NextResponse.redirect(`${origin}/dashboard/asistente`);
  if (!configured(provider)) return NextResponse.redirect(`${origin}/dashboard/asistente?agenda=no-disponible`);
  const state = `cal_${crypto.randomUUID()}`; // the callback also serves signing in; this tells them apart
  const res = NextResponse.redirect(authUrl(provider as Provider, `${origin}/api/calendar/callback/${provider}`, state));
  res.cookies.set("klerk_cal_state", state, { httpOnly: true, secure: origin.startsWith("https"), sameSite: "lax", maxAge: 600, path: "/api/calendar" });
  return res;
}
