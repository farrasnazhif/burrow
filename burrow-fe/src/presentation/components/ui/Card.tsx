import { cx } from "@/presentation/lib/cx";
import styles from "./Card.module.css";

/** Flat outer card: cream surface, 1px border, never a shadow. `tone` swaps in the tinted bento colors. */
export function Card({
  as: Tag = "section", tone = "default", radius = "card", className, ...rest
}: {
  as?: "section" | "div" | "article" | "aside";
  tone?: "default" | "green" | "sunflower" | "sky" | "lavender";
  radius?: "card" | "tile";
} & React.HTMLAttributes<HTMLElement>) {
  return <Tag className={cx(styles.card, styles[tone], radius === "tile" && styles.tile, className)} {...rest} />;
}

export function CardTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cx(styles.title, className)}>{children}</h2>;
}
