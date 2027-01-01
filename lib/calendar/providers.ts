// Google Calendar and Microsoft (Outlook / 365): sign-in, busy times, creating an event. Plain HTTPS, no SDKs.
import type { Provider } from "./store";

export type Busy = { start: number; end: number };
export type NewEvent = { title: string; start: string; end: string; details: string; location?: string };

const GOOGLE_SCOPES = "openid email https://www.googleapis.com/auth/calendar.events.owned https://www.googleapis.com/auth/calendar.freebusy";
const MS_SCOPES = "offline_access User.Read Calendars.ReadWrite";

export const configured = (p: Provider): boolean =>
  p === "google" ? Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) : Boolean(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET);

const creds = (p: Provider) =>
  p === "google"
    ? { id: process.env.GOOGLE_CLIENT_ID ?? "", secret: process.env.GOOGLE_CLIENT_SECRET ?? "", token: "https://oauth2.googleapis.com/token" }
    : { id: process.env.MICROSOFT_CLIENT_ID ?? "", secret: process.env.MICROSOFT_CLIENT_SECRET ?? "", token: "https://login.microsoftonline.com/common/oauth2/v2.0/token" };

export function authUrl(p: Provider, redirectUri: string, state: string): string {
  const q = new URLSearchParams({ client_id: creds(p).id, redirect_uri: redirectUri, response_type: "code", state });
  if (p === "google") {
    q.set("scope", GOOGLE_SCOPES);
    q.set("access_type", "offline");
    q.set("prompt", "consent");
    return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
  }
  q.set("scope", MS_SCOPES);
  q.set("prompt", "select_account");
  return `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${q}`;
}

async function tokenCall(p: Provider, params: Record<string, string>): Promise<{ access_token: string; refresh_token?: string; id_token?: string; scope?: string }> {
  const c = creds(p);
  const res = await fetch(c.token, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.id, client_secret: c.secret, ...params }),
  });
  if (!res.ok) throw new Error(`${p} token ${res.status}`);
  return res.json();
}

export class MissingPermission extends Error {}

/** The account exists, but has no calendar Klerk can read (a Microsoft account without a mailbox, for example). */
export class NoCalendar extends Error {}

/** Code from the sign-in page → both tokens and the name of the connected account. */
export async function exchange(p: Provider, code: string, redirectUri: string): Promise<{ refreshToken: string; token: string; account: string }> {
  const t = await tokenCall(p, { grant_type: "authorization_code", code, redirect_uri: redirectUri });
  if (!t.refresh_token) throw new Error("no refresh token");
  // On Google's screen the owner can leave a permission unticked; without both, Klerk cannot plan anything.
  if (p === "google" && !["calendar.freebusy", "calendar.events.owned"].every((s) => t.scope?.split(" ").includes(`https://www.googleapis.com/auth/${s}`))) throw new MissingPermission();
  let account = "";
  try {
    if (p === "google" && t.id_token) account = JSON.parse(Buffer.from(t.id_token.split(".")[1], "base64url").toString()).email ?? "";
    if (p === "microsoft") {
      const me = await (await fetch("https://graph.microsoft.com/v1.0/me", { headers: { authorization: `Bearer ${t.access_token}` } })).json();
      account = me.mail || me.userPrincipalName || "";
    }
  } catch {
    // the account name is only shown, never needed
  }
  return { refreshToken: t.refresh_token, token: t.access_token, account };
}

/** Microsoft hands out a new refresh token (valid 90 days) on every use; `renewed` is that one, to be stored. */
export async function accessToken(p: Provider, refreshToken: string): Promise<{ token: string; renewed?: string }> {
  const t = await tokenCall(p, { grant_type: "refresh_token", refresh_token: refreshToken });
  return { token: t.access_token, renewed: t.refresh_token && t.refresh_token !== refreshToken ? t.refresh_token : undefined };
}

/** Times the owner is already busy between two moments. */
export async function busyTimes(p: Provider, token: string, from: Date, to: Date): Promise<Busy[]> {
  const auth = { authorization: `Bearer ${token}` };
  if (p === "google") {
    const res = await fetch("https://www.googleapis.com/calendar/v3/freeBusy", {
      method: "POST",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ timeMin: from.toISOString(), timeMax: to.toISOString(), items: [{ id: "primary" }] }),
    });
    if (!res.ok) throw new Error(`google freebusy ${res.status}`);
    const json = (await res.json()) as { calendars?: { primary?: { busy?: { start: string; end: string }[]; errors?: { reason?: string }[] } } };
    // Google answers 200 even when it could not read the calendar; without this, that would count as "always free".
    const problem = json.calendars?.primary?.errors?.[0]?.reason;
    if (problem === "notFound") throw new NoCalendar("google freebusy notFound");
    if (problem) throw new Error(`google freebusy ${problem}`);
    return (json.calendars?.primary?.busy ?? []).map((b) => ({ start: Date.parse(b.start), end: Date.parse(b.end) }));
  }
  const url = `https://graph.microsoft.com/v1.0/me/calendarView?startDateTime=${from.toISOString()}&endDateTime=${to.toISOString()}&$select=start,end,showAs,isCancelled&$top=200`;
  const res = await fetch(url, { headers: { ...auth, prefer: 'outlook.timezone="UTC"' } });
  if ([401, 403, 404].includes(res.status)) throw new NoCalendar(`microsoft calendar ${res.status}`);
  if (!res.ok) throw new Error(`microsoft calendar ${res.status}`);
  const json = (await res.json()) as { value?: { start: { dateTime: string }; end: { dateTime: string }; showAs?: string; isCancelled?: boolean }[] };
  return (json.value ?? [])
    .filter((e) => !e.isCancelled && e.showAs !== "free")
    .map((e) => ({ start: Date.parse(e.start.dateTime + "Z"), end: Date.parse(e.end.dateTime + "Z") }));
}

export async function createEvent(p: Provider, token: string, e: NewEvent): Promise<void> {
  const auth = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  const res =
    p === "google"
      ? await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
          method: "POST",
          headers: auth,
          body: JSON.stringify({ summary: e.title, description: e.details, location: e.location, start: { dateTime: e.start }, end: { dateTime: e.end } }),
        })
      : await fetch("https://graph.microsoft.com/v1.0/me/events", {
          method: "POST",
          headers: auth,
          body: JSON.stringify({
            subject: e.title,
            body: { contentType: "text", content: e.details },
            location: e.location ? { displayName: e.location } : undefined,
            start: { dateTime: e.start.replace("Z", ""), timeZone: "UTC" },
            end: { dateTime: e.end.replace("Z", ""), timeZone: "UTC" },
          }),
        });
  if (!res.ok) throw new Error(`${p} create event ${res.status}`);
}
