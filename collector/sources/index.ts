// Every source the collector runs.
import { areas } from "../../shared/areas";
import { settings } from "../../shared/settings";
import type { Source } from "../types";
import { airnow } from "./airnow";
import { noaaOzone } from "./noaa-ozone";
import { noaaPm25 } from "./noaa-pm25";
import { nwsHeat } from "./nws";

export const sources: Source[] = [airnow, nwsHeat({ areas, measure: settings.heat.measure, statePath: "collector/state/grid-points.json" }), noaaOzone, noaaPm25];
