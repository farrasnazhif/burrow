"use client";

import { useId, useRef, useState } from "react";
import { cx } from "@/presentation/lib/cx";
import { Button } from "./Button";
import styles from "./UploadZone.module.css";

/** Dashed drop area with the sprout-in-a-hole art. Works by drag-and-drop or the Browse button (keyboard). */
export function UploadZone({ title = "Plant it here", hint = "Drag files in, or", accept, multiple = true, compact, onFiles }: {
  title?: string;
  hint?: string;
  accept?: string;
  multiple?: boolean;
  /** One-row layout (habit detail) instead of the stacked one (dialog). */
  compact?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [over, setOver] = useState(false);

  return (
    <div
      className={cx(styles.zone, compact && styles.compact, over && styles.over)}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles([...e.dataTransfer.files]);
      }}
    >
      <svg width={compact ? 56 : 80} height={compact ? 40 : 50} viewBox="0 0 96 60" aria-hidden="true">
        <path d="M48 42 V20" stroke="#3FA45B" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M48 26 C48 18 43 14 35 14 C35 22 40 26 48 26 Z M48 22 C48 14 53 10 61 10 C61 18 56 22 48 22 Z" fill="#3FA45B" />
        <path d="M6 58 Q48 30 90 58 Z" fill="#8A5A3B" />
        <ellipse cx="48" cy="46" rx="18" ry="5" fill="#3B2416" />
      </svg>
      <div className={styles.text}>
        <b className={styles.title}>{title}</b>
        <span className={styles.hint}>{hint}</span>
      </div>
      <Button variant="secondary" size="sm" onClick={() => input.current?.click()} aria-describedby={id}>Browse files</Button>
      <span id={id} className="sr-only">JPG, PNG, WebP or PDF, up to 5 MB each</span>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])]);
          e.target.value = ""; // allow picking the same file again
        }}
      />
    </div>
  );
}
