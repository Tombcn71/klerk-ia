import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth/admin";
import { buildFromUrl } from "@/lib/demo/build";
import { publishDemo } from "@/lib/demo/publish";
import { normalizeUrl } from "@/lib/demo/safe-fetch";
import { hostOf } from "@/lib/crm";
import { rememberDemo } from "@/lib/demos";
import { addProspects, listProspects } from "@/lib/prospects";

export const maxDuration = 180;

/** Makes a demo of one website and keeps the link in the admin, also when the page was closed in the meantime. */
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "auth" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { url?: unknown } | null;
  const url = typeof body?.url === "string" ? normalizeUrl(body.url) : null;
  if (!url) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const built = await buildFromUrl(url);
  if (!built.ok) return NextResponse.json({ error: built.error }, { status: built.error === "fetch" ? 422 : 502 });
  const shared = await publishDemo(built.data, "es", new URL(request.url).origin);
  if (!shared) return NextResponse.json({ error: "server" }, { status: 502 });
  await rememberDemo({ id: shared.id, name: built.data.site.name, site: url.toString(), link: shared.url });
  // Every company with a demo is in the call list, once.
  const host = hostOf(url.toString());
  if (!(await listProspects()).some((p) => hostOf(p.website) === host)) {
    await addProspects([{ placeId: null, name: built.data.site.name, phone: "", website: url.origin, city: "", notes: "" }]);
  }
  return NextResponse.json({ link: shared.url });
}
