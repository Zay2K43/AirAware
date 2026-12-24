import { Card } from "@/components/card";
import { PageFrame } from "@/components/page-frame";
import { airNowLinks } from "@/components/not-enough-data";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { rules } from "@/lib/rules";
import { ruleCards } from "@/lib/rules-page";
import { settings } from "../../../../shared/settings";
import styles from "./rules.module.css";

export default async function RulesPage({ params }: PageProps<"/[lang]/rules">) {
  const lang = (await params).lang as Language;
  const cards = ruleCards(rules, lang);
  const { ageLimits, heat } = settings;
  const cutoffs = rules.heat.cutoffs[heat.measure];
  const testValue = <span className={styles.tag}>{t(lang, "rules.testValue")}</span>;

  const section = (heading: "rules.whatHeading" | "rules.howHeading" | "rules.limitsHeading" | "rules.notHeading", body: "rules.what" | "rules.how" | "rules.limits" | "rules.not") => (
    <Card>
      <h2 className={styles.heading}>{t(lang, heading)}</h2>
      <p>{t(lang, body)}</p>
    </Card>
  );
  const list = (kind: "category" | "heat", heading: "rules.airHeading" | "rules.heatHeading") => (
    <section className={styles.rules}>
      <h2 className={styles.heading}>{t(lang, heading)}</h2>
      {cards
        .filter((card) => card.kind === kind)
        .map((card) => (
          <article key={card.id} data-rule={card.id}>
            <Card>
              <p className={styles.advice}>{card.advice}</p>
              <p {...(card.draft && { "data-draft": true })} className={styles.tag}>
                {t(lang, card.draft ? "rules.draft" : "rules.approved")}
              </p>
              <dl className={styles.facts}>
                <dt>{t(lang, "rules.level")}</dt>
                <dd>{card.level}</dd>
                <dt>{t(lang, "rules.activity")}</dt>
                <dd>{card.activity}</dd>
                {card.effort && (
                  <>
                    <dt>{t(lang, "rules.effort")}</dt>
                    <dd>{card.effort}</dd>
                  </>
                )}
                <dt>{t(lang, "rules.action")}</dt>
                <dd>{card.action}</dd>
                <dt>{t(lang, "why.ruleId")}</dt>
                <dd>{card.id}</dd>
                <dt>{t(lang, "why.version")}</dt>
                <dd>{card.version}</dd>
                <dt>{t(lang, "why.source")}</dt>
                <dd>{card.source}</dd>
                <dt>{t(lang, "rules.sourceDate")}</dt>
                <dd>{card.sourceDate}</dd>
              </dl>
            </Card>
          </article>
        ))}
    </section>
  );

  return (
    <PageFrame lang={lang} path="rules/" heading={t(lang, "page.rules")}>
      {section("rules.whatHeading", "rules.what")}
      {section("rules.howHeading", "rules.how")}
      {list("category", "rules.airHeading")}
      {list("heat", "rules.heatHeading")}
      <Card>
        <h2 className={styles.heading}>{t(lang, "rules.cutoffsHeading")}</h2>
        <p>{t(lang, `rules.${heat.measure}`)}</p>
        {cutoffs.status === "test" && testValue}
        <dl className={styles.facts}>
          {(["moderate", "high", "extreme"] as const).map((level) => (
            <div key={level} className={styles.pair}>
              <dt>{t(lang, `rules.heatLevel.${level}`)}</dt>
              <dd>{t(lang, "rules.from", { value: String(cutoffs[level]) })}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card>
        <h2 className={styles.heading}>{t(lang, "rules.ageHeading")}</h2>
        {ageLimits.status === "test" && testValue}
        <dl className={styles.facts}>
          {(
            [
              ["rules.ageForecast", ageLimits.airnowForecastMaxIssueDaysAgo],
              ["rules.ageReading", ageLimits.airnowReadingMaxHours],
              ["rules.ageModel", ageLimits.noaaRunMaxHours],
              ["rules.ageHeat", ageLimits.weatherServiceMaxHours],
            ] as const
          ).map(([key, value]) => (
            <div key={key} className={styles.pair}>
              <dt>{t(lang, key)}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
      {section("rules.limitsHeading", "rules.limits")}
      {section("rules.notHeading", "rules.not")}
      <Card>
        <h2 className={styles.heading}>{t(lang, "rules.creditsHeading")}</h2>
        <p>{t(lang, "why.credits")}</p>
        <ul className={styles.links}>
          <li>
            <a href={airNowLinks[lang]}>{t(lang, "rules.airnow")}</a>
          </li>
          <li>
            <a href="https://airquality.weather.gov/">{t(lang, "rules.noaa")}</a>
          </li>
          <li>
            <a href="https://www.weather.gov/hgx/">{t(lang, "rules.nws")}</a>
          </li>
        </ul>
      </Card>
    </PageFrame>
  );
}
