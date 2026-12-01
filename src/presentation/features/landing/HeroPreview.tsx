import { GreetingCard } from "@/presentation/features/today/GreetingCard";
import { DeepestDig } from "@/presentation/features/today/StreakTrack";
import { PersonalBest, ThisWeek } from "@/presentation/features/today/WeekCards";
import today from "@/presentation/features/today/Today.module.css";
import styles from "./LandingPage.module.css";

// Sample data so the real dashboard components can be shown on a page without a signed-in user.
const WEEK = [{ due: 6, done: 6 }, { due: 6, done: 5 }, { due: 6, done: 6 }, { due: 5, done: 4 }, { due: 6, done: 6 }, { due: 4, done: 3 }, { due: 6, done: 3 }];

/** The hero's product window: the real Today bento filled with sample data. */
export function HeroPreview() {
  return (
    // The preview is a picture of the app, so screen readers get one description instead of its inner headings.
    <div className={styles.frame} role="img"
      aria-label="The Today page: a progress ring with Wumbo, 3 of 6 habits tended, a 29-day streak and this week's bars.">
      <div className={styles.screen}>
        <div className={styles.frameBody} inert>
          <div className={today.bento}>
            <GreetingCard date="2026-03-02" greeting="Morning" firstName="Rafi" doneCount={3} total={6}
              message="3 down, 3 to go. Nice digging!" allDone={false}
              tip={{ text: "Stack it: stretch right after you brush your teeth.", category: "HEALTH" }} />
            <section className={`${today.tile} ${today.card} ${today.s2}`}>
              <DeepestDig name="Read 10 pages" streak={29} />
            </section>
            <ThisWeek percent={84} days={WEEK} />
            <PersonalBest best={{ days: 41, habitName: "Morning stretch", endedOn: "2026-01-18" }} />
          </div>
        </div>
      </div>
    </div>
  );
}
