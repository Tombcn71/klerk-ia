import type { Metadata } from "next";
import { Page } from "@/components/design/pages/coaches";
import { sectorHead } from "@/components/design/sector-data";

const head = sectorHead("coaches").meta;
export const metadata: Metadata = {
  title: head[0]?.title as string,
  description: head[1]?.content as string,
};

export default function CoachesPage() {
  return <Page />;
}
