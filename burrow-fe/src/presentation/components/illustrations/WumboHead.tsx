import { useId } from "react";

/** sleepy = default open eyes with heavy lids · happy = closed arcs, small smile · joy = closed arcs, open grin. */
export type WumboMood = "sleepy" | "happy" | "joy";

const FACES: Record<WumboMood, { eyeR: number; lids: string; mouth: string; mouthFill: string }> = {
  sleepy: { eyeR: 3.5, lids: "M38 60 Q44 57 50 60 M70 60 Q76 57 82 60", mouth: "M53 93 Q60 98 67 93", mouthFill: "none" },
  happy: { eyeR: 0, lids: "M38 66 Q44 59 50 66 M70 66 Q76 59 82 66", mouth: "M53 93 Q60 98 67 93", mouthFill: "none" },
  joy: { eyeR: 0, lids: "M38 66 Q44 59 50 66 M70 66 Q76 59 82 66", mouth: "M50 91 Q60 105 70 91 Z", mouthFill: "#7A2E3A" },
};

/** Wumbo's head (no blush, no nose shadow, light from the top left). Gradient ids are unique per instance. */
export function WumboHead({ mood = "sleepy", size = 120, label }: { mood?: WumboMood; size?: number; label?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const face = FACES[mood];
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <radialGradient id={`${id}fur`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#CDB39A" />
          <stop offset="0.55" stopColor="#A68A73" />
          <stop offset="1" stopColor="#7A6150" />
        </radialGradient>
        <radialGradient id={`${id}belly`} cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#F8EEE2" />
          <stop offset="1" stopColor="#D6BEA4" />
        </radialGradient>
        <linearGradient id={`${id}nose`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5E4638" />
          <stop offset="1" stopColor="#231711" />
        </linearGradient>
        <clipPath id={`${id}clip`}>
          <ellipse cx="60" cy="70" rx="46" ry="38" />
        </clipPath>
      </defs>
      <path d="M60 34 V18" stroke="#2E8A4A" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M60 22 C56 16 50 15 46 17 C49 23 55 24 60 22 Z M60 20 C64 14 70 13 74 15 C71 21 65 22 60 20 Z" fill="#3FA45B" />
      <circle cx="26" cy="42" r="11" fill={`url(#${id}fur)`} stroke="#5E4636" strokeWidth="2.5" />
      <circle cx="94" cy="42" r="11" fill={`url(#${id}fur)`} stroke="#5E4636" strokeWidth="2.5" />
      <circle cx="26" cy="42" r="5" fill="#F2A7B1" />
      <circle cx="94" cy="42" r="5" fill="#F2A7B1" />
      <ellipse cx="60" cy="70" rx="46" ry="38" fill={`url(#${id}fur)`} stroke="#5E4636" strokeWidth="2.5" />
      <g clipPath={`url(#${id}clip)`}>
        <ellipse cx="92" cy="98" rx="44" ry="32" fill="#4A3628" fillOpacity="0.2" />
      </g>
      <path d="M22 66 Q26 46 46 38" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" fill="none" />
      <ellipse cx="60" cy="86" rx="22" ry="14" fill={`url(#${id}belly)`} />
      {face.eyeR > 0 && (
        <>
          <circle cx="44" cy="64" r={face.eyeR} fill="#1C1917" />
          <circle cx="76" cy="64" r={face.eyeR} fill="#1C1917" />
          <circle cx="42.8" cy="62.8" r="1.3" fill="#FFFFFF" />
          <circle cx="74.8" cy="62.8" r="1.3" fill="#FFFFFF" />
        </>
      )}
      <path d={face.lids} stroke="#5E4636" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="48" y="70" width="24" height="15" rx="7" fill={`url(#${id}nose)`} />
      <ellipse cx="54" cy="74" rx="3.8" ry="2.2" fill="#FFFFFF" fillOpacity="0.5" />
      <path d={face.mouth} stroke="#3B2A22" strokeWidth="2.5" fill={face.mouthFill} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
