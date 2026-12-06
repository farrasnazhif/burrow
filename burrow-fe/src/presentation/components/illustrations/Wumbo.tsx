/** Wumbo's full-body poses, served as static SVGs from /public/illustrations (colors kept as designed). */
export type WumboPose =
  | "peeking" | "saying-hi" | "digging" | "celebrating" | "holding-gem"
  | "worried" | "asleep" | "reading-map" | "lost" | "bonked";

const ALT: Record<WumboPose, string> = {
  peeking: "Wumbo peeking out of the burrow",
  "saying-hi": "Wumbo saying hi",
  digging: "Wumbo digging",
  celebrating: "Wumbo celebrating",
  "holding-gem": "Wumbo holding a gem",
  worried: "Wumbo looking a little worried",
  asleep: "Wumbo asleep",
  "reading-map": "Wumbo reading a map",
  lost: "Wumbo looking lost",
  bonked: "Wumbo with a bonk on the head",
};

export function Wumbo({ pose, size = 120, decorative }: { pose: WumboPose; size?: number; decorative?: boolean }) {
  return (
    // Plain <img>: SVGs need no optimisation, and each image keeps its gradient ids isolated.
    <img src={`/illustrations/wumbo-${pose}.svg`} width={size} height={size} alt={decorative ? "" : ALT[pose]} />
  );
}
