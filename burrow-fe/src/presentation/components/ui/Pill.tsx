import type { Category } from "@/domain/entities";
import { CATEGORIES } from "@/domain/entities";
import { CATEGORY } from "@/presentation/categories";
import { Icon } from "./Icon";
import styles from "./Pill.module.css";

/** Toggle pill (aria-pressed). Selected = ink background. */
export function Pill({ pressed, onClick, icon, iconColor, children }: {
  pressed: boolean;
  onClick: () => void;
  icon?: string;
  iconColor?: string;
  children: React.ReactNode;
}) {
  return (
    <button type="button" className={styles.pill} aria-pressed={pressed} onClick={onClick}>
      {icon && <span className={styles.icon} style={{ color: pressed ? "#fff" : iconColor }}><Icon path={icon} size={16} /></span>}
      {children}
    </button>
  );
}

/** "All" + one pill per category, used by the dashboard, habits list and neighbors filters. */
export function CategoryPills({ value, onChange, allLabel = "All", label = "Category" }: {
  value: Category | null;
  onChange: (value: Category | null) => void;
  allLabel?: string;
  label?: string;
}) {
  return (
    <div role="group" aria-label={label} className={styles.group}>
      <Pill pressed={value === null} onClick={() => onChange(null)} icon="M4 4 H10 V10 H4 Z M14 4 H20 V10 H14 Z M4 14 H10 V20 H4 Z M14 14 H20 V20 H14 Z" iconColor="var(--ink-3)">
        {allLabel}
      </Pill>
      {CATEGORIES.map((c) => (
        <Pill key={c} pressed={value === c} onClick={() => onChange(c)} icon={CATEGORY[c].icon} iconColor={CATEGORY[c].text}>
          {CATEGORY[c].label}
        </Pill>
      ))}
    </div>
  );
}
