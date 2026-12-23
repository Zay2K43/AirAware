"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { pickLanguage } from "@/lib/language";

/** Runs in the browser and moves the visitor to their language. Shows nothing. */
export function SendToLanguage() {
  const router = useRouter();
  useEffect(() => {
    router.replace(`/${pickLanguage(navigator.languages?.[0] ?? navigator.language)}/`);
  }, [router]);
  return null;
}
