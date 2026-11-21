export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M2 27 Q16 13 30 27 Z" fill="#8A5A3B" />
      <ellipse cx="16" cy="24.5" rx="5.5" ry="2.2" fill="#3B2416" />
      <path d="M16 24 V12" stroke="#3FA45B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M16 15 C16 11 13.5 9 9.5 9 C9.5 13 12 15 16 15 Z M16 13 C16 9 18.5 7 22.5 7 C22.5 11 20 13 16 13 Z" fill="#3FA45B" />
    </svg>
  );
}
