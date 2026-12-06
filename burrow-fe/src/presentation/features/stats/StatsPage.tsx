"use client";

import Link from "next/link";
import { useState } from "react";
import { useHeatmap, useLeaderboard, useStatsCategories, useStatsSeries, useStatsSummary } from "@/application/stats/hooks";
import { heatLevel, percent, wumboNoticed } from "@/application/stats/insights";
import type { Category } from "@/domain/entities";
import { LAYERS } from "@/domain/streak";
import type { StatsRange } from "@/infrastructure/api/schemas";
import { CATEGORY } from "@/presentation/categories";
import { WumboHead } from "@/presentation/components/illustrations/WumboHead";
import { Icon } from "@/presentation/components/ui/Icon";
import { PinnedNote } from "@/presentation/components/ui/PinnedNote";
import { Segmented } from "@/presentation/components/ui/Segmented";
import { monthName, plural } from "@/presentation/lib/format";
import styles from "./Stats.module.css";

// Deeper chart steps from the design system (pass the colorblind check; always shown with a label).
const CHART: Record<Category, string> = { HEALTH: "#E8603C", FITNESS: "#2F9E50", MIND: "#7C6CF0", LEARNING: "#C98A12", CUSTOM: "#9C5A24" };
const CHART_ORDER: Category[] = ["HEALTH", "FITNESS", "MIND", "LEARNING", "CUSTOM"];
const SHADES = ["#EDE6DA", "#C6E7CE", "#86CB97", "#3FA45B", "#1F6B35"];
const RANGES = [{ value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "year", label: "Year" }] as const;

const fmt = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${date.length === 7 ? `${date}-01` : date}T12:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });

export function StatsPage() {
  const [range, setRange] = useState<StatsRange>("month");
  const summary = useStatsSummary(range);
  const s = summary.data;

  const rangeLabel = !s ? "" : range === "week" ? "This week so far" : range === "month" ? `${monthName(s.to)} so far` : "The last 12 months";
  const layerName = s?.deepest ? LAYERS.find((l) => l.layer === s.deepest!.layer)!.name : "";
  const habitsSub = !s ? "" : range === "week"
    ? `${s.habits.tendedInRange} of ${s.habits.active} tended this week`
    : range === "month"
      ? `${s.habits.paused} paused, ${s.habits.archived} archived`
      : `${s.habits.active + s.habits.paused + s.habits.archived} planted all-time`;

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>Stats</h1>
          <p className={styles.lead}>How deep your burrow has grown.{rangeLabel && ` ${rangeLabel}.`}</p>
        </div>
        <Segmented label="Time range" options={[...RANGES]} value={range} onChange={setRange} />
      </div>

      <section aria-label="Summary" className={styles.kpis} aria-busy={!s}>
        <PinnedNote pin="green" tilt={-1.5} label="Times tended" value={s?.tended ?? "…"} sub={range === "year" ? "last 12 months" : `this ${range}`} />
        <PinnedNote pin="blue" tilt={1.2} label="Completion rate" value={s ? `${percent(s.done, s.due)}%` : "…"} sub={s && `${s.done} of ${s.due} due`} />
        <PinnedNote pin="coral" tilt={-0.8} label="Deepest active dig" value={s?.deepest ? plural(s.deepest.streak, "day") : "—"}
          sub={s?.deepest ? `${s.deepest.habitName} · ${layerName}` : "Tend a habit to start digging"} />
        <PinnedNote pin="yellow" tilt={1.8} label="Active habits" value={s?.habits.active ?? "…"} sub={habitsSub} />
      </section>

      <div className={styles.g2}>
        <CompletionChart range={range} />
        <CategoryBars range={range} />
      </div>
      <Heatmap />
      <div className={styles.g2}>
        <Leaderboard />
        <Noticed weekdays={s?.weekdays} />
      </div>
    </div>
  );
}

