"use client";

import { useState } from "react";
import { useCurrentUser, useLogout } from "@/application/auth/hooks";
import type { Category } from "@/domain/entities";
import { CategoryIcon } from "@/presentation/components/illustrations/CategoryIcon";
import { Wumbo } from "@/presentation/components/illustrations/Wumbo";
import { WumboHead } from "@/presentation/components/illustrations/WumboHead";
import { Button } from "@/presentation/components/ui/Button";
import { Card, CardTitle } from "@/presentation/components/ui/Card";
import { Chip, PriorityChip, StatusChip } from "@/presentation/components/ui/Chip";
import { Field, fieldAria, Input } from "@/presentation/components/ui/Field";
import { Pagination } from "@/presentation/components/ui/Pagination";
import { CategoryPills } from "@/presentation/components/ui/Pill";
import { PinnedNote } from "@/presentation/components/ui/PinnedNote";
import { SearchInput } from "@/presentation/components/ui/SearchInput";
import { Segmented } from "@/presentation/components/ui/Segmented";
import { SpeechBubble } from "@/presentation/components/ui/SpeechBubble";
import { Switch } from "@/presentation/components/ui/Switch";
import styles from "./page.module.css";

// Temporary preview of the shared UI. The Today dashboard replaces this page in step 8.
export default function Home() {
  const [category, setCategory] = useState<Category | null>(null);
  const [status, setStatus] = useState("ALL");
  const [on, setOn] = useState(true);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const user = useCurrentUser();
  const logout = useLogout();

  return (
    <div className={styles.grid}>
      <Card tone="green" radius="tile" className={styles.hero}>
        <div className={styles.row}>
          <h1 className={styles.title}>Morning, {user.name.split(" ")[0]}.</h1>
          {/* Temporary until Settings (step 12) has the real Log out button. */}
          <Button variant="secondary" size="sm" onClick={() => logout.mutate()}>Log out</Button>
        </div>
        <div className={styles.row}>
          <WumboHead mood="sleepy" size={96} />
          <WumboHead mood="happy" size={96} />
          <WumboHead mood="joy" size={96} />
          <SpeechBubble>3 down, 3 to go. Nice digging!</SpeechBubble>
        </div>
      </Card>

      <Card>
        <CardTitle>Buttons & chips</CardTitle>
        <div className={styles.row}>
          <Button>Plant habit</Button>
          <Button variant="secondary" size="sm">View</Button>
          <Button variant="danger" size="sm">Delete habit</Button>
        </div>
        <div className={styles.row}>
          <PriorityChip priority="LOW" />
          <PriorityChip priority="MEDIUM" />
          <PriorityChip priority="HIGH" />
          <StatusChip status="ACTIVE" />
          <StatusChip status="PAUSED" />
          <StatusChip status="ARCHIVED" />
          <Chip tone="public">Public</Chip>
          <Chip tone="streak">12d</Chip>
        </div>
      </Card>

      <Card>
        <CardTitle>Filters</CardTitle>
        <div className={styles.row}>
          <SearchInput id="demo-search" label="Search habits" placeholder="Search by name" value={query} onChange={setQuery} />
          <Segmented label="Status" value={status} onChange={setStatus}
            options={[{ value: "ALL", label: "All" }, { value: "ACTIVE", label: "Active" }, { value: "PAUSED", label: "Paused" }]} />
        </div>
        <CategoryPills value={category} onChange={setCategory} />
        <div className={styles.row}>
          <span id="demo-switch">Daily summary</span>
          <Switch checked={on} onChange={setOn} labelledBy="demo-switch" />
        </div>
        <Pagination page={page} limit={5} total={11} onPage={setPage} />
      </Card>

      <Card>
        <CardTitle>Form field</CardTitle>
        <Field id="demo-email" label="Email" error="That email looks off. Check for a typo.">
          <Input type="email" defaultValue="rafi@student" {...fieldAria("demo-email", "x")} />
        </Field>
        <div className={styles.row}>
          {(["HEALTH", "MIND", "LEARNING", "FITNESS", "CUSTOM"] as const).map((c) => <CategoryIcon key={c} category={c} tile={44} size={22} />)}
        </div>
      </Card>

      <div className={styles.notes}>
        <PinnedNote pin="green" tilt={-1.5} label="Times tended" value="23" sub="this week" />
        <PinnedNote pin="blue" tilt={1.2} label="Completion rate" value="80%" sub="23 of 29 due" />
        <PinnedNote pin="coral" tilt={-0.8} label="Deepest active dig" value="29 days" sub="Read 10 pages · Roots" />
        <PinnedNote pin="yellow" tilt={1.8} label="Active habits" value="10" sub="6 of 6 tended this week" />
      </div>

      <Card className={styles.poses}>
        {(["peeking", "saying-hi", "digging", "celebrating", "holding-gem", "worried", "asleep", "reading-map", "lost", "bonked"] as const).map((p) => (
          <Wumbo key={p} pose={p} size={96} />
        ))}
      </Card>
    </div>
  );
}
