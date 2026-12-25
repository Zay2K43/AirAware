import holidays from "../../../../config/city-holidays.json";
import { pollenSample } from "../../../../shared/pollen";
import { PollenCard } from "@/components/pollen-card";
import type { Language } from "@/lib/language";

const dates = holidays.dates.map((h) => h.date);

export default function PollenPreview() {
  const weekday = pollenSample("weekday");
  const weekend = pollenSample("weekend");
  const cases = [
    ["A normal weekday", weekday.counts, weekday.today],
    ["A Sunday, showing Friday's count", weekend.counts, weekend.today],
    ["A count that is too old", weekend.counts, "2027-04-13"],
    ["No count", null, weekday.today],
  ] as const;
  return (
    <main>
      <h1>Pollen and mold (made-up numbers, switched off)</h1>
      {(["en", "es"] as Language[]).map((lang) =>
        cases.map(([title, counts, today]) => (
          <section key={lang + title}>
            <p>{title}</p>
            <PollenCard lang={lang} counts={counts} today={today} holidays={dates} />
          </section>
        )),
      )}
    </main>
  );
}
