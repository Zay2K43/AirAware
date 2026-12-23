// Usage: npm run join -- <build folder> <data file>...
import { joinSite } from "./join-lib";

const [build, ...candidates] = process.argv.slice(2);
console.log(`Publishing data made at ${await joinSite(build!, candidates)}`);
