import type { ActivityId } from "./settings";

/** The parent's three answers. They stay on the device. */
export type Choices = {
  areaId: string;
  activityId: ActivityId;
  /** A Houston clock hour, or any time. */
  startHour: number | "flexible";
};
