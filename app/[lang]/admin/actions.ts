"use server";

import { refresh, revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { adminReady, signInAdmin, signOutAdmin, WATCH_COOKIE } from "@/lib/auth/admin";
import { officeName } from "@/lib/auth/session";
import type { EventKind, Found } from "@/lib/crm";
import { rateLimit } from "@/lib/demo/rate-limit";
import { NoPlacesKey, searchPlaces } from "@/lib/places";
import { addEvent, addProspects, deleteProspect, knownPlaces, removeEvent, setFollowUp, updateProspect, type NewProspect } from "@/lib/prospects";

// These can be called from outside the page too, so each one checks who is asking and what comes in.
const text = (v: unknown, max = 200) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);

/** Returns what went wrong; when the password is right you go on to the admin. */
export async function adminLoginAction(_: string, form: FormData): Promise<string> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(`admin:${ip}`, 10, 900_000)) return "Demasiados intentos. Espera un cuarto de hora.";
  if (!adminReady()) return "Todavía no hay una contraseña válida configurada.";
  if (!(await signInAdmin(String(form.get("password") ?? "").slice(0, 200)))) return "Esta contraseña no es correcta.";
  redirect("/admin");
}

export async function adminLogoutAction(): Promise<void> {
  await signOutAdmin();
  revalidatePath("/", "layout");
  redirect("/admin/acceder");
}

/** Only a real web address becomes a link. */
function website(v: unknown): string {
  const s = text(v, 300);
  if (!s) return "";
  try {
    const url = new URL(/^[a-z]+:/i.test(s) ? s : `https://${s}`);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

export type SearchResult = { found: Found[]; next: string | null; error?: string };

export async function searchAction(what: string, where: string, page?: string): Promise<SearchResult> {
  await requireAdmin();
  const [term, place] = [text(what, 80), text(where, 80)];
  if (!term || !place) return { found: [], next: null, error: "Escribe qué buscas y en qué localidad." };
  try {
    const { found, next } = await searchPlaces(term, place, typeof page === "string" ? page : undefined);
    const known = await knownPlaces(found.map((f) => f.placeId));
    return { found: found.map((f) => ({ ...f, known: known.has(f.placeId) })), next };
  } catch (e) {
    if (e instanceof NoPlacesKey) return { found: [], next: null, error: "Falta la clave de Google (GOOGLE_PLACES_API_KEY)." };
    console.error("places search failed", e instanceof Error ? e.message : e);
    return { found: [], next: null, error: "La búsqueda en Google no ha funcionado. Inténtalo de nuevo." };
  }
}

const clean = (p: Partial<NewProspect>): NewProspect => ({
  placeId: text(p.placeId, 200) || null,
  name: text(p.name, 120),
  phone: text(p.phone, 40),
  website: website(p.website),
  city: text(p.city, 80),
  notes: typeof p.notes === "string" ? p.notes.trim().slice(0, 2000) : "",
});

export async function addAction(list: Partial<NewProspect>[]): Promise<number> {
  await requireAdmin();
  const added = await addProspects((Array.isArray(list) ? list.slice(0, 100) : []).map(clean).filter((p) => p.name));
  refresh();
  return added;
}

export async function eventAction(id: string, kind: EventKind): Promise<void> {
  await requireAdmin();
  if (isId(id) && ["gebeld", "demo", "klant", "geen"].includes(kind)) await addEvent(id, kind);
  refresh();
}

export async function undoAction(eventId: string): Promise<void> {
  await requireAdmin();
  if (isId(eventId)) await removeEvent(eventId);
  refresh();
}

export async function followUpAction(id: string, day: string | null): Promise<void> {
  await requireAdmin();
  const valid = day === null || (/^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)));
  if (isId(id) && valid) await setFollowUp(id, day);
  refresh();
}

export async function updateAction(id: string, p: { name: string; phone: string; website: string; city: string; contact: string; notes: string }): Promise<void> {
  await requireAdmin();
  const c = clean(p);
  if (isId(id) && c.name) await updateProspect(id, { ...c, contact: text(p.contact, 80) });
  refresh();
}

export async function deleteAction(id: string): Promise<void> {
  await requireAdmin();
  if (isId(id)) await deleteProspect(id);
  refresh();
}

/** From here on the dashboard shows this customer, until you stop or after two hours. */
export async function watchAction(form: FormData): Promise<void> {
  await requireAdmin();
  const officeId = text(form.get("office"));
  if (!(await officeName(officeId))) redirect("/admin/clientes");
  (await cookies()).set(WATCH_COOKIE, officeId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 7200 });
  revalidatePath("/", "layout"); // pages of your own dashboard may not linger in the browser
  redirect("/dashboard");
}

export async function stopWatchingAction(): Promise<void> {
  await requireAdmin();
  (await cookies()).delete(WATCH_COOKIE);
  revalidatePath("/", "layout");
  redirect("/admin/clientes");
}
