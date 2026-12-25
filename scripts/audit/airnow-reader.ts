// A second, deliberately separate reader of AirNow's file. It shares no code with the collector's.
const levels = ["Good", "Moderate", "Unhealthy for Sensitive Groups", "Unhealthy", "Very Unhealthy", "Hazardous"];
const ids = ["good", "moderate", "usg", "unhealthy", "veryUnhealthy", "hazardous"] as const;
export type Level = (typeof ids)[number];

export type Line = { kind: "F" | "O"; date: string; at: number | null; pollutant: string; category: Level; aqi: number | null };

export function readAirNow(text: string): Line[] {
  return text.split("\n").flatMap((row) => {
    const [, valid = "", time = "", zone = "", , kind, , area, , , , name = "", aqi = "", category = ""] = row.split("|");
    if (area !== "Houston-Galveston-Brazoria" || (kind !== "F" && kind !== "O")) return [];
    const level = levels.indexOf(category.trim());
    const [month, dayOfMonth, year] = valid.split("/");
    const date = `20${year}-${month}-${dayOfMonth}`;
    const offset = zone === "CDT" ? "-05:00" : "-06:00";
    const at = kind === "O" ? Date.parse(`${date}T${time.padStart(5, "0")}:00${offset}`) : null;
    if (level < 0) return [];
    return [{ kind, date, at, pollutant: name.replace("PM2.5", "pm25").toLowerCase(), category: ids[level]!, aqi: aqi ? Number(aqi) : null }];
  });
}
