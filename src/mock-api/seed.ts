import { addDays, todayIn, type ISODate } from "@/domain/date";
import type { Category, Cheer, CheckIn, Follow, Habit, HabitStatus, Priority, Visibility } from "@/domain/entities";
import { isScheduled } from "@/domain/streak";
import type { Db, UserRecord, WinRecord } from "./db";
import { hashPassword } from "./password";

/** Every seeded account logs in with this password, e.g. rafi@student.ac.id / burrow123. */
export const DEMO_PASSWORD = "burrow123";

interface HabitSpec {
  name: string;
  category: Category;
  streak: number; // current streak to generate, including today when doneToday
  days?: number[]; // weekdays (0 = Mon); omitted = every day
  dueTime?: string;
  priority?: Priority;
  visibility?: Visibility;
  status?: HabitStatus;
  doneToday?: boolean;
  startDaysAgo?: number; // defaults to the user's join date
  gap?: number; // scheduled days missed right before the current run (default 1)
  bestRun?: { endDaysAgo: number; length: number }; // an older, longer run (personal best)
  description?: string;
  extraCheers?: number; // cheers from people outside the seed, so counts look like the mockups
}

interface PersonSpec {
  username: string;
  name: string;
  city: string;
  bio: string;
  interests: Category[];
  joined: ISODate;
  extraFollowers?: number;
  habits: HabitSpec[];
}

const RAFI: PersonSpec = {
  username: "rafi",
  name: "Rafi Pratama",
  city: "Jakarta",
  bio: "Informatics student. Reading more, scrolling less. Wumbo's biggest fan.",
  interests: ["HEALTH", "LEARNING"],
  joined: "2026-05-20",
  habits: [
    { name: "Morning stretch", category: "HEALTH", dueTime: "07:30", streak: 12, startDaysAgo: 170 },
    {
      name: "Read 10 pages", category: "LEARNING", dueTime: "21:00", priority: "HIGH", streak: 29, startDaysAgo: 150,
      description: "Any book, any 10 pages. Fiction counts. Comics count if they have words.",
    },
    { name: "Journal three lines", category: "MIND", dueTime: "22:00", priority: "LOW", visibility: "PRIVATE", streak: 3, startDaysAgo: 90 },
    { name: "20-minute walk", category: "FITNESS", days: [0, 2, 4], streak: 6, startDaysAgo: 120 },
    { name: "Practice guitar", category: "CUSTOM", dueTime: "20:00", streak: 2, startDaysAgo: 60 },
    {
      name: "Drink 8 glasses", category: "HEALTH", priority: "LOW", streak: 20, doneToday: true, startDaysAgo: 130,
      bestRun: { endDaysAgo: 60, length: 41 },
    },
    { name: "Meditate 5 minutes", category: "MIND", dueTime: "06:45", visibility: "PRIVATE", status: "PAUSED", streak: 0, gap: 14, startDaysAgo: 140 },
    { name: "Learn 10 Japanese words", category: "LEARNING", priority: "HIGH", streak: 15, startDaysAgo: 80 },
    { name: "Stretch before bed", category: "HEALTH", dueTime: "22:30", priority: "LOW", visibility: "PRIVATE", streak: 8, startDaysAgo: 50 },
    { name: "Call mom", category: "CUSTOM", days: [6], priority: "HIGH", visibility: "PRIVATE", streak: 4, startDaysAgo: 110 },
    { name: "No phone after 11 PM", category: "MIND", visibility: "PRIVATE", status: "ARCHIVED", streak: 0, gap: 40, startDaysAgo: 175 },
    { name: "Push-ups", category: "FITNESS", days: [1, 3, 5], streak: 9, startDaysAgo: 100 },
  ],
};

