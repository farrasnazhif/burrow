"use client";

import { useEffect, useRef } from "react";
import { Icon } from "./Icon";
import styles from "./Dialog.module.css";

/**
 * Modal built on the native <dialog>: the browser traps focus, makes the page behind inert and handles Esc.
 * Mounted = open. `onClose` decides what closing means (e.g. router.back()).
 */
export function Dialog({ title, subtitle, icon, onClose, children }: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="dialog-title"
      aria-describedby={subtitle ? "dialog-subtitle" : undefined}
      // Esc fires "cancel": let the caller close (and navigate) instead of the browser.
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // A click on the dimmed backdrop lands on the <dialog> element itself.
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <div className={styles.heading}>
            {icon && <span className={styles.icon}>{icon}</span>}
            <div>
              <h1 id="dialog-title" className={styles.title}>{title}</h1>
              {subtitle && <p id="dialog-subtitle" className={styles.subtitle}>{subtitle}</p>}
            </div>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close dialog">
            <Icon name="close" strokeWidth={2.2} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

/** Footer bar: hint on the left, buttons on the right. */
export function DialogFooter({ hint, children }: { hint?: string; children: React.ReactNode }) {
  return (
    <div className={styles.footer}>
      <span className={styles.hint}>{hint}</span>
      <div className={styles.actions}>{children}</div>
    </div>
  );
}

export function DialogBody({ children }: { children: React.ReactNode }) {
  return <div className={styles.body}>{children}</div>;
}
