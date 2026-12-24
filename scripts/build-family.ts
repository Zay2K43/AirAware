// Usage: npm run build:family. Builds the version for families only when nothing is missing.
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { familyBlockers } from "./approvals-lib";
import { currentRelease } from "./release";

const reasons = familyBlockers(await currentRelease());
if (reasons.length) {
  console.error(`The family version was not built. ${reasons.length} things are missing:\n${reasons.map((r) => `- ${r}`).join("\n")}`);
  process.exit(1);
}
const built = spawnSync("npx", ["next", "build"], { stdio: "inherit", env: { ...process.env, BUILD_KIND: "family", AIRAWARE_LOCK_PASSED: "yes" } });
// The review pictures are plain files, so they are removed here with anything else under /preview/.
rmSync("out/preview", { recursive: true, force: true });
process.exit(built.status ?? 1);
