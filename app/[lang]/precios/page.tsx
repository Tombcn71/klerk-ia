import type { Metadata } from "next";
import { Page } from "@/components/design/pages/precios";

export const metadata: Metadata = {
  title: "Precios y planes — Klerk IA",
  description: "Klerk responde preguntas y pone las citas directamente en Google Calendar u Outlook. Cada plan lo incluye todo. Pruébalo 14 días gratis.",
};

export default function PrijzenPage() {
  return <Page />;
}
