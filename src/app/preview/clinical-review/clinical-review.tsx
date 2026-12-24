"use client";

import { useState } from "react";
import styles from "../review-es/review.module.css";

export type Shown = {
  id: string;
  title: string;
  inputs: string;
  rules: string[];
  words: string[];
  picture: string | null;
  fingerprint: string;
  status: string[];
};
type Decision = { decision?: "approve" | "reject"; comment?: string };

/** The clinician's work stays in the page. Nothing is sent or stored. */
export function ClinicalReview({ items, questions }: { items: Shown[]; questions: { id: string; text: string }[] }) {
  const [role, setRole] = useState("");
  const [clinician, setClinician] = useState<1 | 2 | null>(null);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [copied, setCopied] = useState("");
  const set = (id: string, change: Decision) => setDecisions((all) => ({ ...all, [id]: { ...all[id], ...change } }));

  const decided = items.flatMap(({ id, fingerprint }) => {
    const { decision, comment } = decisions[id] ?? {};
    return decision ? [{ id, fingerprint, decision, comment: comment?.trim() ?? "" }] : [];
  });
  const text = JSON.stringify(
    { role: role.trim(), clinician, date: new Date().toISOString().slice(0, 10), questions: replies, items: decided },
    null,
    2,
  );

  return (
    <>
      <label className={styles.field}>
        Your role (not your name)
        <input value={role} onChange={(event) => setRole(event.target.value)} />
      </label>
      <fieldset>
        <legend>Which reviewer are you? Ask if you are not sure.</legend>
        {([1, 2] as const).map((n) => (
          <label key={n} className={styles.approve}>
            <input type="radio" name="clinician" checked={clinician === n} onChange={() => setClinician(n)} />
            Clinician {n}
          </label>
        ))}
      </fieldset>

      <h2>Questions</h2>
      {questions.map((question) => (
        <label key={question.id} className={styles.field} data-question={question.id}>
          {question.text}
          <textarea rows={3} value={replies[question.id] ?? ""} onChange={(event) => setReplies((all) => ({ ...all, [question.id]: event.target.value }))} />
        </label>
      ))}

      <h2>Answers ({items.length})</h2>
      {items.map((item) => (
        <section key={item.id} className={styles.message} data-item={item.id}>
          <h3>{item.title}</h3>
          <p className={styles.where}>{item.inputs}</p>
          <p className={styles.where}>{item.rules.length ? `Rules: ${item.rules.join(", ")}` : "No rule: the app gives no advice here."}</p>
          {item.status.map((line) => (
            <p key={line} className={styles.where}>
              {line}
            </p>
          ))}
          {item.words.map((word) => (
            <p key={word} className={styles.spanish}>
              {word}
            </p>
          ))}
          {/* A plain image: these pictures are made by the review:pack command and must not be resized. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {item.picture && <img className={styles.picture} src={item.picture} alt={`Picture of the app: ${item.title}`} />}
          {(["approve", "reject"] as const).map((choice) => (
            <label key={choice} className={styles.approve}>
              <input type="radio" name={item.id} checked={decisions[item.id]?.decision === choice} onChange={() => set(item.id, { decision: choice })} />
              {choice === "approve" ? "Approve" : "Reject"}
            </label>
          ))}
          <label className={styles.field}>
            Comment
            <textarea rows={2} value={decisions[item.id]?.comment ?? ""} onChange={(event) => set(item.id, { comment: event.target.value })} />
          </label>
        </section>
      ))}
      <div className={styles.copy}>
        <button
          type="button"
          disabled={!role.trim() || !clinician || (!decided.length && !Object.values(replies).some((r) => r.trim()))}
          onClick={() =>
            navigator.clipboard.writeText(text).then(
              () => setCopied(`Copied ${decided.length} decisions.`),
              () => setCopied("Copying failed. Select the text below and copy it."),
            )
          }
        >
          Copy my review
        </button>
        <p role="status">{copied}</p>
        {copied && <textarea readOnly rows={8} value={text} aria-label="My review" />}
      </div>
    </>
  );
}
