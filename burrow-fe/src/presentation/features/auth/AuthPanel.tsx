import Link from "next/link";
import { LogoMark } from "@/presentation/components/illustrations/Logo";
import { AuthScene } from "./AuthScene";
import styles from "./AuthPanel.module.css";

const COPY = {
  login: {
    title: "Welcome back to your burrow.",
    subtitle: "Your sprouts kept growing while you were away. Well, they waited.",
    bubble: "Oh, it's you! Hi.",
    mood: "sleepy",
    label: "Wumbo the wombat peeking out of his burrow",
  },
  register: {
    title: "Dig your first burrow.",
    subtitle: "Plant tiny habits, tend them daily, and watch your tunnels go deeper.",
    bubble: "A new neighbor! Hi.",
    mood: "happy",
    label: "Wumbo the wombat smiling out of his burrow",
  },
} as const;

/** The left panel, identical on both pages so the route change can crossfade just the copy and the eyes. */
export function AuthPanel({ variant }: { variant: keyof typeof COPY }) {
  const copy = COPY[variant];
  return (
    <section aria-label="Welcome" className={styles.panel}>
      <Link href="/login" className={styles.logo}>
        <LogoMark size={30} />
        burrow
      </Link>
      <div key={variant} className={`${styles.copy} ${styles.fade}`}>
        <h1 className={styles.title}>{copy.title}</h1>
        <p className={styles.subtitle}>{copy.subtitle}</p>
      </div>
      <div className={styles.scene}>
        <div key={variant} className={`hand ${styles.bubble} ${styles[variant]} ${styles.fade}`}>{copy.bubble}</div>
        <AuthScene mood={copy.mood} label={copy.label} />
      </div>
    </section>
  );
}
