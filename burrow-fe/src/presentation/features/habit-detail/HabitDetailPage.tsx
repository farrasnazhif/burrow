"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCurrentUser } from "@/application/auth/hooks";
import { useDeleteHabit, useHabit } from "@/application/habits/hooks";
import { useCheckIn } from "@/application/today/hooks";
import type { Milestone } from "@/domain/entities";
import { isDue } from "@/domain/streak";
import type { HabitDetail } from "@/infrastructure/api/schemas";
import { CATEGORY } from "@/presentation/categories";
import { CategoryIcon } from "@/presentation/components/illustrations/CategoryIcon";
import { Wumbo } from "@/presentation/components/illustrations/Wumbo";
import { Button } from "@/presentation/components/ui/Button";
import { Chip } from "@/presentation/components/ui/Chip";
import { EmptyState } from "@/presentation/components/ui/EmptyState";
import { Icon } from "@/presentation/components/ui/Icon";
import { PinnedNote } from "@/presentation/components/ui/PinnedNote";
import { formatTime, longDate, plural, scheduleLabel, shortDate } from "@/presentation/lib/format";
import { AttachmentsCard } from "./AttachmentsCard";
import { MonthCalendar } from "./MonthCalendar";
import { StreakDepth } from "./StreakDepth";
import styles from "./HabitDetail.module.css";

const PENCIL = "M4 20 L8 19 L19 8 L16 5 L5 16 Z M14 7 L17 10";
const BIN = "M4 7 H20 M9 7 V4 H15 V7 M6 7 L7 20 H17 L18 7";
const PRIORITY = { LOW: ["low", "Low priority"], MEDIUM: ["medium", "Medium priority"], HIGH: ["high", "High priority"] } as const;
const MILESTONE: Record<Milestone, { title: string; text: string; fill: string; icon: string }> = {
  ROOTS: { title: "7 days deep. Roots reached!", text: "Rooted badge unlocked. Wumbo did a tiny happy wiggle.", fill: "#3FA45B", icon: "M12 21 V11 M12 12 C12 8 9.5 6 5 6 C5 10 7.5 12 12 12 Z M12 10 C12 6 14.5 4 19 4 C19 8 16.5 10 12 10 Z" },
  FOSSIL: { title: "30 days deep. Fossil layer reached!", text: "New badge unlocked. Wumbo is very impressed (and sleepy).", fill: "#C98B5A", icon: "M7 15 C5 13 5 9 8 8 C9 5 13 4 15 6 C18 6 20 9 18 12 C18 15 15 17 12 16 C10 18 8 17 7 15 Z" },
  CRYSTAL: { title: "100 days deep. Crystal cave!", text: "The rarest badge in the burrow. Wumbo brought snacks.", fill: "#8B7CF6", icon: "M7 4 H17 L21 9 L12 21 L3 9 Z M3 9 H21" },
};

export function HabitDetailPage({ id }: { id: string }) {
  const { data: habit, error, isPending } = useHabit(id);

  if (isPending) return <div className={styles.state} role="status"><Wumbo pose="digging" size={120} decorative /></div>;
  if (error || !habit) {
    return (
      <EmptyState pose="lost" title="This habit wandered off" action={<Button variant="secondary" href="/habits">Back to habits</Button>}>
        {error?.message}
      </EmptyState>
    );
  }
  return <Detail habit={habit} />;
}

