import { cx } from "@/presentation/lib/cx";
import styles from "./PinnedNote.module.css";

const PINS = {
  green: ["var(--fitness)", "var(--fitness-text)"],
  blue: ["var(--sky)", "var(--sky-text)"],
  coral: ["var(--health)", "var(--health-text)"],
  yellow: ["var(--learning)", "var(--learning-text)"],
  lavender: ["var(--mind)", "var(--mind-text)"],
} as const;

/**
 * A tilted paper note with a pin and a curled corner: how Burrow shows stats and small numbers.
 */
export function PinnedNote({ pin = "green", tilt = 0, label, value, sub, children, className, as: Tag = "div" }: {
  pin?: keyof typeof PINS;
  tilt?: number;
  label?: React.ReactNode;
  value?: React.ReactNode;
  sub?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  as?: "div" | "aside" | "li";
}) {
  const [fill, edge] = PINS[pin];
  return (
    <Tag className={cx(styles.note, className)} style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>
      <span className={styles.pin} style={{ background: fill, borderColor: edge }} aria-hidden="true" />
      {label && <span className={cx("hand", styles.label)}>{label}</span>}
      {value !== undefined && <span className={styles.value}>{value}</span>}
      {sub && <span className={styles.sub}>{sub}</span>}
      {children}
      <span className={styles.curl} aria-hidden="true" />
    </Tag>
  );
}
