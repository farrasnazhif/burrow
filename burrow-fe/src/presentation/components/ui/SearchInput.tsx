import { Icon } from "./Icon";
import styles from "./SearchInput.module.css";

export function SearchInput({ id, label, value, onChange, placeholder }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className={styles.wrap}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <span className={styles.icon}><Icon name="search" size={17} /></span>
      <input id={id} type="search" className={styles.input} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
