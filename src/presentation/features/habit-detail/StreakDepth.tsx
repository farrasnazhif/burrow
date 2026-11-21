import { nextLayer } from "@/domain/streak";
import { WumboHead } from "@/presentation/components/illustrations/WumboHead";
import styles from "./HabitDetail.module.css";

/** Pixel depth inside the cross-section for a streak (bands: topsoil 70px, roots 110px, fossil 110px, crystal). */
export function depthFor(streak: number): number {
  if (streak < 7) return 14 + (streak / 7) * 70;
  if (streak < 30) return 84 + ((streak - 7) / 23) * 110;
  if (streak < 100) return 194 + ((streak - 30) / 70) * 110;
  return 304 + Math.min(1, (streak - 100) / 100) * 70;
}

const NEXT_NAME = { ROOTS: "Roots", FOSSIL: "the fossil layer", CRYSTAL: "the crystal cave", TOPSOIL: "" } as const;

/** Vertical soil cross-section with a tunnel and Wumbo's head as the marker. */
export function StreakDepth({ streak, best }: { streak: number; best: number }) {
  const depth = depthFor(streak);
  const next = nextLayer(streak);
  return (
    <section aria-label="Streak depth" className={`${styles.card} ${styles.depthCard}`}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>Streak depth</h2>
        <span className={styles.muted}>Best: {best} days</span>
      </div>
      <div className={styles.deep}>{streak}<span> days deep</span></div>
      <div className={styles.section} role="img" aria-label={`Wumbo has dug ${streak} days deep`}>
        <div className={styles.grass} />
        <div className={styles.band} style={{ height: 70, background: "#E3B07F", color: "#3A2412" }}>Topsoil · 1–6</div>
        <div className={styles.band} style={{ height: 110, background: "#C98B5A", color: "#2A1810" }}>Roots · 7–29</div>
        <div className={styles.band} style={{ height: 110, background: "#8A5A3B", color: "#fff" }}>Fossil layer · 30–99</div>
        <div className={styles.band} style={{ flex: 1, minHeight: 80, background: "#4A2E1C", color: "#fff" }}>Crystal cave · 100+</div>
        <div className={styles.tunnel} style={{ height: Math.round(depth - 14) }} />
        <div className={styles.marker} style={{ top: Math.round(depth - 30) }}>
          <span className={styles.markerHead}><WumboHead size={56} /></span>
          <span className={styles.markerLabel}>Wumbo · day {streak}</span>
        </div>
        <svg className={styles.gem} width="22" height="22" viewBox="0 0 24 24" fill="#8B7CF6" stroke="#FFFFFF" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 4 H17 L21 9 L12 21 L3 9 Z M3 9 H21" />
        </svg>
      </div>
      <p className={styles.nextText}>
        {next
          ? `${next.inDays} more ${next.inDays === 1 ? "day" : "days"} to reach ${NEXT_NAME[next.layer]}.`
          : "You reached the deepest layer."}
      </p>
    </section>
  );
}
