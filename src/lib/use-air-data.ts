"use client";

import { useEffect, useState } from "react";
import { parseAirData, type AirData } from "../../shared/data-format";
import { withBasePath } from "./paths";
import { keepCurrent } from "./when-visible";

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

/** A failed later download keeps what we had; the age limits decide when that gets too old. A pause always applies. */
function newest(current: AirDataState, next: AirDataState): AirDataState {
  const failed = next.status === "unavailable" && next.reason !== "paused";
  return failed && current.status !== "loading" ? current : next;
}

/** The data file, downloaded after the page opens, every 5 minutes and on returning to the tab. */
export function useAirData(): AirDataState {
  const [state, setState] = useState<AirDataState>({ status: "loading" });
  useEffect(() => {
    let latest = 0;
    const stop = keepCurrent(() => {
      const mine = ++latest;
      load().then((next) => {
        // A slow older download never replaces a newer one.
        if (mine === latest) setState((current) => newest(current, next));
      });
    }, 5 * 60_000);
    return () => {
      latest++;
      stop();
    };
  }, []);
  return state;
}
