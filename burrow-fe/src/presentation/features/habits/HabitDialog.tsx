"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, type Path, type PathValue } from "react-hook-form";
import { useCurrentUser } from "@/application/auth/hooks";
import { useHabit, useSaveHabit } from "@/application/habits/hooks";
import { habitFormSchema, toHabitInput, type HabitFormValues } from "@/application/habits/schemas";
import { attachmentError } from "@/domain/attachments";
import { todayIn } from "@/domain/date";
import { CATEGORIES } from "@/domain/entities";
import type { HabitView } from "@/infrastructure/api/schemas";
import { CATEGORY } from "@/presentation/categories";
import { Wumbo } from "@/presentation/components/illustrations/Wumbo";
import { Button } from "@/presentation/components/ui/Button";
import { Dialog, DialogBody, DialogFooter } from "@/presentation/components/ui/Dialog";
import { Field, fieldAria, Input, Textarea } from "@/presentation/components/ui/Field";
import { Icon } from "@/presentation/components/ui/Icon";
import { UploadZone } from "@/presentation/components/ui/UploadZone";
import { cx } from "@/presentation/lib/cx";
import { formatBytes } from "@/presentation/lib/format";
import styles from "./HabitDialog.module.css";

const SPROUT = "M12 21 V11 M12 12 C12 8 9.5 6 5 6 C5 10 7.5 12 12 12 Z M12 10 C12 6 14.5 4 19 4 C19 8 16.5 10 12 10 Z";
const DAYS = [["M", "Monday"], ["T", "Tuesday"], ["W", "Wednesday"], ["T", "Thursday"], ["F", "Friday"], ["S", "Saturday"], ["S", "Sunday"]];
const PRIORITIES = [["LOW", "Low"], ["MEDIUM", "Medium"], ["HIGH", "High"]] as const;
const STATUSES = [["ACTIVE", "Active"], ["PAUSED", "Paused"], ["ARCHIVED", "Archived"]] as const;

/** Plant (no habitId) or Edit (habitId) dialog. */
export function HabitDialog({ habitId, onClose }: { habitId?: string; onClose: () => void }) {
  const editing = !!habitId;
  const habit = useHabit(habitId ?? "");
  const dialog = (children: React.ReactNode) => (
    <Dialog
      title={editing ? "Edit habit" : "Plant a new habit"}
      subtitle={editing ? "Change anything. Your streak stays put." : "Wumbo recommends something you can do on a sleepy day."}
      icon={<Icon path={SPROUT} size={26} />}
      onClose={onClose}
    >
      {children}
    </Dialog>
  );

  if (!editing) return dialog(<HabitForm onClose={onClose} />);
  if (habit.isError) {
    return dialog(
      <DialogBody>
        <div className={styles.state}>
          <Wumbo pose="lost" size={96} decorative />
          <p>{habit.error.message}</p>
          <Button variant="secondary" onClick={onClose}>Close</Button>
        </div>
      </DialogBody>,
    );
  }
  if (!habit.data) {
    return dialog(<DialogBody><div className={styles.state} role="status"><Wumbo pose="digging" size={96} decorative /></div></DialogBody>);
  }
  return dialog(<HabitForm habit={habit.data} onClose={onClose} />);
}

interface PickedFile {
  key: string;
  file: File;
  error: string | null;
}

