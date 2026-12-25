// For rehearsals (docs/REHEARSAL.md): makes one source fail on purpose. Nothing else is touched.
type Download = (url: string) => Promise<string>;

const targets: Record<string, string> = {
  airnow: "files.airnowtech.org",
  heat: "api.weather.gov",
  ozone: "ndgd_ozone_1hr",
  particles: "ndgd_apm25_hr01",
};
export const practiceNames = [...Object.keys(targets), "invalid-file"];

export function breakFor(name: string | undefined, download: Download): Download {
  if (!name) return download;
  if (!practiceNames.includes(name)) throw new Error(`Choose one of: ${practiceNames.join(", ")}`);
  const target = targets[name];
  return async (url) => {
    if (target && url.includes(target)) throw new Error(`broken on purpose for practice: ${name}`);
    return download(url);
  };
}
