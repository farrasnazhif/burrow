const PATHS = {
  plus: "M12 5 V19 M5 12 H19",
  check: "M5 12.5 L10 17 L19 7",
  close: "M6 6 L18 18 M18 6 L6 18",
  search: "M10.5 4 A6.5 6.5 0 1 0 10.51 4 Z M20 20 L15.5 15.5",
  lock: "M7 11 V8 A5 5 0 0 1 17 8 V11 M6 11 H18 V20 H6 Z",
  eye: "M2 12 C5 6 9 4 12 4 C15 4 19 6 22 12 C19 18 15 20 12 20 C9 20 5 18 2 12 Z M12 9 A3 3 0 1 0 12.01 9 Z",
  heart: "M12 20 C12 20 4 14.5 4 9 A4 4 0 0 1 12 7 A4 4 0 0 1 20 9 C20 14.5 12 20 12 20 Z",
  grid: "M4 4 H10 V10 H4 Z M14 4 H20 V10 H14 Z M4 14 H10 V20 H4 Z M14 14 H20 V20 H14 Z",
  image: "M4 5 H20 V19 H4 Z M4 15 L9 10 L14 15 L16 13 L20 17 M15 9 A1.5 1.5 0 1 0 15.01 9 Z",
  doc: "M6 3 H14 L19 8 V21 H6 Z M14 3 V8 H19 M9 13 H16 M9 17 H14",
} as const;

export type IconName = keyof typeof PATHS;

/** Line icon in currentColor. Decorative by default; give the parent an aria-label. */
export function Icon({ name, path, size = 18, strokeWidth = 2 }: { name?: IconName; path?: string; size?: number; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path ?? PATHS[name!]} />
    </svg>
  );
}