function HabitForm({ habit, onClose }: { habit?: HabitView; onClose: () => void }) {
  const user = useCurrentUser();
  const save = useSaveHabit(habit?.id);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [failedUploads, setFailedUploads] = useState<string[]>([]);

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitted } } = useForm<HabitFormValues>({
    resolver: zodResolver(habitFormSchema),
    defaultValues: habit
      ? { ...habit, dueTime: habit.dueTime ?? "" }
      : {
          name: "", description: "", category: "LEARNING", priority: "MEDIUM", schedule: "DAILY", days: [], dueTime: "",
          startDate: todayIn(user.timezone), visibility: user.defaultVisibility, remindDayBefore: true, inDailySummary: true, status: "ACTIVE",
        },
  });
  const v = watch();
  // Buttons that act like inputs write through setValue; re-validate live only after the first submit.
  const pick = <K extends Path<HabitFormValues>>(key: K, value: PathValue<HabitFormValues, K>) =>
    setValue(key, value, { shouldValidate: isSubmitted, shouldDirty: true });

  const addFiles = (picked: File[]) =>
    setFiles((current) => [
      ...current,
      ...picked.map((file) => ({ key: `${file.name}-${file.size}-${Math.random()}`, file, error: attachmentError(file)?.message ?? null })),
    ]);

  const onSubmit = handleSubmit((values) => {
    const ready = files.filter((f) => !f.error).map((f) => f.file);
    save.mutate({ input: toHabitInput(values), files: ready }, {
      onSuccess: ({ failed }) => (failed.length ? setFailedUploads(failed) : onClose()),
    });
  });

  const saved = failedUploads.length > 0;
  const nameLength = v.name.length;

  return (
    <form onSubmit={onSubmit} noValidate>
      <DialogBody>
        <div className={styles.fields}>
          {save.error && <div role="alert" className={styles.alert}>{save.error.message}</div>}
          {saved && (
            <div role="alert" className={styles.alert}>
              Habit saved, but {failedUploads.join(", ")} didn&apos;t upload. Try again from the habit page.
            </div>
          )}

          <div className={styles.section}>
            <label className={styles.label} htmlFor="hname">Habit name</label>
            <Input placeholder="e.g. Read 10 pages" maxLength={60} {...fieldAria("hname", errors.name?.message)} {...register("name")} />
            <div className={styles.under}>
              {errors.name && <span id="hname-error" className={styles.error} role="alert">{errors.name.message}</span>}
              <span className={styles.hint} aria-live="polite">{nameLength}/60</span>
            </div>
          </div>

          <Field id="hdesc" label={<>Description <span className={styles.optional}>(optional)</span></>} error={errors.description?.message}>
            <Textarea rows={2} placeholder="What counts? Any rules for future you?" {...fieldAria("hdesc", errors.description?.message)} {...register("description")} />
          </Field>

          <fieldset className={styles.section}>
            <legend className={styles.label}>Category</legend>
            <div className={styles.cats}>
              {CATEGORIES.map((c) => {
                const meta = CATEGORY[c];
                const on = v.category === c;
                return (
                  <button key={c} type="button" aria-pressed={on} className={styles.cat} onClick={() => pick("category", c)}
                    style={on ? { background: meta.tint, borderColor: meta.fill } : undefined}>
                    <span style={{ color: meta.text, display: "inline-flex" }}><Icon path={meta.icon} size={26} /></span>
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className={styles.row2}>
            <fieldset className={styles.section}>
              <legend className={styles.label}>Priority</legend>
              <div className={styles.segments}>
                {PRIORITIES.map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={v.priority === value} className={cx(styles.segment, styles[value])}
                    onClick={() => pick("priority", value)}>
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <Field id="htime" label={<>Due time <span className={styles.optional}>(optional)</span></>}>
              <Input type="time" id="htime" {...register("dueTime")} />
            </Field>
          </div>

          <fieldset className={styles.section}>
            <legend className={styles.label}>How often?</legend>
            <div className={styles.often}>
              {([["DAILY", "Every day"], ["DAYS", "Specific days"]] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={v.schedule === value} className={styles.oftenPill} onClick={() => pick("schedule", value)}>
                  {label}
                </button>
              ))}
            </div>
            {v.schedule === "DAYS" && (
              <div role="group" aria-label="Days of the week" className={styles.days}>
                {DAYS.map(([short, full], i) => {
                  const on = v.days.includes(i);
                  return (
                    <button key={full} type="button" aria-pressed={on} aria-label={full} className={styles.day}
                      onClick={() => pick("days", on ? v.days.filter((d) => d !== i) : [...v.days, i])}>
                      {short}
                    </button>
                  );
                })}
              </div>
            )}
            {errors.days && <span className={styles.error} role="alert">{errors.days.message}</span>}
          </fieldset>

          <div className={styles.row2}>
            <Field id="hstart" label="Start date" error={errors.startDate?.message}>
              <Input type="date" {...fieldAria("hstart", errors.startDate?.message)} {...register("startDate")} />
            </Field>
            <div className={styles.section}>
              <span className={styles.label} id="vis-lbl">Visibility</span>
              <button type="button" role="switch" aria-checked={v.visibility === "PUBLIC"} aria-labelledby="vis-lbl" className={styles.visibility}
                onClick={() => pick("visibility", v.visibility === "PUBLIC" ? "PRIVATE" : "PUBLIC")}>
                <span className={styles.track}><span className={styles.knob} /></span>
                {v.visibility === "PUBLIC" ? "Public: neighbors can see it" : "Private: only you"}
              </button>
            </div>
          </div>

          {habit && (
            <fieldset className={styles.section}>
              <legend className={styles.label}>Status</legend>
              <div className={cx(styles.segments, styles.status)}>
                {STATUSES.map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={v.status === value} className={styles.segment} onClick={() => pick("status", value)}>
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className={styles.section}>
            <legend className={styles.label}>Email reminders</legend>
            <label className={styles.check}><input type="checkbox" {...register("remindDayBefore")} />Email me 1 day before it&apos;s due</label>
            <label className={styles.check}><input type="checkbox" {...register("inDailySummary")} />Include in my daily summary</label>
          </fieldset>

          <div className={styles.section}>
            <div className={styles.attachHead}>
              <span className={styles.label}>Attachments <span className={styles.optional}>(optional)</span></span>
              <span className={styles.hint}>JPG, PNG, WebP or PDF · up to 5 MB each</span>
            </div>
            <UploadZone accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" onFiles={addFiles} />
            {files.length > 0 && (
              <ul className={styles.files}>
                {files.map(({ key, file, error }) => {
                  const failed = failedUploads.includes(file.name);
                  const problem = error ?? (failed ? "Didn't upload. Try again from the habit page." : null);
                  return (
                    <li key={key} className={cx(styles.file, problem && styles.fileBad)}>
                      <div className={styles.fileInfo}>
                        <div className={styles.fileTop}>
                          <span className={styles.fileName}>{file.name}</span>
                          <span className={problem ? styles.statusBad : styles.statusOk}>
                            {error?.startsWith("Only") ? "Not allowed" : problem ? formatBytes(file.size) : `${formatBytes(file.size)} · Ready`}
                          </span>
                        </div>
                        {problem ? <span className={styles.fileError}>{problem}</span> : <span className={styles.bar} />}
                      </div>
                      <button type="button" className={styles.remove} aria-label={`Remove ${file.name}`}
                        onClick={() => setFiles((all) => all.filter((f) => f.key !== key))}>
                        <Icon name="close" size={16} strokeWidth={2.2} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </DialogBody>

      <DialogFooter hint="Press Esc to close">
        {saved ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Planting…" : habit ? "Save changes" : "Plant habit"}
            </Button>
          </>
        )}
      </DialogFooter>
    </form>
  );
}
