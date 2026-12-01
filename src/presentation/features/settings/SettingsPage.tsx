"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useCurrentUser, useLogout } from "@/application/auth/hooks";
import { passwordSchema, profileSchema, type PasswordForm, type ProfileForm } from "@/application/settings/schemas";
import { useChangePassword, useDeleteAccount, useRemoveAvatar, useUpdateMe, useUploadAvatar } from "@/application/settings/hooks";
import { avatarError } from "@/domain/attachments";
import type { UserSettings } from "@/domain/entities";
import { ApiError } from "@/infrastructure/api/client";
import { Avatar } from "@/presentation/components/ui/Avatar";
import { Button } from "@/presentation/components/ui/Button";
import { Field, fieldAria, Input, Select, Textarea } from "@/presentation/components/ui/Field";
import { Switch } from "@/presentation/components/ui/Switch";
import { formatBytes, formatTime } from "@/presentation/lib/format";
import styles from "./Settings.module.css";

type Toggle = keyof Pick<UserSettings, "notifyDueTomorrow" | "notifyDailySummary" | "notifyWeekly" | "notifyMilestones" | "notifyCheers" | "showInNeighbors" | "allowCheers">;

const REMINDERS: { key: Toggle; title: string; desc: string }[] = [
  { key: "notifyDueTomorrow", title: "Due tomorrow", desc: "One day before a habit is due, so you can plan for it." },
  { key: "notifyDailySummary", title: "Daily summary", desc: "Today's pending habits and how deep your streaks are." },
  { key: "notifyWeekly", title: "Weekly burrow report", desc: "Every Sunday: your week in numbers, plus Wumbo’s note." },
  { key: "notifyMilestones", title: "Milestones", desc: "When a streak reaches a new layer." },
  { key: "notifyCheers", title: "Cheers from neighbors", desc: "When someone cheers one of your habits." },
];
const PRIVACY: { key: Toggle; title: string; desc: string }[] = [
  { key: "showInNeighbors", title: "Show me in Neighbors", desc: "Other users can find your profile and public habits." },
  { key: "allowCheers", title: "Allow cheers", desc: "Neighbors can cheer your public habits." },
];
const SUMMARY_TIMES = ["07:00", "08:00", "12:00", "18:00", "20:00", "21:00"];

export function SettingsPage() {
  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.lead}>Your burrow, your rules.</p>
      </div>
      <ProfileSection />
      <RemindersSection />
      <PrivacySection />
      <AccountSection />
    </div>
  );
}

