import styles from "./SoilFooter.module.css";

export function SoilFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.grass} />
      <div className={styles.topsoil} />
      <div className={styles.bar}>
        <div className={styles.inner}>
          <span className={styles.brand}>burrow · small habits, deep roots</span>
          <span>Made for the Framework Programming final project</span>
        </div>
      </div>
    </footer>
  );
}
