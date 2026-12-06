import type { HabitStatus, Priority } from "@/domain/entities";
import { cx } from "@/presentation/lib/cx";
import styles from "./Chip.module.css";

type Tone = "low" | "medium" | "high" | "active" | "paused" | "archived" | "public" | "neutral" | "streak" | "success";

export function Chip({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cx(styles.chip, styles[tone], className)}>{children}</span>;
}

const PRIORITY_LABEL: Record<Priority, string> = { LOW: "Low", MEDIUM: "Medium", HIGH: "High" };
const BARS: Record<Priority, number> = { LOW: 1, MEDIUM: 2, HIGH: 3 };

/** Priority with a 1–3 bar icon so it never relies on color alone. */
export function PriorityChip({ priority }: { priority: Priority }) {
  return (
    <Chip tone={priority.toLowerCase() as Tone}>
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <rect key={i} x={i * 4} y={8 - i * 3} width="3" height={4 + i * 3} rx="1" fill="currentColor" opacity={i < BARS[priority] ? 1 : 0.25} />
        ))}
      </svg>
      {PRIORITY_LABEL[priority]}
    </Chip>
  );
}

const STATUS_LABEL: Record<HabitStatus, string> = { ACTIVE: "Active", PAUSED: "Paused", ARCHIVED: "Archived" };

export function StatusChip({ status }: { status: HabitStatus }) {
  return <Chip tone={status.toLowerCase() as Tone}>{STATUS_LABEL[status]}</Chip>;
}
