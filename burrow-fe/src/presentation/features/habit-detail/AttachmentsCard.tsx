"use client";

import { useState } from "react";
import { useAttachments, useRemoveAttachment, useUploadAttachment } from "@/application/habits/hooks";
import { attachmentError } from "@/domain/attachments";
import { habitsApi } from "@/infrastructure/api/habits.api";
import { Icon } from "@/presentation/components/ui/Icon";
import { UploadZone } from "@/presentation/components/ui/UploadZone";
import { formatBytes, relativeDay } from "@/presentation/lib/format";
import styles from "./HabitDetail.module.css";

const DOWNLOAD = "M12 4 V15 M7 10 L12 15 L17 10 M5 20 H19";

/** Downloads need the auth header, so fetch the file as a Blob and save it through a temporary link. */
async function saveFile(id: string, name: string) {
  const url = URL.createObjectURL(await habitsApi.downloadAttachment(id));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  URL.revokeObjectURL(url);
}

export function AttachmentsCard({ habitId, today, timeZone }: { habitId: string; today: string; timeZone: string }) {
  const { data: files } = useAttachments(habitId);
  const upload = useUploadAttachment(habitId);
  const remove = useRemoveAttachment(habitId);
  const [errors, setErrors] = useState<string[]>([]);

  const addFiles = (picked: File[]) => {
    const problems: string[] = [];
    for (const file of picked) {
      const problem = attachmentError(file);
      if (problem) problems.push(`${file.name}: ${problem.message}`);
      else upload.mutate(file, { onError: (e) => setErrors((all) => [...all, `${file.name}: ${e.message}`]) });
    }
    setErrors(problems);
  };

  return (
    <section aria-label="Attachments" className={`${styles.card} ${styles.s2}`}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>Attachments</h2>
        <span className={styles.small}>JPG, PNG, WebP or PDF · up to 5 MB</span>
      </div>
      {files && files.length > 0 && (
        <ul className={styles.files}>
          {files.map((f) => {
            const image = f.mimeType.startsWith("image/");
            return (
              <li key={f.id} className={styles.file}>
                <span className={styles.thumb} data-kind={image ? "image" : "doc"}><Icon name={image ? "image" : "doc"} size={20} /></span>
                <div className={styles.fileInfo}>
                  <span className={styles.fileName}>{f.name}</span>
                  <span className={styles.small}>{formatBytes(f.size)} · {relativeDay(f.createdAt, today, timeZone)}</span>
                </div>
                <button type="button" className={styles.iconButton} aria-label={`Download ${f.name}`} onClick={() => saveFile(f.id, f.name)}>
                  <Icon path={DOWNLOAD} size={18} strokeWidth={2.2} />
                </button>
                <button type="button" className={styles.iconButton} aria-label={`Remove ${f.name}`} disabled={remove.isPending}
                  onClick={() => remove.mutate(f.id)}>
                  <Icon name="close" size={18} strokeWidth={2.2} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {errors.map((e) => <p key={e} role="alert" className={styles.fileError}>{e}</p>)}
      {upload.isPending && <p className={styles.small} role="status">Planting your file…</p>}
      <UploadZone compact title="Plant a file here" hint="Drop a photo of today's progress or a log"
        accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" onFiles={addFiles} />
    </section>
  );
}
