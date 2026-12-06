import styles from "./Switch.module.css";

/** On/off switch. Pass `labelledBy` (id of the visible title) so screen readers announce what it toggles. */
export function Switch({ checked, onChange, labelledBy, label, disabled }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  labelledBy?: string;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-labelledby={labelledBy} aria-label={label}
      disabled={disabled} className={styles.switch} onClick={() => onChange(!checked)}>
      <span className={styles.knob} />
    </button>
  );
}
