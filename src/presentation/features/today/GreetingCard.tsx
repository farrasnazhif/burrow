import type { Category } from "@/domain/entities";
import { CATEGORY } from "@/presentation/categories";
import { WumboHead } from "@/presentation/components/illustrations/WumboHead";
import { PinnedNote } from "@/presentation/components/ui/PinnedNote";
import { SpeechBubble } from "@/presentation/components/ui/SpeechBubble";
import { longDate } from "@/presentation/lib/format";
import styles from "./Today.module.css";

const RING = 540; // ≈ 2π·86, the ring's circumference

export function GreetingCard({ date, greeting, firstName, doneCount, total, message, allDone, tip }: {
  date: string;
  greeting: string;
  firstName: string;
  doneCount: number;
  total: number;
  message: string;
  allDone: boolean;
  tip: { text: string; category: Category } | null;
}) {
  const offset = total ? Math.round(RING * (1 - doneCount / total)) : RING;
  return (
    <section aria-label="Today's progress" className={`${styles.tile} ${styles.greeting} ${styles.s2} ${styles.r2}`}>
      {tip && (
        <PinnedNote as="aside" pin="coral" tilt={3} className={styles.tip} label={tip.text} sub={`Wumbo's tip · ${CATEGORY[tip.category].label}`} />
      )}
      <div className={styles.hello}>
        <div className={styles.date}>{longDate(date)}</div>
        <h1 className={styles.greet}>{greeting}, {firstName}.</h1>
      </div>
      <div className={styles.progress}>
        <div className={styles.ring}>
          <svg width="220" height="220" viewBox="0 0 200 200" role="img" aria-label={`${doneCount} of ${total} habits tended today`}>
            <circle cx="100" cy="100" r="86" fill="#FFFFFF" fillOpacity="0.6" stroke="#D3EBD8" strokeWidth="16" />
            <circle cx="100" cy="100" r="86" fill="none" stroke="#3FA45B" strokeWidth="16" strokeLinecap="round"
              strokeDasharray={RING} strokeDashoffset={offset} transform="rotate(-90 100 100)" className={styles.ringFill} />
          </svg>
          <span className={styles.ringHead}><WumboHead mood={allDone ? "joy" : "sleepy"} size={128} /></span>
        </div>
        <div className={styles.progressText}>
          <SpeechBubble>{message}</SpeechBubble>
          <div className={styles.count} aria-hidden="true">
            {doneCount}<span> / {total}</span>
          </div>
          <div className={styles.countLabel}>sprouts tended today</div>
        </div>
      </div>
    </section>
  );
}
