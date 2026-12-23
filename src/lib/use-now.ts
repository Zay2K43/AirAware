"use client";

import { useEffect, useState } from "react";
import { keepCurrent } from "./when-visible";

/** The current time, refreshed every minute. Null while the page is being built. */
export function useNow(): string | null {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    return keepCurrent(() => setNow(new Date().toISOString()), 60_000);
  }, []);
  return now;
}
