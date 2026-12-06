import { Wumbo, type WumboPose } from "../illustrations/Wumbo";
import styles from "./EmptyState.module.css";

export function EmptyState({ pose = "reading-map", title, children, action }: {
  pose?: WumboPose;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className={styles.empty}>
      <Wumbo pose={pose} size={96} decorative />
      <p className={styles.title}>{title}</p>
      {children && <p className={styles.text}>{children}</p>}
      {action}
    </div>
  );
}
