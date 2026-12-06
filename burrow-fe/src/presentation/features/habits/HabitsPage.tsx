"use client";

import Link from "next/link";
import { useState } from "react";
import { useHabitList } from "@/application/habits/hooks";
import type { Category, HabitStatus } from "@/domain/entities";
import type { HabitListParams } from "@/infrastructure/api/habits.api";
import { CATEGORY } from "@/presentation/categories";
import { CategoryIcon } from "@/presentation/components/illustrations/CategoryIcon";
import { Button } from "@/presentation/components/ui/Button";
import { Card } from "@/presentation/components/ui/Card";
import { PriorityChip, StatusChip } from "@/presentation/components/ui/Chip";
import { EmptyState } from "@/presentation/components/ui/EmptyState";
import { Select } from "@/presentation/components/ui/Field";
import { Icon } from "@/presentation/components/ui/Icon";
import { Pagination } from "@/presentation/components/ui/Pagination";
import { CategoryPills } from "@/presentation/components/ui/Pill";
import { SearchInput } from "@/presentation/components/ui/SearchInput";
import { Segmented } from "@/presentation/components/ui/Segmented";
import { plural, scheduleLabel, streakLabel } from "@/presentation/lib/format";
import { useDebounced } from "@/presentation/lib/useDebounced";
import styles from "./HabitsPage.module.css";

const PER_PAGE = 5;
type Sort = NonNullable<HabitListParams["sort"]>;
const STATUS_OPTIONS = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "PAUSED", label: "Paused" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

export function HabitsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | null>(null);
  const [status, setStatus] = useState<HabitStatus | "ALL">("ALL");
  const [sort, setSort] = useState<Sort>("streak");
  const [page, setPage] = useState(1);
  const q = useDebounced(query);

  const { data, isPending, isError, refetch } = useHabitList({
    q, category, status: status === "ALL" ? null : status, sort, page, limit: PER_PAGE,
  });

  // Any filter change starts again at page 1.
  const filter = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };
  const clearFilters = () => {
    setQuery("");
    setCategory(null);
    setStatus("ALL");
    setPage(1);
  };

  const counts = data?.counts;
  const total = counts ? counts.ACTIVE + counts.PAUSED + counts.ARCHIVED : 0;

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>Your habits</h1>
        <p className={styles.summary}>
          {counts ? `${plural(total, "habit")} · ${counts.ACTIVE} active · ${counts.PAUSED} paused · ${counts.ARCHIVED} archived` : " "}
        </p>
      </div>

      <Card aria-label="Search and filters" className={styles.filters}>
        <div className={styles.filterRow}>
          <SearchInput id="hsearch" label="Search habits" placeholder="Search by name" value={query} onChange={filter(setQuery)} />
          <Segmented label="Status" options={[...STATUS_OPTIONS]} value={status} onChange={filter(setStatus)} />
          <div className={styles.sort}>
            <label htmlFor="hsort" className={styles.sortLabel}>Sort by</label>
            <Select id="hsort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={styles.sortSelect}>
              <option value="streak">Longest streak</option>
              <option value="name">Name A–Z</option>
              <option value="newest">Newest first</option>
            </Select>
          </div>
        </div>
        <CategoryPills value={category} onChange={filter(setCategory)} />
      </Card>

      <Card aria-label="Habit list" className={styles.list} aria-busy={isPending}>
        <div className={`${styles.row} ${styles.header}`} aria-hidden="true">
          <span>Habit</span>
          <span className={styles.wide}>Priority</span>
          <span className={styles.wide}>Streak</span>
          <span className={styles.wide}>Visibility</span>
          <span className={styles.wide}>Status</span>
          <span className={styles.actions}>Actions</span>
        </div>

        {isError && (
          <EmptyState pose="bonked" title="Wumbo bonked his head" action={<Button variant="secondary" size="sm" onClick={() => refetch()}>Try again</Button>}>
            The habits didn't load.
          </EmptyState>
        )}

        {data && data.items.length === 0 && (
          <EmptyState title="No habits match" action={<Button variant="secondary" size="sm" onClick={clearFilters}>Clear filters</Button>}>
            Wumbo checked the map twice. Try clearing a filter.
          </EmptyState>
        )}

        <ul className={styles.items}>
          {data?.items.map((h) => (
            <li key={h.id} className={styles.row}>
              <div className={styles.habit}>
                <CategoryIcon category={h.category} tile={44} size={22} />
                <div className={styles.names}>
                  <Link href={`/habits/${h.id}`} className={styles.name}>{h.name}</Link>
                  <span className={styles.meta}>
                    <span style={{ color: CATEGORY[h.category].text, fontWeight: 600 }}>{CATEGORY[h.category].label}</span>
                    {" · "}{scheduleLabel(h)}
                  </span>
                </div>
              </div>
              <span className={styles.wide}><PriorityChip priority={h.priority} /></span>
              <span className={`${styles.wide} ${styles.streak}`}>{streakLabel(h, h.streak)}</span>
              <span className={`${styles.wide} ${styles.visibility}`}>
                <Icon name={h.visibility === "PUBLIC" ? "eye" : "lock"} size={15} />
                {h.visibility === "PUBLIC" ? "Public" : "Private"}
              </span>
              <span className={styles.wide}><StatusChip status={h.status} /></span>
              <div className={styles.actions}>
                <Button variant="secondary" size="sm" href={`/habits/${h.id}`} aria-label={`View ${h.name}`}>View</Button>
                <Button variant="secondary" size="sm" href={`/habits/${h.id}/edit`} aria-label={`Edit ${h.name}`}>Edit</Button>
              </div>
            </li>
          ))}
        </ul>

        {data && data.total > 0 && <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />}
      </Card>
    </div>
  );
}
