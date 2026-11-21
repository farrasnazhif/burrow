"use client";

import { useCallback, useState } from "react";
import { useCurrentUser } from "@/application/auth/hooks";
import { useCheckIn, useToday } from "@/application/today/hooks";
import { summarize, wumboTip } from "@/application/today/today";
import { Wumbo } from "@/presentation/components/illustrations/Wumbo";
import { Button } from "@/presentation/components/ui/Button";
import { Toast } from "@/presentation/components/ui/Toast";
import { partOfDay } from "@/presentation/lib/format";
import { Garden } from "./Garden";
import { GreetingCard } from "./GreetingCard";
import { NeighborsFeed } from "./NeighborsFeed";
import { DeepestDig } from "./StreakTrack";
import { TodayHabits } from "./TodayHabits";
import { PersonalBest, ThisWeek } from "./WeekCards";
import styles from "./Today.module.css";

const MILESTONE_COPY = {
  ROOTS: { days: 7, place: "grew roots" },
  FOSSIL: { days: 30, place: "reached the fossil layer" },
  CRYSTAL: { days: 100, place: "reached the crystal cave" },
} as const;

export function TodayPage() {
  const user = useCurrentUser();
  const today = useToday();
  const [toast, setToast] = useState<{ title: string; text: string } | null>(null);
  const checkIn = useCheckIn((result, habitName) => {
    const copy = MILESTONE_COPY[result.milestone!];
    setToast({ title: `${copy.days} days deep!`, text: `${habitName} ${copy.place}.` });
  });
  const hideToast = useCallback(() => setToast(null), []);

  if (today.isError) {
    return (
      <div className={styles.state}>
        <Wumbo pose="bonked" size={120} decorative />
        <p>Today&apos;s burrow didn&apos;t load.</p>
        <Button variant="secondary" onClick={() => today.refetch()}>Try again</Button>
      </div>
    );
  }
  if (!today.data) {
    return <div className={styles.state} role="status"><Wumbo pose="digging" size={120} decorative /></div>;
  }

  const data = today.data;
  const s = summarize(data);
  return (
    <>
      <div className={styles.bento}>
        <GreetingCard date={data.date} greeting={partOfDay(user.timezone)} firstName={user.name.split(" ")[0]}
          doneCount={s.doneCount} total={s.total} message={s.message} allDone={s.allDone} tip={wumboTip(data)} />
        <section aria-label="Streak and milestones" className={`${styles.tile} ${styles.card} ${styles.s2}`}>
          {s.deepest ? (
            <DeepestDig name={s.deepest.name} streak={s.deepest.streak} />
          ) : (
            <p className={styles.kicker}>Tend a habit today and Wumbo starts digging.</p>
          )}
        </section>
        <ThisWeek percent={s.weekPercent} days={s.days} />
        <PersonalBest best={s.personalBest} />
        <TodayHabits
          habits={s.due}
          onToggle={(h) => checkIn.mutate({ habitId: h.id, date: data.date, done: !h.doneToday, habitName: h.name })}
        />
        <Garden date={data.date} habits={data.habits} />
        <NeighborsFeed />
      </div>
      {checkIn.isError && (
        <p role="alert" className={styles.error}>That didn&apos;t save: {checkIn.error.message}</p>
      )}
      {toast && <Toast title={toast.title} text={toast.text} onDone={hideToast} />}
    </>
  );
}
