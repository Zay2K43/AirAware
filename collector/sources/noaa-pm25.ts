import type { Pm25 } from "../../shared/data-format";
import type { Source } from "../types";
import { sampleService } from "./noaa-sampling";

const credit = "NOAA air quality forecast guidance";

export const noaaPm25: Source = {
  id: "noaa fine particles",
  statuses: ["noaaPm25"],
  credit,
  async read(context) {
    const { info, values } = await sampleService("ndgd_apm25_hr01_bc", context);
    return {
      info: { noaaPm25: info },
      hours: Object.fromEntries(
        Object.entries(values).map(([area, list]) => [area, list.map(({ at, value }) => ({ at, modelPm25Ugm3: value as Pm25 }))]),
      ),
    };
  },
};
