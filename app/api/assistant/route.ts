import { NextResponse } from "next/server";
import { viewer } from "@/lib/auth/session";
import { officeWithAccess } from "@/lib/billing/access";
import { assistantView, getAssistantForOffice, saveAssistant, updateSettings, validPhoto, type Position } from "@/lib/assistants";
import { buildFromUrl } from "@/lib/demo/build";
import { rateLimit } from "@/lib/demo/rate-limit";
import { normalizeUrl } from "@/lib/demo/safe-fetch";
import { isColor } from "@/lib/theme";

export const maxDuration = 180;

/** The office's assistant (or null). */
export async function GET() {
  const officeId = (await viewer())?.officeId;
  if (!officeId) return NextResponse.json({ error: "auth" }, { status: 401 });
  const a = await getAssistantForOffice(officeId);
  return NextResponse.json({ assistant: a ? assistantView(a) : null });
}

/** Reads the website and creates (or rebuilds) the office's assistant. */
export async function POST(request: Request) {
  const officeId = await officeWithAccess();
  if (!officeId) return NextResponse.json({ error: "auth" }, { status: 401 });
  if (!rateLimit(`assistant:${officeId}`, 20)) return NextResponse.json({ error: "rate" }, { status: 429 });

  const body = (await request.json().catch(() => null)) as { url?: unknown } | null;
  const url = typeof body?.url === "string" ? normalizeUrl(body.url) : null;
  if (!url) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const built = await buildFromUrl(url);
  if (!built.ok) return NextResponse.json({ error: built.error }, { status: built.error === "fetch" ? 422 : 502 });
  const a = await saveAssistant(officeId, url.toString(), built.data);
  return NextResponse.json({ assistant: assistantView(a) });
}

/** Settings: name, title, colour, picture, corner, prices and where requests are mailed. */
export async function PATCH(request: Request) {
  const officeId = await officeWithAccess();
  if (!officeId) return NextResponse.json({ error: "auth" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { assistantName?: unknown; position?: unknown; title?: unknown; color?: unknown; photo?: unknown; prices?: unknown; notifyEmail?: unknown } | null;
  const position: Position | undefined = body?.position === "left" || body?.position === "right" ? body.position : undefined;
  const assistantName = typeof body?.assistantName === "string" ? body.assistantName.trim() : undefined;
  const title = typeof body?.title === "string" ? body.title.replace(/\s+/g, " ").trim() : undefined;
  const color = typeof body?.color === "string" ? body.color : undefined;
  if (color && !isColor(color)) return NextResponse.json({ error: "color" }, { status: 400 });
  const photo = typeof body?.photo === "string" ? body.photo : undefined;
  if (photo !== undefined && !validPhoto(photo)) return NextResponse.json({ error: "photo" }, { status: 400 });
  const prices = typeof body?.prices === "string" ? body.prices : undefined;
  const email = typeof body?.notifyEmail === "string" ? body.notifyEmail.trim() : undefined;
  if (email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) return NextResponse.json({ error: "email" }, { status: 400 });
  await updateSettings(officeId, { assistantName, position, title, color, photo, prices, notifyEmail: email });
  const a = await getAssistantForOffice(officeId);
  return NextResponse.json({ assistant: a ? assistantView(a) : null });
}
