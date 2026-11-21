"use client";

import Link from "next/link";
import { useCheer, useProfile } from "@/application/social/hooks";
import type { PublicHabit, WeekCell } from "@/infrastructure/api/schemas";
import { CATEGORY } from "@/presentation/categories";
import { Wumbo } from "@/presentation/components/illustrations/Wumbo";
import { WumboHead } from "@/presentation/components/illustrations/WumboHead";
import { Avatar } from "@/presentation/components/ui/Avatar";
import { Button } from "@/presentation/components/ui/Button";
import { EmptyState } from "@/presentation/components/ui/EmptyState";
import { Icon } from "@/presentation/components/ui/Icon";
import { scheduleLabel, timeAgo } from "@/presentation/lib/format";
import { FollowButton } from "./FollowButton";
import styles from "./Neighbors.module.css";

const HEART = "M12 20 C12 20 4 15 4 9.5 C4 7 6 5 8.5 5 C10 5 11.3 5.8 12 7 C12.7 5.8 14 5 15.5 5 C18 5 20 7 20 9.5 C20 15 12 20 12 20 Z";
const DIG = "M12 4 V14 M8 10 L12 14 L16 10 M4 18 H20 M7 21 H17";

function dotStyle(cell: WeekCell, fill: string): React.CSSProperties {
  if (cell === "DONE") return { background: fill };
  if (cell === "MISSED") return { background: "#EDE6DA" };
  if (cell === "TODAY") return { border: `1.5px dashed ${fill}` };
  return { border: "1px dashed #D9D0C1" };
}

export function ProfilePage({ username }: { username: string }) {
  const { data: p, error, isPending } = useProfile(username);
  const cheer = useCheer();

  if (isPending) return <div className={styles.state} role="status"><Wumbo pose="digging" size={120} decorative /></div>;
  if (error || !p) {
    return <EmptyState pose="lost" title="No burrow here" action={<Button variant="secondary" href="/neighbors">Back to neighbors</Button>}>{error?.message}</EmptyState>;
  }

  const first = p.name.split(" ")[0];
  const joined = new Date(p.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div className={styles.page}>
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/neighbors">Neighbors</Link> / <span aria-current="page">{p.name}</span>
      </nav>

      <section aria-label="Profile" className={styles.profile}>
        <div className={styles.banner} aria-hidden="true" />
        <div className={styles.profileTop}>
          <div className={styles.who}>
            <span className={styles.bigAvatar}><Avatar name={p.name} seed={p.username} src={p.avatarUrl} size={94} /></span>
            <div>
              <h1 className={styles.profileName}>{p.name}</h1>
              <span className={styles.handle}>@{p.username}{p.city && ` · ${p.city}`} · Joined {joined}</span>
            </div>
          </div>
          <div className={styles.profileActions}>
            {p.isMe ? (
              <Button variant="secondary" href="/settings">Edit your profile</Button>
            ) : (
              <>
                <span className={styles.visiting}><Icon name="eye" size={15} />Visiting · read-only</span>
                <FollowButton username={p.username} name={p.name} following={p.following} label={`Follow ${first}`} />
              </>
            )}
          </div>
        </div>
        <dl className={styles.profileStats}>
          <div><dt>deepest dig</dt><dd>{p.deepestDig} days</dd></div>
          <div><dt>tended this month</dt><dd>{p.tendedThisMonth}</dd></div>
          <div><dt>followers</dt><dd>{p.followers}</dd></div>
        </dl>
        {p.bio && <p className={styles.profileBio}>{p.bio}</p>}
      </section>

      <div className={styles.columns}>
        <section aria-label={`${first}'s public habits`} className={`${styles.card} ${styles.habitsCard}`}>
          <div className={styles.cardHead}>
            <h2 className={styles.cardTitle}>{p.isMe ? "Your public habits" : `${first}'s habits`}</h2>
            {!p.isMe && <span className={styles.muted}>You can cheer. Only {first} can tend them.</span>}
          </div>
          {p.habits.length === 0 && <p className={styles.muted}>No public habits yet.</p>}
          <ul className={styles.habitList}>
            {p.habits.map((h) => (
              <HabitRow key={h.id} habit={h} owner={first} canCheer={!p.isMe && p.allowCheers}
                onCheer={() => cheer.mutate({ habitId: h.id, on: !h.cheered })} />
            ))}
          </ul>
          {!p.isMe && !p.allowCheers && <p className={styles.muted}>{first} has cheers turned off.</p>}
        </section>

        <aside className={styles.side}>
          <section aria-label="Recent wins" className={`${styles.card} ${styles.wins}`}>
            <h2 className={styles.cardTitle}>Recent wins</h2>
            {p.wins.length === 0 ? (
              <p className={styles.muted}>No wins yet. Every burrow starts with one scoop.</p>
            ) : (
              <ol className={styles.timeline}>
                {p.wins.map((w) => (
                  <li key={w.id}>
                    <span className={styles.timelineDot} style={{ background: w.habit ? CATEGORY[w.habit.category].fill : "var(--mind)" }} />
                    <div className={styles.winText}>{w.text.charAt(0).toUpperCase() + w.text.slice(1)}</div>
                    <div className={styles.winWhen}>{w.habit ? `${w.habit.name} · ` : ""}{timeAgo(w.at)}</div>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <section aria-label="Wumbo says" className={`${styles.card} ${styles.wumboSays}`}>
            <WumboHead mood="happy" size={64} />
            <p className="hand">A cheer costs nothing and makes someone&apos;s whole day. Go on.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function HabitRow({ habit: h, owner, canCheer, onCheer }: { habit: PublicHabit; owner: string; canCheer: boolean; onCheer: () => void }) {
  const meta = CATEGORY[h.category];
  const done = h.week.filter((c) => c === "DONE").length;
  return (
    <li className={styles.habitRow}>
      <span className={styles.statusDot} title={`Only ${owner} can tend this`}
        style={h.doneToday ? { background: meta.fill, borderColor: meta.text, color: "#fff" } : undefined}>
        <Icon name={h.doneToday ? "check" : "lock"} size={18} strokeWidth={2.4} />
      </span>
      <div className={styles.habitText}>
        <span className={styles.habitName}>{h.name}</span>
        <span className={styles.habitMeta}>
          <span style={{ color: meta.text, fontWeight: 600 }}>{meta.label}</span> · {scheduleLabel(h)} · {h.doneToday ? "tended today" : "not yet today"}
        </span>
      </div>
      <div className={styles.weekDots} role="img" aria-label={`${done} days tended this week`}>
        {h.week.map((c, i) => <span key={i} style={dotStyle(c, meta.fill)} />)}
      </div>
      <span className={styles.streak}><Icon path={DIG} size={13} strokeWidth={2.6} />{h.streak}d</span>
      {canCheer && (
        <button type="button" className={styles.cheer} aria-pressed={h.cheered} onClick={onCheer}
          aria-label={h.cheered ? `Remove cheer on ${h.name}` : `Cheer ${owner} on ${h.name}`}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill={h.cheered ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={HEART} /></svg>
          {h.cheers}
        </button>
      )}
    </li>
  );
}
