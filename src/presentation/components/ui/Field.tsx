import { cx } from "@/presentation/lib/cx";
import styles from "./Field.module.css";

/** Label + control + hint/error. The error is announced and linked to the control via aria-describedby. */
export function Field({ id, label, hint, error, children, className }: {
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cx(styles.field, className)}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <span id={`${id}-error`} className={styles.error} role="alert">{error}</span>
      ) : (
        hint && <span id={`${id}-hint`} className={styles.hint}>{hint}</span>
      )}
    </div>
  );
}

/** aria props to spread on the control inside a Field. Pass `hasHint` when the Field shows a hint. */
export const fieldAria = (id: string, error?: string, hasHint = false) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-error` : hasHint ? `${id}-hint` : undefined,
});

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> }) {
  return <input className={cx(styles.input, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: React.Ref<HTMLTextAreaElement> }) {
  return <textarea className={cx(styles.input, styles.textarea, className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { ref?: React.Ref<HTMLSelectElement> }) {
  return <select className={cx(styles.input, styles.select, className)} {...props} />;
}
