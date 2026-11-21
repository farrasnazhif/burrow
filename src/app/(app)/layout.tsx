import { SiteHeader } from "@/presentation/components/layout/SiteHeader";
import { SoilFooter } from "@/presentation/components/layout/SoilFooter";
import styles from "./layout.module.css";

// shortcut: hard-coded user until auth lands in step 5, which reads it from the session.
const DEMO_USER = { name: "Rafi Pratama", username: "rafi", avatarUrl: null };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <SiteHeader user={DEMO_USER} />
      <main className={`container ${styles.main}`}>{children}</main>
      <SoilFooter />
    </div>
  );
}
