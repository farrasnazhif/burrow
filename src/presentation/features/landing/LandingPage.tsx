import Link from "next/link";
import { LogoMark } from "@/presentation/components/illustrations/Logo";
import { WumboHead } from "@/presentation/components/illustrations/WumboHead";
import { Button } from "@/presentation/components/ui/Button";
import { HeroPreview } from "./HeroPreview";
import styles from "./LandingPage.module.css";

export function LandingPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.logo}>
            <LogoMark size={30} />
            burrow
          </Link>
          <div className={styles.actions}>
            <Button
              href="/login"
              variant="secondary"
              // className={`${styles.white} ${styles.login}`}
            >
              Log in
            </Button>
            <Button href="/register">Start digging</Button>
          </div>
        </div>
      </header>

      <main className={styles.hero}>
        <h1 className={styles.title}>Small habits, deep roots</h1>
        <p className={styles.lead}>
          Burrow is a habit tracker where every streak digs a little deeper.
          Plant tiny habits, tend them each day, and cheer on your neighbors.
        </p>
        <Button href="/register" className={styles.heroCta}>
          Dig your first burrow
        </Button>
        <p className={styles.promise}>
          <WumboHead mood="happy" size={28} />
          Wumbo never guilt-trips. Promise.
        </p>
        <div className={styles.stage}>
          <HeroPreview />
        </div>
      </main>
    </div>
  );
}
