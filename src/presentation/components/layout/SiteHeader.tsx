"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "../illustrations/Logo";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import styles from "./SiteHeader.module.css";

const NAV = [
  { href: "/", label: "Today" },
  { href: "/habits", label: "Habits" },
  { href: "/neighbors", label: "Neighbors", also: "/u/" },
  { href: "/stats", label: "Stats" },
  { href: "/settings", label: "Settings" },
];

function isActive(pathname: string, item: (typeof NAV)[number]) {
  if (item.href === "/") return pathname === "/";
  return pathname === item.href || pathname.startsWith(`${item.href}/`) || (!!item.also && pathname.startsWith(item.also));
}

export function SiteHeader({ user }: { user: { name: string; username: string; avatarUrl: string | null } }) {
  const pathname = usePathname();
  return (
    <header className={`container ${styles.header}`}>
      <div className={styles.left}>
        <Link href="/" className={styles.logo}>
          <LogoMark />
          burrow
        </Link>
        <nav aria-label="Main" className={styles.nav}>
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={styles.link} aria-current={isActive(pathname, item) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className={styles.right}>
        <Button href="/habits/new">
          <Icon name="plus" strokeWidth={2.6} />
          Plant a habit
        </Button>
        <Link href="/settings" className={styles.avatarLink} aria-label={`Settings for ${user.name}`}>
          <Avatar name={user.name} seed={user.username} src={user.avatarUrl} ring />
        </Link>
      </div>
    </header>
  );
}