function CompletionChart({ range }: { range: StatsRange }) {
  const { data } = useStatsSeries(range);
  const [hover, setHover] = useState<number | null>(null);
  const points = data?.points ?? [];
  const label = (key: string, i: number) =>
    range === "year" ? fmt(key, { month: "short" }) : range === "week" ? fmt(key, { weekday: "short" }) : i === 0 || (i + 1) % 5 === 0 ? String(i + 1) : "";
  const full = (key: string) =>
    range === "year" ? fmt(key, { month: "short", year: "numeric" }) : `${fmt(key, { weekday: "short", day: "numeric", month: "short" })}${key === data?.today ? " (so far)" : ""}`;
  const rated = points.filter((p) => p.due > 0);
  const average = rated.length ? Math.round(rated.reduce((n, p) => n + percent(p.done, p.due), 0) / rated.length) : 0;
  const hovered = hover !== null ? points[hover] : null;

  return (
    <section aria-label="Completion over time" className={styles.card}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>{range === "year" ? "Monthly completion" : "Daily completion"}</h2>
        <span className={styles.muted} aria-live="polite">
          {hovered ? `${full(hovered.key)}: ${percent(hovered.done, hovered.due)}%` : `Average ${average}% · hover a bar for details`}
        </span>
      </div>
      <div className={styles.chart}>
        <div className={styles.grid} aria-hidden="true">
          <div><span>100%</span><i /></div>
          <div><span>50%</span><i className={styles.dashed} /></div>
          <div><span>0%</span><i className={styles.base} /></div>
        </div>
        <div role="list" aria-label={`Completion by ${range === "year" ? "month" : "day"}`} className={styles.bars}>
          {points.map((p, i) => {
            const rate = percent(p.done, p.due);
            return (
              <div key={p.key} role="listitem" tabIndex={0} className={styles.bar}
                aria-label={`${full(p.key)}: ${p.due ? `${rate}% of habits tended` : "nothing was due"}`}
                onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onMouseLeave={() => setHover(null)} onBlur={() => setHover(null)}>
                <div className={styles.barTrack}>
                  <div className={styles.fill} data-empty={!p.due || undefined} data-hover={hover === i || undefined} style={{ height: `${Math.max(rate, 1)}%` }} />
                </div>
                <span className={styles.barLabel} data-hover={hover === i || undefined}>{label(p.key, i)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CategoryBars({ range }: { range: StatsRange }) {
  const { data } = useStatsCategories(range);
  const max = Math.max(1, ...(data ?? []).map((c) => c.tended));
  return (
    <section aria-label="Tended by category" className={styles.card}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>By category</h2>
        <span className={styles.muted}>times tended</span>
      </div>
      <ul className={styles.catList}>
        {CHART_ORDER.map((c) => {
          const tended = data?.find((d) => d.category === c)?.tended ?? 0;
          return (
            <li key={c}>
              <div className={styles.catRow}>
                <span className={styles.catName}><span style={{ color: CATEGORY[c].text, display: "inline-flex" }}><Icon path={CATEGORY[c].icon} size={16} strokeWidth={2.2} /></span>{CATEGORY[c].label}</span>
                <b>{tended}</b>
              </div>
              <div className={styles.catTrack}><div style={{ width: `${Math.round((tended / max) * 100)}%`, background: CHART[c] }} /></div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Heatmap() {
  const { data } = useHeatmap();
  const max = Math.max(0, ...(data?.days ?? []).map((d) => d.count));
  const busy = data?.days.filter((d) => d.count > 0).length ?? 0;
  return (
    <section aria-label="Last 26 weeks" className={styles.card}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>Your burrow, last 26 weeks</h2>
        <div className={styles.legend} aria-hidden="true">Less{SHADES.map((c) => <i key={c} style={{ background: c }} />)}More</div>
      </div>
      <div className={styles.heatScroll}>
        <div className={styles.heat} role="img" aria-label={`Heatmap of habits tended per day over the last 26 weeks. You tended something on ${busy} days.`}>
          {data?.days.map((d) => (
            <span key={d.date} title={d.date < data.joined ? "Before you joined" : `${fmt(d.date, { day: "numeric", month: "short" })}: ${plural(d.count, "habit")} tended`}
              style={{ background: SHADES[heatLevel(d.count, max)] }} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Leaderboard() {
  const { data } = useLeaderboard();
  return (
    <section aria-label="Habit leaderboard" className={`${styles.card} ${styles.board}`}>
      <h2 className={styles.cardTitle}>Habit leaderboard</h2>
      <table className={styles.table}>
        <thead>
          <tr><th scope="col">Habit</th><th scope="col">Current</th><th scope="col">Best</th><th scope="col" className={styles.rateCol}>Last 30 days</th></tr>
        </thead>
        <tbody>
          {data?.map((r) => {
            const rate = `${percent(r.last30.done, r.last30.due)}%`;
            return (
              <tr key={r.id}>
                <td>
                  <Link href={`/habits/${r.id}`} className={styles.boardName}>{r.name}</Link>
                  <div className={styles.boardCat} style={{ color: CATEGORY[r.category].text }}>{CATEGORY[r.category].label}</div>
                </td>
                <td className={styles.strong}>{plural(r.streak, "day")}</td>
                <td className={styles.soft}>{plural(r.bestStreak, "day")}</td>
                <td>
                  <div className={styles.rate}>
                    <div className={styles.rateTrack}><div style={{ width: rate }} /></div>
                    <span>{rate}</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

function Noticed({ weekdays }: { weekdays?: Parameters<typeof wumboNoticed>[0] }) {
  const { data: board } = useLeaderboard();
  const noticed = weekdays && board ? wumboNoticed(weekdays, board) : null;
  return (
    <PinnedNote as="aside" pin="green" tilt={1.5} className={styles.noticed}>
      <h2 className={styles.cardTitle}>Wumbo noticed</h2>
      <div className={styles.noticedBody}>
        <WumboHead size={72} />
        <p className="hand">{noticed?.tip ?? "Tend a few habits and Wumbo will spot your patterns."}</p>
      </div>
      {noticed && <ul className={styles.facts}>{noticed.facts.map((f) => <li key={f}>{f}</li>)}</ul>}
    </PinnedNote>
  );
}
