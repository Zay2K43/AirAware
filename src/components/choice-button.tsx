import { CheckIcon } from "./icons";
import styles from "./choice-button.module.css";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "className"> & { label: string };

/** One answer to a question. A real radio button, so keyboards and screen readers work. */
export function ChoiceButton({ label, ...input }: Props) {
  return (
    <label className={styles.choice} data-choice>
      <input type="radio" className={styles.input} {...input} />
      <span>{label}</span>
      <CheckIcon className={styles.check} />
    </label>
  );
}
