import en from "../../../../messages/en.json";
import saved from "../../../../config/clinical-reviews.json";
import { reviewQuestions } from "../../../../shared/review-questions";
import { reviewItems, reviewsSchema, reviewDay } from "../../../../scripts/review-lib";
import { rules } from "@/lib/rules";
import { clockTime } from "@/lib/time";
import { withBasePath } from "@/lib/paths";
import { ClinicalReview, type Shown } from "./clinical-review";
import styles from "../review-es/review.module.css";

const reviews = reviewsSchema.parse(saved);

/** What was chosen, and the made-up conditions behind the picture. */
function inputs(item: ReturnType<typeof reviewItems>[number]): string {
  if (!item.case) return "Shown as words only.";
  const { choices, now, sample } = item.case;
  const start = choices.startHour === "flexible" ? "flexible" : `starting at ${choices.startHour}:00`;
  return [
    `Activity: ${choices.activityId}, ${start}`,
    `asked at ${clockTime(now, "en")} on ${reviewDay}`,
    item.category && `air category ${item.category}`,
    item.heatLevel && `heat ${item.heatLevel}`,
    sample !== "good-day" && `made-up day “${sample}”`,
  ]
    .filter(Boolean)
    .join("; ");
}

export default function ClinicalReviewPage() {
  const items: Shown[] = reviewItems(rules, en).map((item) => ({
    id: item.id,
    title: item.title,
    inputs: inputs(item),
    rules: item.rules.map((r) => `${r.id} version ${r.version}`),
    words: item.case ? [] : item.words,
    picture: item.case ? withBasePath(`preview/clinical-review/img/${item.id}.png`) : null,
    fingerprint: item.fingerprint,
    status: reviews.map((review) => {
      const decided = review.items.find((i) => i.id === item.id);
      const state = !decided ? "not reviewed" : decided.fingerprint !== item.fingerprint ? "changed, needs a new review" : decided.decision === "approve" ? "approved" : "rejected";
      return `Clinician ${review.clinician}: ${state}`;
    }),
  }));
  return (
    <main className="column">
      <h1>Clinical review</h1>
      <p>
        These are pictures of the real app with made-up days. For each one, choose <strong>approve</strong> if you would give this answer to a family, or{" "}
        <strong>reject</strong> and say why. When you finish, press <strong>Copy my review</strong> at the bottom and send the copied text. Nothing is sent by
        this page, and closing it loses your work.
      </p>
      <p>
        <a className={styles.download} href={withBasePath("preview/clinical-review/review.pdf")}>Download the same pack as a PDF</a>
      </p>
      <ClinicalReview items={items} questions={reviewQuestions} />
    </main>
  );
}
