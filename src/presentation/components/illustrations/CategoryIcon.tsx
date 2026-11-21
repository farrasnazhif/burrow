import type { Category } from "@/domain/entities";
import { CATEGORY } from "@/presentation/categories";
import { Icon } from "../ui/Icon";

/** The category's plant icon in its text-safe color, optionally on its tinted tile. */
export function CategoryIcon({ category, size = 18, tile }: { category: Category; size?: number; tile?: number }) {
  const c = CATEGORY[category];
  const icon = <span style={{ color: c.text, display: "inline-flex" }}><Icon path={c.icon} size={size} /></span>;
  if (!tile) return icon;
  return (
    <span style={{ width: tile, height: tile, borderRadius: 12, background: c.tint, display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
      {icon}
    </span>
  );
}
