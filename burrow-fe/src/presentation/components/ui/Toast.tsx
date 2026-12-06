"use client";

import { useEffect } from "react";
import styles from "./Toast.module.css";

/** Ink celebration toast. Burrow only uses it for milestones. Hides itself after a few seconds. */
export function Toast({ title, text, onDone }: { title: string; text: string; onDone: () => void }) {
  useEffect(() => {
    const id = setTimeout(onDone, 5000);
    return () => clearTimeout(id);
  }, [onDone]);

  return (
    <div role="status" className={styles.toast}>
      <svg width="32" height="32" viewBox="0 0 24 24" fill="#8B7CF6" stroke="#FFFFFF" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
        <path d="M7 4 H17 L21 9 L12 21 L3 9 Z M3 9 H21" />
      </svg>
      <div className={styles.copy}>
        <strong>{title}</strong>
        <span>{text}</span>
      </div>
      <span className={styles.confetti} style={{ top: -10, left: 30, background: "#F5B83D", rotate: "20deg" }} />
      <span className={styles.confetti} style={{ top: -14, right: 40, background: "#3FA45B", rotate: "-15deg" }} />
      <span className={styles.confetti} style={{ bottom: -9, right: 14, background: "#E8603C", rotate: "35deg" }} />
    </div>
  );
}
