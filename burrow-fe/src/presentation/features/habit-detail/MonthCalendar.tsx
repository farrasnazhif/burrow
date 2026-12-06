"use client";

import { useCalendar } from "@/application/habits/hooks";
import { weekday } from "@/domain/date";
import type { Category } from "@/domain/entities";
import type { WeekCell } from "@/infrastructure/api/schemas";
import { CATEGORY } from "@/presentation/categories";
import styles from "./HabitDetail.module.css";

const HEADS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LABEL: Record<WeekCell, string> = { DONE: "tended", MISSED: "missed", TODAY: "today, not tended yet", REST: "rest day", AHEAD: "ahead" };

function cellStyle(state: WeekCell, fill: string, isToday: boolean): React.CSSProperties {
  if (state === "DONE") {
    return { background: fill, color: "var(--ink)", boxShadow: `inset 0 -3px 0 rgba(0,0,0,0.12)${isToday ? ", 0 0 0 2px var(--ink)" : ""}` };
  }
  if (state === "TODAY") return { background: "#fff", color: "var(--ink)", border: `2px dashed ${fill}` };
  if (state === "MISSED") return { background: "#EDE6DA", color: "var(--muted)" };
  if (state === "REST") return { color: "#A39A8F" };
  return { color: "#A39A8F", border: "1px dashed #E5DED2" }; // ahead
}

/** This month, Monday first. Done days in the category color, today dashed until tended. */
export function MonthCalendar({ habitId, category, today }: { habitId: string; category: Category; today: string }) {
  const { data } = useCalendar(habitId);
  const fill = CATEGORY[category].fill;
  const title = new Date(`${today.slice(0, 7)}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const tended = data?.days.filter((d) => d.state === "DONE").length ?? 0;
  const due = data?.days.filter((d) => d.state === "DONE" || d.state === "MISSED" || d.state === "TODAY").length ?? 0;

  return (
    <section aria-label={`${title} calendar`} className={`${styles.card} ${styles.s2}`}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>{title}</h2>
        {data && <span className={styles.muted}>{tended} of {due} days tended</span>}
      </div>
      <div className={styles.calGrid} aria-hidden="true">
        {HEADS.map((d) => <span key={d} className={styles.calHead}>{d}</span>)}
      </div>
      <ol className={styles.calGrid}>
        {data && Array.from({ length: weekday(data.days[0].date) }, (_, i) => <li key={`blank-${i}`} aria-hidden="true" />)}
        {data?.days.map((d) => (
          <li key={d.date} className={styles.calDay} style={cellStyle(d.state, fill, d.date === today)}>
            <span aria-hidden="true">{Number(d.date.slice(8))}</span>
            <span className="sr-only">{`${Number(d.date.slice(8))}: ${LABEL[d.state]}`}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