const NEIGHBORS: PersonSpec[] = [
  {
    username: "nadia", name: "Nadia Putri", city: "Bandung", bio: "Morning runner, slow reader, fast tea drinker.",
    interests: ["FITNESS", "LEARNING"], joined: "2026-08-14", extraFollowers: 127,
    habits: [
      { name: "Morning run", category: "FITNESS", dueTime: "06:00", streak: 45, doneToday: true, extraCheers: 24 },
      { name: "Read 20 pages", category: "LEARNING", streak: 31, extraCheers: 12 },
      { name: "Stretch after runs", category: "HEALTH", streak: 6, doneToday: true, startDaysAgo: 7, extraCheers: 5 },
      { name: "Gratitude list", category: "MIND", days: [0, 2, 4], streak: 9, extraCheers: 8 },
      { name: "No sugar in tea", category: "HEALTH", streak: 14, extraCheers: 3 },
      { name: "Sleep by 11", category: "MIND", visibility: "PRIVATE", streak: 4 },
      { name: "Budget check", category: "CUSTOM", visibility: "PRIVATE", streak: 3 },
    ],
  },
  {
    username: "bima", name: "Bima Santoso", city: "Jakarta", bio: "Trying to read before bed instead of scrolling. Day by day.",
    interests: ["LEARNING", "MIND"], joined: "2026-07-01", extraFollowers: 63,
    habits: [
      { name: "No phone in bed", category: "MIND", streak: 38, doneToday: true, extraCheers: 9 },
      { name: "Read before bed", category: "LEARNING", streak: 30, doneToday: true, extraCheers: 11 },
      { name: "Journal", category: "MIND", streak: 11 },
      { name: "Duolingo lesson", category: "LEARNING", streak: 7 },
      { name: "Water the plants", category: "CUSTOM", visibility: "PRIVATE", streak: 2 },
    ],
  },
  {
    username: "sari", name: "Sari Wulandari", city: "Yogyakarta", bio: "Learning Korean one word at a time. Fighting!",
    interests: ["LEARNING"], joined: "2026-09-10", extraFollowers: 41,
    habits: [
      { name: "Korean flashcards", category: "LEARNING", streak: 12, doneToday: true, extraCheers: 4 },
      { name: "Learn Korean", category: "LEARNING", streak: 0, startDaysAgo: 0, extraCheers: 2 },
      { name: "Evening walk", category: "FITNESS", streak: 5 },
      { name: "Journal", category: "MIND", visibility: "PRIVATE", streak: 3 },
    ],
  },
  {
    username: "dimas", name: "Dimas Prakoso", city: "Surabaya", bio: "Gym three times a week. Stretching every day (trying).",
    interests: ["FITNESS", "HEALTH"], joined: "2026-06-20", extraFollowers: 57,
    habits: [
      { name: "Gym", category: "FITNESS", days: [0, 2, 4], streak: 18, extraCheers: 6 },
      { name: "Daily stretch", category: "HEALTH", streak: 9, doneToday: true },
      { name: "Push-ups", category: "FITNESS", streak: 12 },
      { name: "Protein breakfast", category: "HEALTH", streak: 6 },
      { name: "Foam roll", category: "FITNESS", streak: 4 },
      { name: "Sleep by 11", category: "HEALTH", visibility: "PRIVATE", streak: 3 },
    ],
  },
  {
    username: "ayu", name: "Ayu Lestari", city: "Denpasar", bio: "Journaling, yoga and drinking way more water.",
    interests: ["MIND", "HEALTH"], joined: "2026-03-05", extraFollowers: 210,
    habits: [
      { name: "Journal", category: "MIND", streak: 61, doneToday: true, extraCheers: 31 },
      { name: "Drink 2 litres", category: "HEALTH", streak: 44, doneToday: true, extraCheers: 14 },
      { name: "Yoga", category: "HEALTH", streak: 25 },
      { name: "Meditate", category: "MIND", streak: 19 },
      { name: "Skincare", category: "HEALTH", streak: 15 },
      { name: "Gratitude list", category: "MIND", streak: 8 },
      { name: "No coffee after 2 PM", category: "HEALTH", streak: 5 },
      { name: "Call grandma", category: "CUSTOM", days: [6], visibility: "PRIVATE", streak: 6 },
    ],
  },
  {
    username: "rizky", name: "Rizky Hidayat", city: "Medan", bio: "Code an hour a day. Ship something every week.",
    interests: ["LEARNING", "CUSTOM"], joined: "2026-08-30", extraFollowers: 33,
    habits: [
      { name: "Code for an hour", category: "LEARNING", streak: 22, doneToday: true, extraCheers: 7 },
      { name: "Ship a side project", category: "CUSTOM", days: [4], streak: 10 },
      { name: "Read the docs", category: "LEARNING", streak: 4 },
    ],
  },
  {
    username: "maya", name: "Maya Anggraini", city: "Malang", bio: "Plant mum. Also tends habits, apparently.",
    interests: ["HEALTH", "CUSTOM"], joined: "2026-10-01", extraFollowers: 19,
    habits: [
      { name: "Water the plants", category: "CUSTOM", streak: 9, doneToday: true, extraCheers: 3 },
      { name: "Repot one plant", category: "CUSTOM", days: [5], streak: 3 },
      { name: "Morning walk", category: "HEALTH", streak: 7 },
      { name: "Drink water", category: "HEALTH", streak: 6 },
      { name: "Stretch", category: "HEALTH", streak: 2 },
    ],
  },
  {
    username: "fajar", name: "Fajar Nugroho", city: "Semarang", bio: "Push-ups, piano and being nicer to myself.",
    interests: ["FITNESS", "CUSTOM"], joined: "2026-07-15", extraFollowers: 48,
    habits: [
      { name: "Push-ups", category: "FITNESS", streak: 27, doneToday: true, extraCheers: 5 },
      { name: "Piano practice", category: "CUSTOM", streak: 19 },
      { name: "Write one kind note", category: "CUSTOM", streak: 12 },
      { name: "Pull-ups", category: "FITNESS", days: [0, 2, 4], streak: 8 },
      { name: "Plank", category: "FITNESS", streak: 6 },
      { name: "Sleep by midnight", category: "HEALTH", visibility: "PRIVATE", streak: 2 },
    ],
  },
  {
    username: "putri", name: "Putri Ramadhani", city: "Makassar", bio: "Meditation streak keeper. Calm-ish.",
    interests: ["MIND"], joined: "2026-02-01", extraFollowers: 302,
    habits: [
      { name: "Meditate 10 minutes", category: "MIND", streak: 103, doneToday: true, extraCheers: 40 },
      { name: "Breathing break", category: "MIND", streak: 16 },
    ],
  },
];

