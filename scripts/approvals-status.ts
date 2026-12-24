// Usage: npm run approvals:status
import { statusReport } from "./approvals-lib";
import { currentRelease } from "./release";

console.log(statusReport(await currentRelease()));
