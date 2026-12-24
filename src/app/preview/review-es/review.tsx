"use client";

import { useState } from "react";
import styles from "./review.module.css";

export type Message = { key: string; english: string; spanish: string; where: string; approved: boolean; fingerprint: string };
type Answer = { approve?: boolean; correction?: string };

/** The reviewer's work stays in the page. Nothing is sent or stored. */
export function Review({ messages }: { messages: Message[] }) {
  const [role, setRole] = useState("");
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [copied, setCopied] = useState("");
  const set = (key: string, change: Answer) => setAnswers((all) => ({ ...all, [key]: { ...all[key], ...change } }));

  const items = messages.flatMap(({ key, fingerprint }) => {
    const { approve, correction } = answers[key] ?? {};
    if (correction?.trim()) return [{ key, decision: "correct", correction: correction.trim(), fingerprint }];
    return approve ? [{ key, decision: "approve", fingerprint }] : [];
  });
  const text = JSON.stringify({ role: role.trim(), date: new Date().toISOString().slice(0, 10), items }, null, 2);

  return (
    <>
      <label className={styles.field}>
        Your role (not your name)
        <input value={role} onChange={(event) => setRole(event.target.value)} />
      </label>
      {messages.map((message) => (
        <section key={message.key} className={styles.message} data-message={message.key}>
          <p className={styles.where}>
            {message.where}
            {message.approved && " · already approved"}
          </p>
          <p lang="en">{message.english}</p>
          <p lang="es" className={styles.spanish}>
            {message.spanish}
          </p>
          <label className={styles.approve}>
            <input type="checkbox" checked={answers[message.key]?.approve ?? false} onChange={(event) => set(message.key, { approve: event.target.checked })} />
            Approve
          </label>
          <label className={styles.field}>
            Correction
            <textarea lang="es" rows={2} value={answers[message.key]?.correction ?? ""} onChange={(event) => set(message.key, { correction: event.target.value })} />
          </label>
        </section>
      ))}
      <div className={styles.copy}>
        <button
          type="button"
          disabled={!role.trim() || !items.length}
          onClick={() =>
            navigator.clipboard.writeText(text).then(
              () => setCopied(`Copied ${items.length} answers.`),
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
