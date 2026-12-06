import type { Milestone } from '../domain/streak';

/** Wumbo poses in burrow-fe/public/illustrations. */
type Pose = 'worried' | 'digging' | 'reading-map' | 'holding-gem';

export interface Email {
  to: string;
  subject: string;
  pose: Pose;
  heading: string;
  intro: string;
  items?: string[];
  outro?: string;
}

interface Recipient {
  email: string;
  name: string;
}

const firstName = (user: Recipient) => user.name.split(' ')[0];
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const dueTomorrowEmail = (
  user: Recipient,
  habits: { name: string; dueTime: string | null }[],
): Email => ({
  to: user.email,
  subject: `Due tomorrow: ${plural(habits.length, 'habit')}`,
  pose: 'worried',
  heading: "Wumbo's a little worried.",
  intro: `${firstName(user)}, these are due tomorrow. A little planning tonight keeps the tunnel open.`,
  items: habits.map((h) =>
    h.dueTime ? `${h.name} · by ${h.dueTime}` : h.name,
  ),
});

export const dailySummaryEmail = (
  user: Recipient,
  habits: { name: string; streak: number }[],
): Email => ({
  to: user.email,
  subject: `${plural(habits.length, 'habit')} still waiting today`,
  pose: 'digging',
  heading: `Hi ${firstName(user)}, here's today.`,
  intro: 'Still waiting for a tend:',
  items: habits.map((h) =>
    h.streak > 0
      ? `${h.name} · ${h.streak} days deep`
      : `${h.name} · ready for a fresh start`,
  ),
});

export function weeklyReportEmail(
  user: Recipient,
  week: {
    done: number;
    due: number;
    bestDay: number | null; // Mon = 0
    deepest: { name: string; streak: number } | null;
  },
): Email {
  const pct = Math.round((week.done / week.due) * 100);
  const items = [`Tended ${week.done} of ${week.due} (${pct}%)`];
  if (week.bestDay !== null) items.push(`Best day: ${WEEKDAYS[week.bestDay]}`);
  if (week.deepest)
    items.push(
      `Deepest dig: ${week.deepest.name} · ${week.deepest.streak} days`,
    );
  return {
    to: user.email,
    subject: `Your week in the burrow: ${pct}%`,
    pose: 'reading-map',
    heading: 'Your weekly burrow report',
    intro: `Here's your week, ${firstName(user)}.`,
    items,
    outro:
      pct >= 80
        ? 'A deep week. Wumbo is impressed.'
        : pct >= 50
          ? 'Steady digging. Keep the tunnel going.'
          : "Every burrow has soft soil. Next week's a fresh tunnel.",
  };
}

// Same words as the celebration toast on the Today page.
const MILESTONES: Record<Milestone, { days: number; place: string }> = {
  ROOTS: { days: 7, place: 'grew roots' },
  FOSSIL: { days: 30, place: 'reached the fossil layer' },
  CRYSTAL: { days: 100, place: 'reached the crystal cave' },
};

export function milestoneEmail(
  user: Recipient,
  habitName: string,
  milestone: Milestone,
): Email {
  const { days, place } = MILESTONES[milestone];
  return {
    to: user.email,
    subject: `${days} days deep!`,
    pose: 'holding-gem',
    heading: `${days} days deep!`,
    intro: `${habitName} ${place}.`,
    outro: 'Wumbo dug up a gem for you. Keep going.',
  };
}

// Habit and user names are user input: escape them before they go into HTML.
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Plain text plus a small HTML page in the app's colors, with Wumbo on top. */
export function render(email: Email, web: string) {
  const items = email.items ?? [];
  const text = [
    email.heading,
    '',
    email.intro,
    ...items.map((i) => `- ${i}`),
    '',
    email.outro ?? '',
    `Open your burrow: ${web}/today`,
  ]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
  const list = items.length
    ? `<ul style="padding-left:20px;margin:0 0 16px">${items.map((i) => `<li style="margin:6px 0">${esc(i)}</li>`).join('')}</ul>`
    : '';
  const html = `<div style="background:#FEF5E4;padding:32px 16px;font-family:Inter,Arial,sans-serif;color:#1C1917">
<div style="max-width:520px;margin:0 auto;background:#FFFDF8;border:1px solid #EFE6D4;border-radius:16px;padding:28px">
<img src="${web}/illustrations/wumbo-${email.pose}.svg" width="80" height="80" alt="Wumbo">
<h1 style="font-size:22px;margin:12px 0 8px">${esc(email.heading)}</h1>
<p style="color:#3A3430;margin:0 0 12px">${esc(email.intro)}</p>
${list}${email.outro ? `<p style="color:#3A3430">${esc(email.outro)}</p>` : ''}
<p style="margin:24px 0"><a href="${web}/today" style="background:#1F6BFF;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:600">Open your burrow</a></p>
<p style="color:#6E665F;font-size:12px;margin:0">Turn these emails off any time in <a href="${web}/settings#notifications" style="color:#1F6BFF">Settings</a>.</p>
</div></div>`;
  return { to: email.to, subject: email.subject, text, html };
}
