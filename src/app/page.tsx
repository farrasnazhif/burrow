import styles from "./page.module.css";

// Placeholder until the Today dashboard lands (commit 8).
export default function Home() {
  return (
    <main className={`container ${styles.main}`}>
      <div className={styles.card}>
        <h1 className={styles.title}>Burrow</h1>
        <p className={styles.tagline}>Small habits, deep roots.</p>
        <p className={`hand ${styles.voice}`}>Wumbo is still digging. Check back soon!</p>
      </div>
    </main>
  );
}
