// Searching for companies in Google Places (New). Key: GOOGLE_PLACES_API_KEY.
import type { Found } from "./crm";

export class NoPlacesKey extends Error {}

type ApiPlace = {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  addressComponents?: { longText?: string; types?: string[] }[];
  nationalPhoneNumber?: string;
  websiteUri?: string;
  businessStatus?: string;
};

// Only what is shown: the fields also decide what Google charges.
const FIELDS = ["id", "displayName", "formattedAddress", "addressComponents", "nationalPhoneNumber", "websiteUri", "businessStatus"];

/** One page of at most 20 companies for "<what> in <where>". */
export async function searchPlaces(what: string, where: string, page?: string): Promise<{ found: Omit<Found, "known">[]; next: string | null }> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new NoPlacesKey();
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key, "x-goog-fieldmask": [...FIELDS.map((f) => `places.${f}`), "nextPageToken"].join(",") },
    body: JSON.stringify({ textQuery: `${what} en ${where}`, languageCode: "es", regionCode: "ES", pageSize: 20, ...(page && { pageToken: page }) }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Google Places ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
  const data = (await res.json()) as { places?: ApiPlace[]; nextPageToken?: string };
  const found = (data.places ?? [])
    .filter((p) => p.businessStatus !== "CLOSED_PERMANENTLY")
    .map((p) => ({
      placeId: p.id,
      name: p.displayName?.text?.trim() || "Desconocida",
      phone: p.nationalPhoneNumber ?? "",
      website: p.websiteUri ?? "",
      city: p.addressComponents?.find((c) => c.types?.includes("locality"))?.longText ?? "",
      address: p.formattedAddress ?? "",
    }));
  return { found, next: data.nextPageToken ?? null };
}
