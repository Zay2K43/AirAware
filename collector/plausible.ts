// Catches broken data. These are not health cutoffs.
import { settings } from "../config/collector.json" with { type: "json" };
import type { Part } from "./types";

export function assertPlausible({ forecasts = [], readings = [], hours = {} }: Part): void {
  const check = (name: string, value: number | null | undefined, [low, high]: number[]) => {
    if (value === null || value === undefined) return;
    if (!(value >= low! && value <= high!)) throw new Error(`impossible ${name} value: ${value}`);
  };
  for (const { aqi } of [...forecasts, ...readings]) check("AQI", aqi, settings.aqi);
  for (const hour of Object.values(hours).flat()) {
    check("ozone", hour.modelOzonePpb, settings.ozonePpb);
    check("fine particle", hour.modelPm25Ugm3, settings.pm25Ugm3);
    check("heat", hour.heat?.value, settings.heatF);
  }
}