function ProfileSection() {
  const user = useCurrentUser();
  const update = useUpdateMe();
  const upload = useUploadAvatar();
  const remove = useRemoveAvatar();
  const fileInput = useRef<HTMLInputElement>(null);
  const [avatarNote, setAvatarNote] = useState<{ text: string; tone: "muted" | "ok" | "bad" } | null>(null);
  const [saved, setSaved] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isDirty }, reset } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, username: user.username, email: user.email, bio: user.bio },
  });

  const onSubmit = handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: (u) => {
        reset({ name: u.name, username: u.username, email: u.email, bio: u.bio });
        setSaved(true);
      },
      onError: (error) => {
        if (error instanceof ApiError && (error.field === "email" || error.field === "username")) setError(error.field, { message: error.message });
      },
    }),
  );

  const pickPhoto = (file: File | undefined) => {
    if (!file) return;
    const problem = avatarError(file);
    if (problem) {
      setAvatarNote({ tone: "bad", text: problem.status === 413 ? `${file.name} is ${formatBytes(file.size)}. ${problem.message}` : problem.message });
      return;
    }
    upload.mutate(file, {
      onSuccess: () => setAvatarNote({ tone: "ok", text: `${file.name} uploaded (${formatBytes(file.size)}). Looking sharp.` }),
      onError: (e) => setAvatarNote({ tone: "bad", text: e.message }),
    });
  };

  return (
    <section id="profile" aria-label="Profile" className={styles.card}>
      <h2 className={styles.cardTitle}>Profile</h2>
      <div className={styles.avatarRow}>
        <span className={styles.avatar}><Avatar name={user.name} seed={user.username} src={user.avatarUrl} size={80} /></span>
        <div className={styles.avatarSide}>
          <div className={styles.buttons}>
            <Button variant="secondary" size="sm" onClick={() => fileInput.current?.click()} disabled={upload.isPending}>
              {upload.isPending ? "Uploading…" : "Upload new photo"}
            </Button>
            {user.avatarUrl && (
              <Button variant="danger" size="sm" disabled={remove.isPending}
                onClick={() => remove.mutate(undefined, { onSuccess: () => setAvatarNote({ tone: "muted", text: "Photo removed. Showing your initial instead." }) })}>
                Remove
              </Button>
            )}
          </div>
          <span className={styles.avatarNote} data-tone={avatarNote?.tone ?? "muted"} role={avatarNote ? "status" : undefined}>
            {avatarNote?.text ?? "JPG, PNG or WebP · square works best · up to 2 MB"}
          </span>
          <input ref={fileInput} type="file" hidden accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate className={styles.form} onChange={() => setSaved(false)}>
        <div className={styles.row2}>
          <Field id="sname" label="Full name" error={errors.name?.message}>
            <Input autoComplete="name" {...fieldAria("sname", errors.name?.message)} {...register("name")} />
          </Field>
          <Field id="suser" label="Username" error={errors.username?.message}>
            <Input autoComplete="username" {...fieldAria("suser", errors.username?.message)} {...register("username")} />
          </Field>
        </div>
        <Field id="semail" label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="email" {...fieldAria("semail", errors.email?.message)} {...register("email")} />
        </Field>
        <Field id="sbio" label="Bio" error={errors.bio?.message}>
          <Textarea {...fieldAria("sbio", errors.bio?.message)} {...register("bio")} />
        </Field>
        {update.error && !(update.error instanceof ApiError && update.error.field) && <p role="alert" className={styles.error}>{update.error.message}</p>}
        <div className={styles.saveRow}>
          {saved && !isDirty && <span role="status" className={styles.saved}>Saved</span>}
          <Button type="submit" disabled={update.isPending}>{update.isPending ? "Saving…" : "Save profile"}</Button>
        </div>
      </form>
    </section>
  );
}

/** A labelled switch row that saves immediately. */
function ToggleRow({ setting, title, desc }: { setting: Toggle; title: string; desc: string }) {
  const user = useCurrentUser();
  const update = useUpdateMe();
  const id = `sw-${setting}`;
  return (
    <div className={styles.toggleRow}>
      <div className={styles.toggleText}>
        <span id={id} className={styles.toggleTitle}>{title}</span>
        <span className={styles.toggleDesc}>{desc}</span>
      </div>
      <Switch checked={user[setting]} labelledBy={id} onChange={(on) => update.mutate({ [setting]: on })} />
    </div>
  );
}

function RemindersSection() {
  const user = useCurrentUser();
  const update = useUpdateMe();
  const times = SUMMARY_TIMES.includes(user.dailySummaryTime) ? SUMMARY_TIMES : [...SUMMARY_TIMES, user.dailySummaryTime].sort();
  return (
    <section id="notifications" aria-label="Email reminders" className={`${styles.card} ${styles.tight}`}>
      <h2 className={styles.cardTitle}>Email reminders</h2>
      <p className={styles.cardLead}>Wumbo sends gentle nudges to {user.email}. Never more than two a day.</p>
      {REMINDERS.map((r) => <ToggleRow key={r.key} setting={r.key} title={r.title} desc={r.desc} />)}
      <div className={styles.timeRow}>
        <label htmlFor="sumtime" className={styles.toggleTitle}>Send the daily summary at</label>
        <Select id="sumtime" className={styles.timeSelect} value={user.dailySummaryTime} disabled={!user.notifyDailySummary}
          onChange={(e) => update.mutate({ dailySummaryTime: e.target.value })}>
          {times.map((t) => <option key={t} value={t}>{formatTime(t)}</option>)}
        </Select>
      </div>
      {update.error && <p role="alert" className={styles.error}>{update.error.message}</p>}
    </section>
  );
}

