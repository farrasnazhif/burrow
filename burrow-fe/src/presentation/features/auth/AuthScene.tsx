import { WumboHead } from "@/presentation/components/illustrations/WumboHead";

/** Grass, soil, a burrow hole and Wumbo's head peeking out. Same scene on Login and Register; only the eyes change. */
export function AuthScene({ mood, label }: { mood: "sleepy" | "happy"; label: string }) {
  return (
    <svg viewBox="0 0 400 230" width="100%" style={{ display: "block" }} role="img" aria-label={label}>
      <path d="M0 120 Q100 110 200 118 Q300 126 400 114 L400 230 L0 230 Z" fill="#C98B5A" />
      <path d="M0 180 Q120 172 240 182 Q330 188 400 178 L400 230 L0 230 Z" fill="#A8714A" />
      <path d="M0 112 Q100 102 200 110 Q300 118 400 106 L400 126 Q300 136 200 128 Q100 120 0 130 Z" fill="#5DBA74" />
      <path d="M0 126 Q100 118 200 126 Q300 134 400 124" stroke="#348F4C" strokeWidth="3" fill="none" />
      <path d="M70 108 V92 M70 98 C66 92 60 92 57 94 C60 99 66 100 70 98 Z M70 96 C74 90 80 90 83 92 C80 97 74 98 70 96 Z" stroke="#2E8A4A" strokeWidth="2" fill="#3FA45B" />
      <path d="M320 113 V99 M320 104 C316 98 310 98 307 100 C310 105 316 106 320 104 Z" stroke="#2E8A4A" strokeWidth="2" fill="#3FA45B" />
      <ellipse cx="200" cy="124" rx="50" ry="11" fill="#3B2416" />
      <g transform="translate(140,22)">
        <WumboHead mood={mood} size={120} />
      </g>
      {/* Front lip of the hole, drawn over Wumbo's chin. */}
      <path d="M148 120 Q200 140 252 120 Q256 134 200 140 Q144 134 148 120 Z" fill="#8A5A3B" />
      <path d="M156 124 Q200 138 244 124" stroke="#B0805A" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
