import { weekday } from "@/domain/date";
import type { TodayHabit, WeekCell } from "@/infrastructure/api/schemas";
import { CATEGORY } from "@/presentation/categories";
import styles from "./Today.module.css";

const HEADS = ["M", "T", "W", "T", "F", "S", "S"];

function cellStyle(cell: WeekCell, fill: string): React.CSSProperties {
  if (cell === "DONE") return { background: fill, boxShadow: "inset 0 -3px 0 rgba(0,0,0,0.15)" };
  if (cell === "MISSED") return { background: "#EDE6DA" };
  if (cell === "TODAY") return { background: "#fff", border: `2px dashed ${fill}` };
  return { border: "1px dashed #D9D0C1" }; // rest or ahead
}

/** "This week's garden": one row per active habit, Monday to Sunday. */
export function Garden({ date, habits }: { date: string; habits: TodayHabit[] }) {
  const todayIndex = weekday(date);
  return (
    <section aria-label="Weekly heatmap" className={`${styles.tile} ${styles.card} ${styles.s2}`}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>This week&apos;s garden</h2>
        <div className={styles.legend}>
          <span><i style={{ background: "#3FA45B" }} />Done</span>
          <span><i style={{ background: "#EDE6DA" }} />Missed</span>
          <span><i style={{ border: "1px dashed #B5AB9C" }} />Rest or ahead</span>
        </div>
      </div>
      <div className={styles.heatRow} aria-hidden="true">
        <span />
        {HEADS.map((d, i) => (
          <span key={i} className={styles.dayHead} data-today={i === todayIndex || undefined}>{d}</span>
        ))}
      </div>
      <div className={styles.heatRows}>
        {habits.map((h) => {
          const done = h.week.filter((c) => c === "DONE").length;
          const due = h.week.filter((c) => c === "DONE" || c === "MISSED" || c === "TODAY").length;
          return (
            <div key={h.id} role="img" aria-label={`${h.name}: ${done} of ${due} days done this week`} className={styles.heatRow}>
              <span className={styles.heatLabel}>{h.name}</span>
              {h.week.map((cell, i) => (
                <span key={i} className={styles.cell} style={cellStyle(cell, CATEGORY[h.category].fill)} />
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
