import styles from "./Avatar.module.css";

const COLORS = ["#F5B83D", "#C9C1FB", "#F8C9B8", "#BFE3C8", "#FBE2A6", "#F9C6D3", "#BFD5FB", "#D9EFC2", "#F3D9B9", "#D7D2FB"];

/** Stable pastel per person, so the same neighbor always gets the same circle. */
function colorFor(seed: string) {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

/** Photo when there is one, otherwise the first initial on a pastel circle. Decorative: label the parent. */
export function Avatar({ name, src, seed, size = 44, ring }: { name: string; src?: string | null; seed?: string; size?: number; ring?: boolean }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38), background: colorFor(seed ?? name) };
  return (
    <span className={styles.avatar} data-ring={ring || undefined} style={style} aria-hidden="true">
      {src ? <img src={src} alt="" className={styles.img} /> : name.charAt(0).toUpperCase()}
    </span>
  );
}
