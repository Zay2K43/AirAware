"use client";

import { useEffect, useState } from "react";
import { parseAirData, type AirData } from "../../shared/data-format";
import { withBasePath } from "./paths";

export type AirDataState =
  | { status: "loading" }
  | { status: "ready"; data: AirData }
  | { status: "unavailable"; reason: "download" | "invalid" | "unknownVersion" | "paused" };

async function load(): Promise<AirDataState> {
  try {
    const response = await fetch(withBasePath("data/airaware.json"), { cache: "no-store" });
    if (!response.ok) return { status: "unavailable", reason: "download" };
    const result = parseAirData(await response.json());
    if (!result.ok) return { status: "unavailable", reason: result.reason };
    if (result.data.paused.active) return { status: "unavailable", reason: "paused" };
    return { status: "ready", data: result.data };
  } catch {
    return { status: "unavailable", reason: "download" };
  }
}

/** The data file, downloaded by the browser after the page opens. */
export function useAirData(): AirDataState {
  const [state, setState] = useState<AirDataState>({ status: "loading" });
  useEffect(() => {
    load().then(setState);
  }, []);
  return state;
}
