import { monthName } from "@/presentation/lib/format";
import styles from "./Today.module.css";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

export function ThisWeek({ percent, days }: { percent: number; days: { due: number; done: number }[] }) {
  return (
    <section aria-label="This week" className={`${styles.tile} ${styles.week}`}>
      <div className={styles.kicker} style={{ color: "var(--learning-text)" }}>This week</div>
      <div className={styles.big}>{percent}%</div>
      <div className={styles.bars} aria-hidden="true">
        {days.map((d, i) => (
          <div key={i} className={styles.barCol}>
            <div className={styles.bar} data-today={i === days.length - 1 || undefined}
              style={{ height: `${Math.max(8, d.due ? Math.round((d.done / d.due) * 100) : 0)}%` }} />
            <span>{LETTERS[i]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PersonalBest({ best }: { best: { days: number; habitName: string; endedOn: string } | null }) {
  return (
    <section aria-label="Personal best" className={`${styles.tile} ${styles.best}`}>
      <div className={styles.kicker} style={{ color: "var(--sky-text)" }}>Personal best</div>
      {best ? (
        <>
          <div className={styles.big}>{best.days}<span className={styles.unit}> days</span></div>
          <div className={styles.bestName}>{best.habitName}</div>
          <div className={styles.bestWhen}>Set in {monthName(best.endedOn)}</div>
        </>
      ) : (
        <div className={styles.bestName}>Your first streak will land here.</div>
      )}
    </section>
  );
}
