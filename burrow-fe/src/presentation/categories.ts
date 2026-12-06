import type { Category } from "@/domain/entities";

/** Every category is a plant with one color. Colors are the CSS tokens in tokens.css. */
export const CATEGORY: Record<Category, { label: string; plant: string; fill: string; text: string; tint: string; icon: string }> = {
  HEALTH: {
    label: "Health", plant: "Carrot", fill: "var(--health)", text: "var(--health-text)", tint: "var(--health-tint)",
    icon: "M15.5 8.5 L4 20 L17.5 10.5 C18 9.5 16.5 8 15.5 8.5 Z M16 8 L17 3.5 M17 9 L21.5 8 M16.6 8.6 L20 4.5",
  },
  MIND: {
    label: "Mind", plant: "Mushroom", fill: "var(--mind)", text: "var(--mind-text)", tint: "var(--mind-tint)",
    icon: "M3.5 12 C3.5 7 7.5 4 12 4 C16.5 4 20.5 7 20.5 12 Z M9.5 12 V18 C9.5 19.5 10.6 20.5 12 20.5 C13.4 20.5 14.5 19.5 14.5 18 V12",
  },
  LEARNING: {
    label: "Learning", plant: "Sunflower", fill: "var(--learning)", text: "var(--learning-text)", tint: "var(--learning-tint)",
    icon: "M9 9 A3 3 0 1 0 15 9 A3 3 0 1 0 9 9 Z M12 3 V4.5 M12 13.5 V21.5 M12 18 C10.5 16.5 8.5 16 7 16.5 M7.5 4.5 L8.6 5.6 M16.5 4.5 L15.4 5.6 M6 9 H7.5 M16.5 9 H18",
  },
  FITNESS: {
    label: "Fitness", plant: "Sprout", fill: "var(--fitness)", text: "var(--fitness-text)", tint: "var(--fitness-tint)",
    icon: "M12 21 V11 M12 12 C12 8 9.5 6 5 6 C5 10 7.5 12 12 12 Z M12 10 C12 6 14.5 4 19 4 C19 8 16.5 10 12 10 Z",
  },
  CUSTOM: {
    label: "Custom", plant: "Seed packet", fill: "var(--custom)", text: "var(--custom-text)", tint: "var(--custom-tint)",
    icon: "M6 3 H18 V21 H6 Z M6 7 H18 M10 14 C10 12 11 11 12 11 C13 11 14 12 14 14 C14 16 13 17 12 17 C11 17 10 16 10 14 Z",
  },
};