/** Deterministic pseudo-random numbers so the seed is identical on every restart. */
function seededRandom(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

/** Builds check-ins that produce exactly `spec.streak` today, with patchy older history. */
function generateCheckIns(habit: Habit, spec: HabitSpec, today: ISODate, random: () => number): CheckIn[] {
  const dates: ISODate[] = [];
  const scheduled = (d: ISODate) => isScheduled(habit, d);
  let need = spec.streak;
  if (spec.doneToday && scheduled(today) && need > 0) {
    dates.push(today);
    need--;
  }
  let day = addDays(today, -1);
  for (; need > 0 && day >= habit.startDate; day = addDays(day, -1)) {
    if (scheduled(day)) {
      dates.push(day);
      need--;
    }
  }
  // Missed days that end the older history.
  for (let missed = 0; missed < (spec.gap ?? 1) && day >= habit.startDate; day = addDays(day, -1)) {
    if (scheduled(day)) missed++;
  }
  const best = spec.bestRun && {
    end: addDays(today, -spec.bestRun.endDaysAgo),
    start: addDays(today, -spec.bestRun.endDaysAgo - spec.bestRun.length + 1),
  };
  for (; day >= habit.startDate; day = addDays(day, -1)) {
    if (!scheduled(day)) continue;
    if (best && day >= best.start && day <= best.end) dates.push(day);
    else if (best && (day === addDays(best.end, 1) || day === addDays(best.start, -1))) continue;
    else if (random() < 0.65) dates.push(day);
  }
  return dates.map((date) => ({ habitId: habit.id, date }));
}

const PLACEHOLDER_JPEG = Uint8Array.from(
  atob("/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="),
  (c) => c.charCodeAt(0),
);
const PLACEHOLDER_PDF = new TextEncoder().encode(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 100]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF",
);

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();

