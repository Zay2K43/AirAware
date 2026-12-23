// Every source the collector runs.
import type { Source } from "../types";
import { airnow } from "./airnow";

export const sources: Source[] = [airnow];
