import { describe, expect, it } from "vitest";
import { parseAirData } from "../shared/data-format";
import { buildSample } from "../shared/samples";
import { sendSignals } from "./signal";

const parsed = parseAirData(buildSample("good-day", "2027-04-12", "2027-04-12T11:45:00.000Z"));
if (!parsed.ok) throw new Error(parsed.detail);
const sample = parsed.data;

const env = {
  HC_RUN: "https://hc.example/run-SECRET",
  HC_AIRNOW_FORECAST: "https://hc.example/f-SECRET",
  HC_AIRNOW_READING: "https://hc.example/r-SECRET",
  HC_HEAT: "https://hc.example/h-SECRET",
  HC_OZONE: "https://hc.example/o-SECRET",
  HC_PARTICLES: "https://hc.example/p-SECRET",
};
async function send(data = sample, vars: Record<string, string> = env, fail = false) {
  const sent: string[] = [];
  const lines: string[] = [];
  await sendSignals(data, vars, async (url) => {
    if (fail) throw new Error(`could not reach ${url}`);
    sent.push(url);
  }, (line) => lines.push(line));
  return { sent, log: lines.join("\n") };
}

describe("signals to Healthchecks.io", () => {
  it("sends one for the run and one for each source read in this run", async () => {
    const data = structuredClone(sample);
    data.sources.noaaOzone.status = "failed"; // carried-over values send nothing
    const { sent } = await send(data);
    expect(sent.sort()).toEqual([env.HC_AIRNOW_FORECAST, env.HC_AIRNOW_READING, env.HC_HEAT, env.HC_PARTICLES, env.HC_RUN].sort());
  });

  it("carries on when a signal cannot be sent, without printing the address", async () => {
    const { log } = await send(sample, env, true);
    expect(log).toContain("run: signal not sent");
    expect(log).not.toContain("SECRET");
  });

  it("does nothing, and says so, when no address is set", async () => {
    const { sent, log } = await send(sample, {});
    expect(sent).toEqual([]);
    expect(log).toContain("run: no address set");
  });
});
