// A made-up data file for engine tests.
import { parseAirData, type AirData } from "../../shared/data-format";
import { buildSample, type SampleName } from "../../shared/samples";

export function data(over: Partial<AirData> = {}, name: SampleName = "good-day", day = "2027-04-12"): AirData {
  const result = parseAirData(buildSample(name, day));
  if (!result.ok) throw new Error(result.detail);
  return { ...result.data, ...over };
}