export function seed(): Db {
  const today = todayIn("Asia/Jakarta");
  const passwordHash = hashPassword(DEMO_PASSWORD); // hashed once, shared by all demo accounts
  const random = seededRandom(42);
  const db: Db = {
    users: [], habits: [], checkIns: [], attachments: [], files: new Map(),
    follows: [], cheers: [], wins: [], accessTokens: new Map(), refreshTokens: [],
  };

  for (const person of [RAFI, ...NEIGHBORS]) {
    const userId = `user-${person.username}`;
    const user: UserRecord = {
      id: userId,
      email: person.username === "rafi" ? "rafi@student.ac.id" : `${person.username}@burrow.local`,
      username: person.username,
      name: person.name,
      bio: person.bio,
      city: person.city,
      avatarUrl: null,
      interests: person.interests,
      timezone: "Asia/Jakarta",
      createdAt: `${person.joined}T09:00:00+07:00`,
      passwordHash,
      notifyDueTomorrow: true,
      notifyDailySummary: true,
      dailySummaryTime: "20:00",
      notifyWeekly: true,
      notifyMilestones: true,
      notifyCheers: false,
      defaultVisibility: "PUBLIC",
      showInNeighbors: true,
      allowCheers: true,
    };
    db.users.push(user);
    for (let i = 0; i < (person.extraFollowers ?? 0); i++) db.follows.push({ followerId: `ghost-${i}`, followingId: userId });

    person.habits.forEach((spec, i) => {
      const startDate = spec.startDaysAgo === undefined ? person.joined : addDays(today, -spec.startDaysAgo);
      const habit: Habit = {
        id: `${person.username}-${i + 1}`,
        userId,
        name: spec.name,
        description: spec.description ?? "",
        category: spec.category,
        priority: spec.priority ?? "MEDIUM",
        schedule: spec.days ? "DAYS" : "DAILY",
        days: spec.days ?? [],
        dueTime: spec.dueTime ?? null,
        startDate,
        visibility: spec.visibility ?? "PUBLIC",
        status: spec.status ?? "ACTIVE",
        remindDayBefore: true,
        inDailySummary: true,
        createdAt: `${startDate}T08:00:00+07:00`,
      };
      db.habits.push(habit);
      db.checkIns.push(...generateCheckIns(habit, spec, today, random));
      for (let c = 0; c < (spec.extraCheers ?? 0); c++) db.cheers.push({ userId: `ghost-${c}`, habitId: habit.id });
    });
  }

  const follow = (a: string, b: string): Follow => ({ followerId: `user-${a}`, followingId: `user-${b}` });
  db.follows.push(follow("rafi", "nadia"), follow("rafi", "bima"), follow("nadia", "rafi"), follow("bima", "rafi"), follow("sari", "rafi"));

  const cheer = (user: string, habitId: string): Cheer => ({ userId: `user-${user}`, habitId });
  db.cheers.push(cheer("nadia", "rafi-2"), cheer("bima", "rafi-2"), cheer("nadia", "rafi-1"), cheer("sari", "rafi-6"));

  const win = (id: string, user: string, habitId: string, text: string, ago: number): WinRecord => ({
    id, userId: `user-${user}`, habitId, text, at: minutesAgo(ago),
  });
  db.wins.push(
    win("w1", "nadia", "nadia-1", "tended Morning run · 45-day dig", 2),
    win("w2", "bima", "bima-2", "reached the fossil layer on Read before bed", 60),
    win("w3", "sari", "sari-2", "planted a new habit: Learn Korean", 180),
    win("w4", "bima", "bima-1", "tended No phone in bed · 38-day dig", 240),
    win("w5", "dimas", "dimas-1", "tended Gym · 18-day dig", 300),
    win("w6", "ayu", "ayu-1", "tended Journal · 61-day dig", 1_440),
    win("w7", "nadia", "nadia-2", 'finished reading "Laskar Pelangi"', 4_320),
    win("w8", "putri", "putri-1", "reached the crystal cave on Meditate 10 minutes", 4_320),
    win("w9", "nadia", "nadia-3", "planted a new habit: Stretch after runs", 10_080),
  );

  const file = (id: string, name: string, mimeType: string, size: number, daysAgo: number) =>
    db.attachments.push({ id, habitId: "rafi-2", name, mimeType, size, createdAt: `${addDays(today, -daysAgo)}T21:10:00+07:00` });
  file("att-1", "page-photo-nov-19.jpg", "image/jpeg", 2_400_000, 1);
  file("att-2", "book-cover-the-hobbit.jpg", "image/jpeg", 1_200_000, 19);
  file("att-3", "reading-log-october.pdf", "application/pdf", 340_000, 20);
  // shortcut: tiny placeholder bodies so seeded files can be downloaded; their listed sizes are the mockup's.
  db.files.set("att-1", PLACEHOLDER_JPEG);
  db.files.set("att-2", PLACEHOLDER_JPEG);
  db.files.set("att-3", PLACEHOLDER_PDF);

  return db;
}
