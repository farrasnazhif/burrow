import { LAYERS, nextLayer } from "@/domain/streak";
import { Icon } from "@/presentation/components/ui/Icon";
import styles from "./Today.module.css";

/** Marker position along the 4 equal soil bands (each band spans its own day range). */
export function trackPosition(streak: number): number {
  if (streak < 7) return (streak / 7) * 25;
  if (streak < 30) return 25 + ((streak - 7) / 23) * 25;
  if (streak < 100) return 50 + ((streak - 30) / 70) * 25;
  return Math.min(98, 75 + ((streak - 100) / 100) * 25);
}

const BADGES = [
  { name: "Rooted", at: 7, dot: "#3FA45B", icon: "M12 21 V11 M12 12 C12 8 9.5 6 5 6 C5 10 7.5 12 12 12 Z M12 10 C12 6 14.5 4 19 4 C19 8 16.5 10 12 10 Z" },
  { name: "Fossil", at: 30, dot: "#C98B5A", icon: "M7 15 C5 13 5 9 8 8 C9 5 13 4 15 6 C18 6 20 9 18 12 C18 15 15 17 12 16 C10 18 8 17 7 15 Z" },
  { name: "Crystal", at: 100, dot: "#8B7CF6", icon: "M7 4 H17 L21 9 L12 21 L3 9 Z M3 9 H21" },
];

export function DeepestDig({ name, streak }: { name: string; streak: number }) {
  const next = nextLayer(streak);
  return (
    <>
      <div className={styles.digHead}>
        <div>
          <div className={styles.kicker}>Deepest dig</div>
          <div className={styles.digName}>{name} · {streak} days</div>
        </div>
        <div className={styles.kicker}>
          {next ? `Next: ${next.name} in ${next.inDays} ${next.inDays === 1 ? "day" : "days"}` : "Deepest layer reached"}
        </div>
      </div>
      <div className={styles.track} role="img" aria-label={`${streak} days deep, in the ${LAYERS.findLast((l) => streak >= l.from)!.name} layer`}>
        <div className={styles.bands}>
          <span style={{ background: "#E3B07F" }} />
          <span style={{ background: "#C98B5A" }} />
          <span style={{ background: "#A8714A" }} />
          <span style={{ background: "#8B7CF6" }} />
        </div>
        <span className={styles.marker} style={{ left: `${trackPosition(streak)}%` }} />
      </div>
      <div className={styles.bandLabels} aria-hidden="true">
        <span>Topsoil</span><span>Roots · 7</span><span>Fossils · 30</span><span>Crystal · 100</span>
      </div>
      <ul className={styles.badges} aria-label="Badges">
        {BADGES.map((b) => {
          const got = streak >= b.at;
          return (
            <li key={b.name} className={styles.badge} data-got={got || undefined}>
              <span className={styles.badgeDot} style={{ background: got ? b.dot : "#B5AB9C" }}>
                <span style={{ color: "#fff", display: "inline-flex" }}><Icon path={got ? b.icon : "M7 11 V8 A5 5 0 0 1 17 8 V11 M6 11 H18 V20 H6 Z"} size={13} strokeWidth={2.6} /></span>
              </span>
              {got ? b.name : `${b.name} · day ${b.at}`}
              {!got && <span className="sr-only">(locked)</span>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
