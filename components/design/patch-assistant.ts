import type { AssistantView } from "@/lib/assistants";

type Patch = Partial<Pick<AssistantView, "position" | "assistantName" | "title" | "color" | "photo" | "prices" | "notifyEmail">>;

/** Saves settings; null when that did not work. */
export async function patchAssistant(body: Patch): Promise<AssistantView | null> {
  const res = await fetch("/api/assistant", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const json = (await res?.json().catch(() => null)) as { assistant?: AssistantView | null } | null;
  return res?.ok && json?.assistant ? json.assistant : null;
}
