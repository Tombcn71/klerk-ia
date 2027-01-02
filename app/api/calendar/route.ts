import { NextResponse } from "next/server";
import { viewer, type Viewer } from "@/lib/auth/session";
import { cleanSettings, deleteConnectionOf, getConnections, saveSettings } from "@/lib/calendar/store";
import { configured } from "@/lib/calendar/providers";

/** Someone's own calendar, and who else in the office has connected one. */
const view = async (who: Viewer, officeId: string) => {
  const all = await getConnections(officeId);
  // Looking along as the admin: nothing of their own, so the calendar that was connected first.
  const own = who.watching ? all[0] : all.find((c) => c.userId === who.userId);
  return {
    connection: own ? { provider: own.provider, account: own.account, settings: own.settings } : null,
    team: all.filter((c) => c !== own).map((c) => ({ name: c.name || c.account, provider: c.provider })),
    available: { google: configured("google"), microsoft: configured("microsoft") },
  };
};

export async function GET() {
  const who = await viewer();
  if (!who?.officeId) return NextResponse.json({ error: "auth" }, { status: 401 });
  return NextResponse.json(await view(who, who.officeId));
}

export async function PATCH(request: Request) {
  const who = await viewer();
  if (!who?.officeId) return NextResponse.json({ error: "auth" }, { status: 401 });
  if (who.watching) return NextResponse.json({ error: "owner" }, { status: 403 }); // only the customer's own people manage the calendar
  const settings = cleanSettings(await request.json().catch(() => null));
  if (!settings || !(await saveSettings(who.officeId, who.userId, settings))) return NextResponse.json({ error: "invalid" }, { status: 400 });
  return NextResponse.json(await view(who, who.officeId));
}

export async function DELETE() {
  const who = await viewer();
  if (!who?.officeId) return NextResponse.json({ error: "auth" }, { status: 401 });
  if (who.watching) return NextResponse.json({ error: "owner" }, { status: 403 }); // only the customer's own people manage the calendar
  await deleteConnectionOf(who.officeId, who.userId);
  return NextResponse.json(await view(who, who.officeId));
}