function PrivacySection() {
  const user = useCurrentUser();
  const update = useUpdateMe();
  const options = [
    { value: "PUBLIC", title: "Public", desc: "Neighbors can see and cheer them. Only you can tend." },
    { value: "PRIVATE", title: "Private", desc: "Only you can see them. You can change each habit later." },
  ] as const;
  return (
    <section id="privacy" aria-label="Privacy" className={`${styles.card} ${styles.tight}`}>
      <h2 className={styles.cardTitle}>Privacy</h2>
      <fieldset className={styles.visibility}>
        <legend className={styles.toggleTitle}>New habits are</legend>
        <div className={styles.visOptions}>
          {options.map((o) => (
            <button key={o.value} type="button" aria-pressed={user.defaultVisibility === o.value} className={styles.visOption}
              onClick={() => update.mutate({ defaultVisibility: o.value })}>
              <span className={styles.visTitle}>{o.title}</span>
              <span className={styles.visDesc}>{o.desc}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {PRIVACY.map((r) => <ToggleRow key={r.key} setting={r.key} title={r.title} desc={r.desc} />)}
    </section>
  );
}

function AccountSection() {
  const change = useChangePassword();
  const logout = useLogout();
  const remove = useDeleteAccount();
  const [confirming, setConfirming] = useState(false);
  const { register, handleSubmit, setError, reset, formState: { errors } } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });

  const onSubmit = handleSubmit((values) =>
    change.mutate(values, {
      onSuccess: () => reset(),
      onError: (error) => {
        if (error instanceof ApiError && error.field === "currentPassword") setError("currentPassword", { message: error.message });
      },
    }),
  );

  return (
    <section id="account" aria-label="Account" className={styles.card}>
      <div className={styles.accountHead}>
        <h2 className={styles.cardTitle}>Account</h2>
        <Button variant="secondary" size="sm" onClick={() => logout.mutate()} disabled={logout.isPending}>Log out</Button>
      </div>
      <form onSubmit={onSubmit} noValidate className={styles.form}>
        <div className={styles.row2}>
          <Field id="pwold" label="Current password" error={errors.currentPassword?.message}>
            <Input type="password" autoComplete="current-password" placeholder="••••••••" {...fieldAria("pwold", errors.currentPassword?.message)} {...register("currentPassword")} />
          </Field>
          <Field id="pwnew" label="New password" error={errors.newPassword?.message}>
            <Input type="password" autoComplete="new-password" placeholder="At least 8 characters" {...fieldAria("pwnew", errors.newPassword?.message)} {...register("newPassword")} />
          </Field>
        </div>
        <div className={styles.buttons}>
          <Button type="submit" variant="secondary" size="sm" disabled={change.isPending}>{change.isPending ? "Updating…" : "Update password"}</Button>
          {change.isSuccess && <span role="status" className={styles.saved}>Password updated.</span>}
        </div>
      </form>

      <div className={styles.danger}>
        <div className={styles.dangerRow}>
          <div className={styles.toggleText}>
            <b className={styles.dangerTitle}>Delete account</b>
            <span className={styles.dangerDesc}>Removes your habits, history and files. Neighbors&apos; cheers go too.</span>
          </div>
          <Button variant="danger" size="sm" onClick={() => setConfirming(true)} aria-expanded={confirming}>Delete account</Button>
        </div>
        {confirming && (
          <div role="alertdialog" aria-label="Confirm account deletion" className={styles.confirm}>
            <span>This can&apos;t be undone. Wumbo will miss you.</span>
            <div className={styles.buttons}>
              <Button variant="secondary" size="sm" onClick={() => setConfirming(false)} autoFocus>Keep my burrow</Button>
              <button type="button" className={styles.deleteForever} onClick={() => remove.mutate()} disabled={remove.isPending}>
                {remove.isPending ? "Deleting…" : "Delete forever"}
              </button>
            </div>
            {remove.error && <p role="alert" className={styles.error}>{remove.error.message}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
