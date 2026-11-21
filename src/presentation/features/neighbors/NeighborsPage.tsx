"use client";

import Link from "next/link";
import { useState } from "react";
import { useNeighbors } from "@/application/social/hooks";
import type { Category } from "@/domain/entities";
import type { NeighborParams } from "@/infrastructure/api/social.api";
import { CATEGORY } from "@/presentation/categories";
import { Avatar } from "@/presentation/components/ui/Avatar";
import { Button } from "@/presentation/components/ui/Button";
import { Card } from "@/presentation/components/ui/Card";
import { EmptyState } from "@/presentation/components/ui/EmptyState";
import { Select } from "@/presentation/components/ui/Field";
import { Icon } from "@/presentation/components/ui/Icon";
import { Pagination } from "@/presentation/components/ui/Pagination";
import { CategoryPills } from "@/presentation/components/ui/Pill";
import { SearchInput } from "@/presentation/components/ui/SearchInput";
import { Segmented } from "@/presentation/components/ui/Segmented";
import { useDebounced } from "@/presentation/lib/useDebounced";
import { FollowButton } from "./FollowButton";
import styles from "./Neighbors.module.css";

const PER_PAGE = 6;
type Sort = NonNullable<NeighborParams["sort"]>;

export function NeighborsPage() {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"ALL" | "FOLLOWING">("ALL");
  const [interest, setInterest] = useState<Category | null>(null);
  const [sort, setSort] = useState<Sort>("deep");
  const [page, setPage] = useState(1);
  const q = useDebounced(query);
  const { data, isError, refetch } = useNeighbors({ q, following: tab === "FOLLOWING", interest, sort, page, limit: PER_PAGE });

  const filter = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>Neighbors</h1>
        <p className={styles.lead}>Peek into other burrows. You can cheer and follow, but only they can tend their habits.</p>
      </div>

      <Card aria-label="Search neighbors" className={styles.filters}>
        <div className={styles.filterRow}>
          <SearchInput id="nsearch" label="Search neighbors" placeholder="Search by name or @username" value={query} onChange={filter(setQuery)} />
          <Segmented label="Show" value={tab} onChange={filter(setTab)} options={[{ value: "ALL", label: "Everyone" }, { value: "FOLLOWING", label: "Following" }]} />
          <div className={styles.sort}>
            <label htmlFor="nsort" className={styles.sortLabel}>Sort by</label>
            <Select id="nsort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={styles.sortSelect}>
              <option value="deep">Deepest dig</option>
              <option value="active">Most habits</option>
              <option value="name">Name A–Z</option>
            </Select>
          </div>
        </div>
        <CategoryPills value={interest} onChange={filter(setInterest)} allLabel="Any interest" label="Interested in" />
      </Card>

      {isError && (
        <EmptyState pose="bonked" title="The neighborhood didn't load" action={<Button variant="secondary" size="sm" onClick={() => refetch()}>Try again</Button>} />
      )}
      {data?.items.length === 0 && (
        <Card>
          <EmptyState title="No neighbors found">
            {tab === "FOLLOWING" && !q ? "You aren't following anyone yet. Find a burrow you like under Everyone." : "Nobody by that name lives nearby. Try another search."}
          </EmptyState>
        </Card>
      )}

      <ul className={styles.grid}>
        {data?.items.map((n) => (
          <li key={n.username} className={styles.person}>
            <div className={styles.personHead}>
              <Avatar name={n.name} seed={n.username} src={n.avatarUrl} size={56} />
              <div className={styles.personName}>
                <Link href={`/u/${n.username}`} className={styles.name}>{n.name}</Link>
                <span className={styles.handle}>@{n.username}{n.city && ` · ${n.city}`}</span>
              </div>
            </div>
            <p className={styles.bio}>{n.bio}</p>
            <div className={styles.interests}>
              {n.interests.map((c) => (
                <span key={c} className={styles.interest} style={{ background: CATEGORY[c].tint, color: CATEGORY[c].text }}>
                  <Icon path={CATEGORY[c].icon} size={13} strokeWidth={2.2} />{CATEGORY[c].label}
                </span>
              ))}
            </div>
            <dl className={styles.stats}>
              <div><dt>habits</dt><dd>{n.habitCount}</dd></div>
              <div><dt>deepest dig</dt><dd>{n.deepestDig}d</dd></div>
              <div><dt>followers</dt><dd>{n.followers}</dd></div>
            </dl>
            <div className={styles.cardActions}>
              <Button variant="secondary" size="sm" href={`/u/${n.username}`} className={styles.grow}>Visit burrow</Button>
              <FollowButton username={n.username} name={n.name} following={n.following} block />
            </div>
          </li>
        ))}
      </ul>

      {data && data.total > 0 && <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} noun="neighbors" />}
    </div>
  );
}
