// Usage: npm run join -- <build folder> <data file>...
// PAUSE_FILE and LIVE_FILE, when set, apply the pause switch.
import { joinSite } from "./join-lib";

const [build, ...candidates] = process.argv.slice(2);
const { PAUSE_FILE, LIVE_FILE } = process.env;
const pause = PAUSE_FILE && LIVE_FILE ? { pauseFile: PAUSE_FILE, liveFile: LIVE_FILE } : undefined;
console.log(`Publishing data made at ${await joinSite(build!, candidates, pause)}`);
