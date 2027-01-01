import { NextResponse } from "next/server";
import { viewer } from "@/lib/auth/session";
import { busyTimes, exchange, MissingPermission, NoCalendar } from "@/lib/calendar/providers";
import { saveConnection } from "@/lib/calendar/store";

/**
 * Where Google or Microsoft sends someone back to. This is the one return address they have approved, so signing in uses it too:
 * everything that did not start at Koppelingen is passed on to the login. For a calendar the answer is stored (encrypted).
 */
export async function GET(request: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const url = new URL(request.url);
  const back = (flag: string) => {
    const res = NextResponse.redirect(`${url.origin}/dashboard/asistente?agenda=${flag}`);
    res.cookies.delete({ name: "klerk_cal_state", path: "/api/calendar" });
    return res;
  };
  if (provider !== "google" && provider !== "microsoft") return NextResponse.json({ error: "invalid" }, { status: 404 });
  if (!url.searchParams.get("state")?.startsWith("cal_")) return NextResponse.redirect(`${url.origin}/api/auth/callback/${provider}${url.search}`);
  const who = await viewer();
  if (!who?.officeId) return NextResponse.redirect(`${url.origin}/acceder`);
  if (who.watching) return NextResponse.redirect(`${url.origin}/dashboard/asistente`);
  const code = url.searchParams.get("code");
  const cookie = request.headers.get("cookie")?.match(/klerk_cal_state=([^;]+)/)?.[1];
  if (!code || !cookie || cookie !== url.searchParams.get("state")) return back("error");
  try {
    const { refreshToken, token, account } = await exchange(provider, code, `${url.origin}/api/calendar/callback/${provider}`);
    // Read it once before storing: "conectada" has to mean that Klerk can really see when someone is free.
    const now = new Date();
    await busyTimes(provider, token, now, new Date(now.getTime() + 7 * 86_400_000));
    await saveConnection(who.officeId, who.userId, provider, account, refreshToken);
    return back("conectada");
  } catch (e) {
    if (e instanceof MissingPermission) return back("permisos");
    if (e instanceof NoCalendar) {
      console.error("calendar connect: no calendar", e.message);
      return back("sin-agenda");
    }
    console.error("calendar connect failed", e instanceof Error ? e.message : e);
    return back("error");
  }
}
