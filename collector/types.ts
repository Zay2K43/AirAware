import type { AirData, Forecast, Hour, Reading, Source as SourceEntry } from "../shared/data-format";

export type SourceId = keyof AirData["sources"];
export type Info = Pick<SourceEntry, "issuedAt" | "issuedDate" | "validFrom" | "validTo" | "note"> & { credit?: string };

/** What one source read. Hours are listed per area id. */
export type Part = {
  info: Partial<Record<SourceId, Info>>;
  forecasts?: Forecast[];
  readings?: Reading[];
  hours?: Record<string, Hour[]>;
};

export type Context = {
  now: string;
  download: (url: string) => Promise<string>;
  log: (line: string) => void;
};

/** Every source follows this. Each one lives in its own file. */
export type Source = {
  id: string;
  /** The entries in the data file this source fills. */
  statuses: SourceId[];
  credit: string;
  read: (context: Context) => Promise<Part>;
};
