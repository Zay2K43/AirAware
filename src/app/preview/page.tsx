import { AnswerCard } from "@/components/answer-card";
import { BetterTimePanel } from "@/components/better-time-panel";
import { Card } from "@/components/card";
import { categories, CategoryBadge, type Category } from "@/components/category-badge";
import { ChoiceButton } from "@/components/choice-button";
import { Expandable } from "@/components/expandable";
import { HighlightPanel } from "@/components/highlight-panel";
import { Notice } from "@/components/notice";
import { ResultView } from "@/components/result-view";
import { t } from "@/lib/messages";
import { panelPreviews, previewNow, previews, states } from "./answers";
import styles from "./preview.module.css";

// Made-up text, only for the owner and reviewers. Step 10.2 removes this page from the family version.
const names: Record<Category, string> = {
  good: "Good",
  moderate: "Moderate",
  usg: "Unhealthy for Sensitive Groups",
  unhealthy: "Unhealthy",
  veryUnhealthy: "Very Unhealthy",
  hazardous: "Hazardous",
};

export default function PreviewPage() {
  return (
    <>
      <header className={styles.header}>
        <div className="column">
          <h1>AirAware preview</h1>
          <p>Every building block, with made-up text.</p>
        </div>
      </header>
      <main className={styles.stack}>
        <Card>
          <fieldset className={styles.choices}>
            <legend>Choices</legend>
            <ChoiceButton name="area" value="central" label="Central Houston" defaultChecked />
            <ChoiceButton name="area" value="north" label="North" />
            <ChoiceButton name="area" value="east" label="Este y Canal de Navegación (a long name)" />
            <ChoiceButton name="area" value="past" label="Already passed" disabled />
          </fieldset>
        </Card>
        <Card>
          <h2 className={styles.answer}>Panel and expandable</h2>
          <HighlightPanel>
            <p className={styles.small}>Better time</p>
            <p className={styles.strong}>Before 11 am</p>
          </HighlightPanel>
          <Expandable summary="Why this answer?">
            <p>Made-up explanation text.</p>
          </Expandable>
        </Card>
        <Notice heading="We don't have enough current data.">
          <p>We can&apos;t give advice right now.</p>
        </Notice>
        <Card>
          <h2>Air quality categories</h2>
          <ul className={styles.badges} data-badges>
            {categories.map((category) => (
              <li key={category}>
                <CategoryBadge category={category} label={names[category]} />
              </li>
            ))}
          </ul>
        </Card>
        <div className={styles.badges} data-examples>
          {previews.map((answer, i) => (
            <AnswerCard key={i} lang="en" answer={answer} startHour={16} now={previewNow} />
          ))}
        </div>
        <Card>
          <h2>Better-time panel</h2>
          <div className={styles.badges}>
            {(["en", "es"] as const).map((code) => (
              <div key={code} lang={code} className={styles.badges}>
                {panelPreviews.map((answer, i) => (
                  <BetterTimePanel key={i} lang={code} answer={answer} now={previewNow} />
                ))}
              </div>
            ))}
          </div>
        </Card>
        {(["en", "es"] as const).map((code) =>
          states.map(({ id, title, result }) => (
            <section key={`${code}-${id}`} data-state={id} lang={code} className={styles.badges}>
              <h2 lang="en">
                {title} ({code})
              </h2>
              <ResultView lang={code} result={result} startHour={16} now={previewNow} />
              <p>{t(code, "safety.sentence")}</p>
            </section>
          )),
        )}
      </main>
    </>
  );
}
