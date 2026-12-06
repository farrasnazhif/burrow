import Link from "next/link";
import { cx } from "@/presentation/lib/cx";
import styles from "./Button.module.css";

type Variant = "primary" | "secondary" | "danger" | "ghost";

interface Common {
  variant?: Variant;
  size?: "md" | "sm";
  block?: boolean;
  className?: string;
  children: React.ReactNode;
}

type ButtonProps = Common & React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type LinkProps = Common & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">;

/** Blue primary is only for the main action on a screen. Pass `href` to render a link that looks like a button. */
export function Button(props: ButtonProps | LinkProps) {
  const { variant = "primary", size = "md", block, className, children, ...rest } = props;
  const classes = cx(styles.button, styles[variant], styles[size], block && styles.block, className);
  if (rest.href !== undefined) {
    return <Link className={classes} {...(rest as Omit<LinkProps, keyof Common>)}>{children}</Link>;
  }
  return (
    <button type="button" className={classes} {...(rest as Omit<ButtonProps, keyof Common>)}>
      {children}
    </button>
  );
}
