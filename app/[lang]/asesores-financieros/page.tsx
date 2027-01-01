import type { Metadata } from "next";
import { Page } from "@/components/design/pages/asesores-financieros";
import { sectorHead } from "@/components/design/sector-data";

const head = sectorHead("asesores-financieros").meta;
export const metadata: Metadata = {
  title: head[0]?.title as string,
  description: head[1]?.content as string,
};

export default function FinancieelAdviseursPage() {
  return <Page />;
}
