import { NextResponse } from "next/server";
import { viewer } from "@/lib/auth/session";
import { cleanSettings, deleteConnection, getConnection, saveSettings } from "@/lib/calendar/store";
import { configured } from "@/lib/calendar/providers";

const view = async (officeId: string) => {
  const c = await getConnection(officeId);
  return {
    connection: c && { provider: c.provider, account: c.account, settings: c.settings },
    available: { google: configured("google"), microsoft: configured("microsoft") },
  };
};

export async function GET() {
  const officeId = (await viewer())?.officeId;
  if (!officeId) return NextResponse.json({ error: "auth" }, { status: 401 });
  return NextResponse.json(await view(officeId));
}

export async function PATCH(request: Request) {
  const who = await viewer();
  const officeId = who?.officeId;
  if (!officeId) return NextResponse.json({ error: "auth" }, { status: 401 });
  if (who.watching) return NextResponse.json({ error: "owner" }, { status: 403 }); // only the customer's own people manage the calendar
  const settings = cleanSettings(await request.json().catch(() => null));
  if (!settings) return NextResponse.json({ error: "invalid" }, { status: 400 });
  await saveSettings(officeId, settings);
  return NextResponse.json(await view(officeId));
}

export async function DELETE() {
  const who = await viewer();
  const officeId = who?.officeId;
  if (!officeId) return NextResponse.json({ error: "auth" }, { status: 401 });
  if (who.watching) return NextResponse.json({ error: "owner" }, { status: 403 }); // only the customer's own people manage the calendar
  await deleteConnection(officeId);
  return NextResponse.json(await view(officeId));
}
