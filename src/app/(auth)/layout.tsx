"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { safeNext, useSession } from "@/application/auth/hooks";
import { AuthPanel } from "@/presentation/features/auth/AuthPanel";
import styles from "./layout.module.css";

// Shared by /login and /register so the left panel stays mounted between them.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: user } = useSession();

  // Already signed in (or just signed in): go to ?next=… or Today.
  useEffect(() => {
    if (user) router.replace(safeNext(new URLSearchParams(window.location.search).get("next")));
  }, [user, router]);

  return (
    <div className={styles.auth}>
      <AuthPanel variant={pathname.startsWith("/register") ? "register" : "login"} />
      <div className={styles.formColumn}>{children}</div>
    </div>
  );
}
