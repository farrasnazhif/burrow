"use client";

import { useFollow } from "@/application/social/hooks";
import styles from "./Neighbors.module.css";

/** Follow (blue) / Following (ink). */
export function FollowButton({ username, name, following, label, block }: {
  username: string;
  name: string;
  following: boolean;
  label?: string;
  block?: boolean;
}) {
  const follow = useFollow();
  return (
    <button type="button" className={styles.follow} data-block={block || undefined} aria-pressed={following}
      aria-label={following ? `Unfollow ${name}` : `Follow ${name}`} onClick={() => follow.mutate({ username, on: !following })}>
      {following ? "Following" : (label ?? "Follow")}
    </button>
  );
}
