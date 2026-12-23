// The table shown on each scheduled run's page.
import type { AirData } from "../shared/data-format";

export function summarize(data: AirData, now: string): string {
  const rows = Object.entries(data.sources).map(([id, source]) => {
    const age = source.issuedAt
      ? `${((Date.parse(now) - Date.parse(source.issuedAt)) / 3_600_000).toFixed(1)} hours`
      : source.issuedDate
        ? `issued ${source.issuedDate}`
        : "no data";
    // Keep one failure reason from breaking the table.
    const note = (source.note ?? "").replaceAll("|", "/").replaceAll("\n", " ");
    return `| ${id} | ${source.status} | ${age} | ${note} |`;
  });
  return ["| Source | Status | Age of its data | Note |", "| --- | --- | --- | --- |", ...rows, ""].join("\n");
}
