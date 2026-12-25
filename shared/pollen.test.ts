import { describe, expect, it } from "vitest";
import holidays from "../config/city-holidays.json";
import words from "../messages/pollen.json";
import { getAnswer } from "../src/engine/answer";
import { rules } from "../src/lib/rules";
import { houstonToUtc } from "../src/lib/time";
import { parseAirData } from "./data-format";
import { countTooOld, parsePollen, pollenLabels, pollenSample, pollenStatus, withPollen } from "./pollen";
import { buildSample } from "./samples";
import { settings } from "./settings";

const dates = holidays.dates.map((h) => h.date);
const friday = "2027-04-09";
const monday = "2027-04-12";

describe("the switch", () => {
  it("is off", () => expect(settings.features.pollen).toBe(false));

  it("keeps every trace of pollen out of the file while off", () => {
    const file = buildSample("good-day", monday);
    expect(JSON.stringify(withPollen(file, pollenSample("weekday").counts, monday, dates, false))).not.toMatch(/pollen/i);
  });

  it("adds the counts and their source status when on", () => {
    const file = withPollen(buildSample("good-day", monday), pollenSample("weekday").counts, monday, dates, true);
    expect(parsePollen(file)?.counts.tree.label).toBe("medium");
    expect(parsePollen(file)?.status).toBe("ok");
  });
});

describe("the source status", () => {
  it("expects nothing on a weekend or a City holiday", () => {
    expect(pollenStatus("2027-04-10", friday, dates)).toBe("not_expected"); // Saturday
    expect(pollenStatus("2027-04-11", friday, dates)).toBe("not_expected"); // Sunday
    expect(pollenStatus("2027-05-31", "2027-05-28", dates)).toBe("not_expected"); // Memorial Day, a Monday
  });

  it("calls a missing count on a normal Tuesday a failure", () => {
    expect(pollenStatus("2027-04-13", monday, dates)).toBe("failed");
    expect(pollenStatus("2027-04-13", null, dates)).toBe("failed");
    expect(pollenStatus("2027-04-13", "2027-04-13", dates)).toBe("ok");
  });

  it("calls a count too old when it is older than the last working day", () => {
    expect(countTooOld(friday, "2027-04-11", dates)).toBe(false); // Friday's count on Sunday
    expect(countTooOld(friday, monday, dates)).toBe(true);
    expect(countTooOld("2027-05-28", "2027-05-31", dates)).toBe(false); // holiday Monday
    expect(countTooOld("2027-05-28", "2027-06-01", dates)).toBe(true);
  });

  it("says the holiday list is only a test list", () => expect(holidays.status).toBe("test"));
});

describe("pollen never reaches the advice", () => {
  const now = houstonToUtc(monday, 7);
  const choices = { areaId: "central", activityId: "sports", startHour: 16 } as const;
  const answerWith = (index: number) => {
    const counts = pollenSample("weekday").counts;
    for (const kind of ["tree", "grass", "weed", "mold"] as const) counts[kind] = { count: index * 20_000, label: pollenLabels[index]! };
    const parsed = parseAirData(withPollen(buildSample("orange-ozone-day", monday, now), counts, monday, dates, true));
    if (!parsed.ok) throw new Error(parsed.detail);
    expect(JSON.stringify(parsed.data)).not.toMatch(/pollen/i);
    return getAnswer(parsed.data, choices, now, rules, settings);
  };

  it("gives the same answer from the lowest counts to the highest", () => {
    for (const index of [1, 2, 3]) expect(answerWith(index)).toEqual(answerWith(0));
  });
});

describe("the pollen words", () => {
  it("has the same sentences in both languages and no judgement words", () => {
    expect(Object.keys(words.es)).toEqual(Object.keys(words.en));
    expect(JSON.stringify(words)).not.toMatch(/\b(good|bad|safe|buen[oa]?|mal[oa]?|segur[oa])\b/i);
  });
});