function Detail({ habit }: { habit: HabitDetail }) {
  const user = useCurrentUser();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [milestone, setMilestone] = useState<Milestone | null>(null);
  const remove = useDeleteHabit();
  const checkIn = useCheckIn((result) => setMilestone(result.milestone));
  const category = CATEGORY[habit.category];
  const [priorityTone, priorityLabel] = PRIORITY[habit.priority];

  const canTend = isDue(habit, habit.today);
  const todayTitle = habit.doneToday
    ? "Tended. Nice digging."
    : habit.status !== "ACTIVE"
      ? "Paused. Resume it whenever you're ready."
      : !canTend
        ? "Rest day. Nothing to tend today."
        : habit.dueTime ? `Not tended yet. Due at ${formatTime(habit.dueTime)}.` : "Not tended yet.";
  const rate = habit.last30.due ? `${Math.round((habit.last30.done / habit.last30.due) * 100)}%` : "—";

  const toggle = () => {
    setMilestone(null);
    checkIn.mutate({ habitId: habit.id, date: habit.today, done: !habit.doneToday, habitName: habit.name });
  };
  const deleteHabit = () => remove.mutate(habit.id, { onSuccess: () => router.replace("/habits") });

  return (
    <div className={styles.page}>
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/habits">Habits</Link> / <span aria-current="page">{habit.name}</span>
      </nav>

      <div className={styles.header}>
        <div className={styles.identity}>
          <span className={styles.bigTile} style={{ background: category.tint }}><CategoryIcon category={habit.category} size={32} /></span>
          <div className={styles.titleBlock}>
            <h1 className={styles.title}>{habit.name}</h1>
            <div className={styles.chips}>
              <span className={styles.catChip} style={{ background: category.tint, color: category.text }}>{category.label}</span>
              <Chip>{scheduleLabel(habit)}</Chip>
              <Chip tone={priorityTone}>{priorityLabel}</Chip>
              <Chip tone={habit.visibility === "PUBLIC" ? "public" : "neutral"}>{habit.visibility === "PUBLIC" ? "Public" : "Private"}</Chip>
              {habit.status !== "ACTIVE" && <Chip tone={habit.status === "PAUSED" ? "paused" : "archived"}>{habit.status === "PAUSED" ? "Paused" : "Archived"}</Chip>}
            </div>
          </div>
        </div>
        <div className={styles.actions}>
          <Button variant="secondary" size="sm" href={`/habits/${habit.id}/edit`}><Icon path={PENCIL} size={16} strokeWidth={2.2} />Edit</Button>
          <Button variant="danger" size="sm" onClick={() => setConfirming(true)} aria-expanded={confirming}>
            <Icon path={BIN} size={16} strokeWidth={2.2} />Delete
          </Button>
        </div>
      </div>

      {confirming && (
        <div role="alertdialog" aria-label="Confirm delete" className={styles.confirm}>
          <span>
            <b>Delete {habit.name}?</b> This removes {plural(habit.totalTended, "day")} of history
            {habit.attachmentCount > 0 && ` and ${plural(habit.attachmentCount, "file")}`}. It can&apos;t be undone.
          </span>
          <div className={styles.confirmActions}>
            <Button variant="secondary" size="sm" onClick={() => setConfirming(false)} autoFocus>Keep it</Button>
            <button type="button" className={styles.deleteButton} onClick={deleteHabit} disabled={remove.isPending}>
              {remove.isPending ? "Deleting…" : "Delete habit"}
            </button>
          </div>
          {remove.error && <p role="alert" className={styles.fileError}>{remove.error.message}</p>}
        </div>
      )}

      <div className={styles.grid}>
        <StreakDepth streak={habit.streak} best={habit.bestStreak} />

        <section aria-label="Today" className={`${styles.card} ${styles.s2} ${styles.today}`} data-done={habit.doneToday || undefined}>
          <div className={styles.todayHead}>
            <div className={styles.todayText}>
              <span className={styles.muted}>Today · {longDate(habit.today).replace(",", "")}</span>
              <span className={styles.todayTitle}>{todayTitle}</span>
            </div>
            <button type="button" className={styles.tend} aria-pressed={habit.doneToday} onClick={toggle} disabled={!canTend && !habit.doneToday}>
              <span className={styles.tendDot}><Icon name="check" size={18} strokeWidth={3} /></span>
              {habit.doneToday ? "Tended today" : "Tend today"}
            </button>
          </div>
          {milestone && habit.doneToday && (
            <div role="status" className={styles.milestone}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill={MILESTONE[milestone].fill} stroke="#FFFFFF" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
                <path d={MILESTONE[milestone].icon} />
              </svg>
              <div><b>{MILESTONE[milestone].title}</b><span>{MILESTONE[milestone].text}</span></div>
            </div>
          )}
          {checkIn.isError && <p role="alert" className={styles.fileError}>{checkIn.error.message}</p>}
          <div className={styles.notes}>
            <PinnedNote pin="green" tilt={-1.5} label="Last 30 days" value={rate} />
            <PinnedNote pin="yellow" tilt={1.2} label="Total tended" value={habit.totalTended} />
            <PinnedNote pin="coral" tilt={-0.8} label="Planted" value={shortDate(habit.startDate)} />
          </div>
        </section>

        <MonthCalendar habitId={habit.id} category={habit.category} today={habit.today} />
        <AttachmentsCard habitId={habit.id} today={habit.today} timeZone={user.timezone} />

        <section aria-label="Notes and reminders" className={styles.card}>
          <h2 className={styles.cardTitle}>Notes</h2>
          <p className={styles.description}>{habit.description || "No notes yet. Add some rules for future you with Edit."}</p>
          <div className={styles.reminders}>
            <div className={styles.remindersTitle}>Email reminders</div>
            <div className={styles.reminder}><span>1 day before due</span><OnOff on={habit.remindDayBefore} /></div>
            <div className={styles.reminder}><span>In daily summary</span><OnOff on={habit.inDailySummary} /></div>
            <Link href="/settings" className={styles.manage}>Manage in Settings</Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function OnOff({ on }: { on: boolean }) {
  return <span className={on ? styles.on : styles.off}>{on ? "On" : "Off"}</span>;
}
