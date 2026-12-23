import type { Ozone } from "../../shared/data-format";
import type { Source } from "../types";
import { sampleService } from "./noaa-sampling";

const credit = "NOAA air quality forecast guidance";

export const noaaOzone: Source = {
  id: "noaa ozone",
  statuses: ["noaaOzone"],
  credit,
  async read(context) {
    const { info, values } = await sampleService("ndgd_ozone_1hr_avg_time_bc", context);
    return {
      info: { noaaOzone: info },
      hours: Object.fromEntries(
        Object.entries(values).map(([area, list]) => [area, list.map(({ at, value }) => ({ at, modelOzonePpb: value as Ozone }))]),
      ),
    };
  },
};
