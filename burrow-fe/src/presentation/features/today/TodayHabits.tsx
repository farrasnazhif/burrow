"use client";

import Link from "next/link";
import { useState } from "react";
import type { Category } from "@/domain/entities";
import type { TodayHabit } from "@/infrastructure/api/schemas";
import { CATEGORY } from "@/presentation/categories";
import { Button } from "@/presentation/components/ui/Button";
import { EmptyState } from "@/presentation/components/ui/EmptyState";
import { Icon } from "@/presentation/components/ui/Icon";
import { CategoryPills } from "@/presentation/components/ui/Pill";
import { SearchInput } from "@/presentation/components/ui/SearchInput";
import { formatTime, scheduleLabel } from "@/presentation/lib/format";
import styles from "./Today.module.css";

const DIG = "M12 4 V14 M8 10 L12 14 L16 10 M4 18 H20 M7 21 H17";

export function TodayHabits({ habits, onToggle }: { habits: TodayHabit[]; onToggle: (habit: TodayHabit) => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | null>(null);
  const q = query.trim().toLowerCase();
  const visible = habits.filter((h) => (!category || h.category === category) && h.name.toLowerCase().includes(q));

  return (
    <section aria-label="Today's habits" className={`${styles.tile} ${styles.card} ${styles.s2} ${styles.r2}`}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>Today&apos;s habits</h2>
        <div className={styles.search}>
          <SearchInput id="habit-search" label="Search habits" placeholder="Search habits" value={query} onChange={setQuery} />
        </div>
      </div>
      <CategoryPills value={category} onChange={setCategory} label="Filter by category" />

      {habits.length === 0 ? (
        <EmptyState pose="asleep" title="Nothing to tend today" action={<Button variant="secondary" size="sm" href="/habits/new">Plant a habit</Button>}>
          Wumbo is taking the day off. You can too.
        </EmptyState>
      ) : visible.length === 0 ? (
        <p className={styles.noMatch}>No sprouts match. Wumbo checked the map twice.</p>
      ) : (
        <ul className={styles.rows}>
          {visible.map((h) => {
            const meta = CATEGORY[h.category];
            return (
              <li key={h.id} className={styles.habitRow} data-done={h.doneToday || undefined}>
                <button type="button" className={styles.check} aria-pressed={h.doneToday} onClick={() => onToggle(h)}
                  aria-label={h.doneToday ? `${h.name} tended. Undo` : `Mark ${h.name} done`}>
                  <Icon name="check" size={20} strokeWidth={2.8} />
                </button>
                <div className={styles.habitInfo}>
                  <Link href={`/habits/${h.id}`} className={styles.habitName}>{h.name}</Link>
                  <span className={styles.habitMeta} style={{ color: meta.text }}>
                    <Icon path={meta.icon} size={14} strokeWidth={2.2} />
                    {meta.label}
                    <span className={styles.habitWhen}>
                      {" · "}
                      {h.doneToday ? "Tended today" : h.schedule === "DAYS" ? scheduleLabel(h) : h.dueTime ? formatTime(h.dueTime) : "All day"}
                    </span>
                  </span>
                </div>
                <span className={styles.streakChip} aria-label={`${h.streak} day streak`}>
                  <Icon path={DIG} size={13} strokeWidth={2.6} />
                  {h.streak}d
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
