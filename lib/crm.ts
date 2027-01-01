/** What the browser and the server both need to know about the companies to call. */
export type EventKind = "gebeld" | "demo" | "klant" | "geen";
export type Stage = "nieuw" | EventKind;

export const stageLabel: Record<Stage, string> = { nieuw: "Nueva", gebeld: "Llamada", demo: "Demo enviada", klant: "Cliente", geen: "Sin interés" };

export type Prospect = {
  id: string;
  placeId: string | null;
  name: string;
  phone: string;
  website: string;
  city: string;
  contact: string;
  notes: string;
  /** Day to call back, yyyy-mm-dd. */
  followUp: string | null;
  /** Newest first. */
  events: { id: string; kind: EventKind; at: string }[];
};

/** Calling someone again does not undo that they got a demo or became a customer; otherwise the last step counts. */
export const stageOf = (p: Pick<Prospect, "events">): Stage => p.events.find((e) => e.kind !== "gebeld")?.kind ?? p.events[0]?.kind ?? "nieuw";

export type Day = { day: string; gebeld: number; demo: number; klant: number };
export type Found = { placeId: string; name: string; phone: string; website: string; city: string; address: string; known: boolean };

const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
/** yyyy-mm-dd in Spain, some days from now. */
export const dutchDay = (plus = 0) => {
  const d = new Date(`${date.format(new Date())}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + plus);
  return d.toISOString().slice(0, 10);
};

export type MadeDemo = { id: string; name: string; site: string; link: string; at: string };

/** "https://www.gestoria.es/contacto" and "gestoria.es" are the same company. */
export function hostOf(site: string): string {
  try {
    return new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}
