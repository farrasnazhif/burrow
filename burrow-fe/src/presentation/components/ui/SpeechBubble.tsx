import { cx } from "@/presentation/lib/cx";
import styles from "./SpeechBubble.module.css";

/** Wumbo's voice: white bubble, ink border, Gochi Hand, slightly rotated. */
export function SpeechBubble({ children, tilt = -2, className }: { children: React.ReactNode; tilt?: number; className?: string }) {
  return (
    <div className={cx("hand", styles.bubble, className)} style={{ transform: `rotate(${tilt}deg)` }}>
      {children}
    </div>
  );
}
