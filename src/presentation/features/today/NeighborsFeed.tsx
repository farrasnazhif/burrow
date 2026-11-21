"use client";

import Link from "next/link";
import { useCheer, useFeed } from "@/application/social/hooks";
import { Avatar } from "@/presentation/components/ui/Avatar";
import { Button } from "@/presentation/components/ui/Button";
import { Icon } from "@/presentation/components/ui/Icon";
import { timeAgo } from "@/presentation/lib/format";
import styles from "./Today.module.css";

const HEART = "M12 20 C12 20 4 15 4 9.5 C4 7 6 5 8.5 5 C10 5 11.3 5.8 12 7 C12.7 5.8 14 5 15.5 5 C18 5 20 7 20 9.5 C20 15 12 20 12 20 Z";

export function NeighborsFeed() {
  const feed = useFeed();
  const cheer = useCheer();

  return (
    <section aria-label="Neighbors" className={`${styles.tile} ${styles.neighbors} ${styles.s2}`}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>Neighbors</h2>
        <Link href="/neighbors" className={styles.browse}>Browse burrows</Link>
      </div>
      {feed.data?.length === 0 && (
        <div className={styles.feedEmpty}>
          <p>Follow a few neighbors and their wins show up here.</p>
          <Button variant="secondary" size="sm" href="/neighbors">Find neighbors</Button>
        </div>
      )}
      {feed.isError && <p className={styles.feedEmpty}>The neighbors are quiet right now. Try again later.</p>}
      <ul className={styles.rows}>
        {feed.data?.map((item) => {
          const first = item.user.name.split(" ")[0];
          return (
            <li key={item.id} className={styles.feedItem}>
              <Link href={`/u/${item.user.username}`} aria-label={`${item.user.name}'s burrow`} className={styles.feedAvatar}>
                <Avatar name={item.user.name} seed={item.user.username} src={item.user.avatarUrl} size={36} />
              </Link>
              <div className={styles.feedText}>
                <span><b>{first}</b> {item.text}</span>
                <span className={styles.feedWhen}>{timeAgo(item.at)}</span>
              </div>
              {item.habit && (
                <button type="button" className={styles.cheer} aria-pressed={item.habit.cheered}
                  aria-label={item.habit.cheered ? `Remove cheer for ${first}` : `Cheer for ${first}`}
                  onClick={() => cheer.mutate({ habitId: item.habit!.id, on: !item.habit!.cheered })}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill={item.habit.cheered ? "currentColor" : "none"} stroke="currentColor"
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={HEART} /></svg>
                  {item.habit.cheers}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
