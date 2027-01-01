import { Suspense } from "react";
import { headers } from "next/headers";
import { after } from "next/server";
import { defaultName, getAssistantByKey, knowledgeFor, markInstalled } from "@/lib/assistants";
import { getAccount, hasAccess } from "@/lib/billing/accounts";
import { EmbedChat } from "@/components/landing/embed-chat";
import { getDictionary } from "@/lib/i18n";

/** Loaded inside another website, so not on our own site, on a test address or opened directly. */
async function onCustomerSite(): Promise<boolean> {
  const h = await headers();
  if (h.get("sec-fetch-dest") !== "iframe") return false;
  try {
    const host = new URL(h.get("referer") ?? "").hostname;
    return !/^(localhost|127\.0\.0\.1|(.+\.)?klerkia\.com)$/.test(host);
  } catch {
    return true; // the website hides its address
  }
}

async function Embed({ params, searchParams }: { params: PageProps<"/embed/[key]">["params"]; searchParams: PageProps<"/embed/[key]">["searchParams"] }) {
  const { key } = await params;
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const assistant = await getAssistantByKey(key);
  if (!assistant) return null;
  // The widget only shows while the owner's trial or subscription is running.
  if (!hasAccess(await getAccount(assistant.officeId))) return null;

  if (!assistant.installedAt && (await onCustomerSite())) after(() => markInstalled(assistant.id));

  // The script tag can choose the corner (data-position); otherwise the dashboard setting counts.
  const p = one(q.p);
  const side = p === "left" || p === "right" ? p : assistant.position;
  const device = one(q.m) === "mobile" ? "mobile" : "desktop";
  const { data } = assistant;
  const labels = getDictionary("es").demo.chat;
  return (
    <EmbedChat
      data={{ ...data, brand: assistant.color || data.brand, knowledge: await knowledgeFor(assistant) }}
      assistantKey={assistant.key}
      assistantName={assistant.assistantName || defaultName(assistant)}
      photo={assistant.photo}
      side={side}
      device={device}
      labels={assistant.title ? { ...labels, ask: assistant.title } : labels}
    />
  );
}

export default function EmbedPage(props: PageProps<"/embed/[key]">) {
  return (
    <Suspense>
      <Embed params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
