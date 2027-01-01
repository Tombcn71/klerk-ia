"use client";

import { useRouter } from "next/navigation";
import { localePath } from "@/lib/i18n/path";
import { useLang } from "./link";

/** After saving a step the owner goes back to the overview, which shows what is left to do. */
export function useBackToOverview() {
  const router = useRouter();
  const lang = useLang();
  return () => {
    router.push(localePath(lang, "/dashboard"));
    router.refresh(); // the list must know about the step that was just finished
  };
}
