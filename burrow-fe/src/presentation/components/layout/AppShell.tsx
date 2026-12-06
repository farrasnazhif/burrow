"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "@/application/auth/hooks";
import { Wumbo } from "../illustrations/Wumbo";
import { Button } from "../ui/Button";
import { SiteHeader } from "./SiteHeader";
import { SoilFooter } from "./SoilFooter";
import styles from "./AppShell.module.css";

/** Frame for every private page. Sends visitors without a session to /login?next=<this page>. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { data: user, isError, refetch } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (user === null) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [user, pathname, router]);

  if (isError) {
    return (
      <div className={styles.center}>
        <Wumbo pose="bonked" size={120} decorative />
        <p className={styles.message}>Wumbo couldn't reach the burrow.</p>
        <Button variant="secondary" onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }
  if (!user) {
    return (
      <div className={styles.center} role="status">
        <Wumbo pose="digging" size={120} decorative />
        <p className={`hand ${styles.message}`}>Digging up your burrow…</p>
      </div>
    );
  }
  return (
    <div className={styles.shell}>
      <SiteHeader user={user} />
      <main className={`container ${styles.main}`}>{children}</main>
      <SoilFooter />
    </div>
  );
}
