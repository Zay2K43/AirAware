// npm run audit [-- YYYY-MM-DD]: checks everything published on one Houston day (yesterday unless given).
// PRACTICE=yes checks a made-up day with a rule made too lenient on purpose, to prove the alarm works.
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSample } from "../../shared/samples";
import { rules } from "../../src/lib/rules";
import { addDays, houstonDate } from "../../src/lib/time";
import { auditDay, readStored, weekSummary, type DayResult, type Stored } from "./audit-lib";

const practice = process.env.PRACTICE === "yes";
const today = houstonDate(new Date());
const day = practice ? "2027-04-12" : (process.argv[2] ?? addDays(today, -1));

const run = (command: string, args: string[]) => execFileSync(command, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const read = (path: string) => readFile(path, "utf8").catch(() => null);

async function stored(): Promise<Stored[]> {
  const repo = process.env.GITHUB_REPOSITORY ?? "Zay2K43/AirAware";
  const list = run("gh", ["api", "--paginate", `repos/${repo}/actions/artifacts?per_page=100`, "--jq", ".artifacts[] | select(.expired | not) | [.name, .workflow_run.id] | @tsv"]);
  const runs = new Map(list.trim().split("\n").map((line) => line.split("\t") as [string, string]));
  const folder = await mkdtemp(join(tmpdir(), "airaware-audit-"));
  const fetch = async (name: string, file: string) => {
    const id = runs.get(name);
    if (!id) return null;
    run("gh", ["run", "download", id, "-R", repo, "-n", name, "-D", join(folder, name)]);
    return read(join(folder, name, file));
  };

  const files: Stored[] = [];
  for (const name of [...runs.keys()].sort()) {
    const stamp = /^airaware-(\d{4}-\d{2}-\d{2})T(\d{2})(\d{2})Z$/.exec(name);
    if (!stamp || houstonDate(`${stamp[1]}T${stamp[2]}:${stamp[3]}:00Z`) !== day) continue;
    const text = await fetch(name, "airaware.json");
    // A run that stored no readable data file is reported by name, not left out.
    files.push(readStored(name, text ?? "", await fetch(name.replace("airaware-", "airnow-"), "reportingarea.dat")));
  }
  return files;
}

function practiceFiles(): Stored[] {
  const line = (date: string) => `04/12/27|${date}||CDT|0|F|Y|Houston-Galveston-Brazoria|TX|29.7|-95.3|OZONE|112|Unhealthy for Sensitive Groups|No||Practice`;
  return [{ name: "practice", data: buildSample("orange-ozone-day", day), raw: [line("04/12/27"), line("04/13/27")].join("\n") }];
}

const checked = structuredClone(rules);
if (practice) for (const rule of checked.air) rule.action = "asPlanned";
const result = auditDay(day, practice ? practiceFiles() : await stored(), checked);

const problems = [...result.tooLenient, ...result.differences];
const message = [
  `${practice ? "PRACTICE, not a real problem. " : ""}Audit of ${day}: ${result.status}. ${result.files} files, ${result.answers} answers.`,
  ...problems.slice(0, 20),
  ...(result.status === "failed" ? ["How to pause advice: https://github.com/Zay2K43/AirAware/blob/main/docs/PAUSE.md"] : []),
  // Nothing to be too lenient about, but whoever reads this should know no advice was on offer.
  ...(result.files && !result.answers ? ["No advice was offered by any file that day: the app said it did not have enough current data, or advice was paused."] : []),
  ...(result.status === "missing" ? ["No data files were stored that day."] : []),
  ...(result.notCompared.length ? [`${result.notCompared.length} files had no copy of AirNow's file to compare with.`] : []),
].join("\n");
console.log(message);

// Anything short of a full check is not a pass.
const bad = result.status !== "ok";
if (process.env.HC_AUDIT) {
  await fetch(`${process.env.HC_AUDIT}${bad ? "/fail" : ""}`, { method: "POST", body: message.slice(0, 9000) }).catch(() => console.log("The signal could not be sent."));
}

if (!practice) {
  await mkdir("audit-result", { recursive: true });
  await writeFile(`audit-result/${day}.json`, `${JSON.stringify(result, null, 2)}\n`);
  if (new Date(`${today}T12:00:00Z`).getUTCDay() === 1) {
    try {
      run("git", ["fetch", "-q", "--depth", "1", "origin", "records"]);
    } catch {
      // No records yet.
    }
    const earlier = Array.from({ length: 6 }, (_, i) => addDays(day, -(i + 1))).flatMap((date): DayResult[] => {
      try {
        return [JSON.parse(run("git", ["show", `FETCH_HEAD:audit/${date}.json`]))];
      } catch {
        return [{ day: date, status: "missing", files: 0, answers: 0, tooLenient: [], differences: [], notCompared: [], longestGapHours: 24 }];
      }
    });
    await writeFile(`audit-result/summary-${today}.md`, weekSummary([result, ...earlier]));
  }
}
if (bad) process.exit(1);
