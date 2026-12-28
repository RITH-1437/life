// Pure functions that turn API rows into what the screens display.
import { addDays, clockTime, dayKey, formatDate, fromDayKey, shortDate, streakLength } from "@/lib/dates";
import type {
  Energy, Expense, Goal, GoalRecord, Habit, HabitLogRecord, HabitRecord, Income, JournalEntry,
  JournalRecord, Mood, Task, TaskRecord, TransactionRecord,
} from "@/types/life";

export const DAILY_CAP_CENTS = 0;
export const MOODS: Mood[] = ["Calm", "Focused", "Tired", "Energized"];
export const ENERGY_LEVELS: Energy[] = ["Low", "Steady", "High"];
/** Title of the one-per-day journal row that only records mood and energy. */
export const CHECK_IN_TITLE = "Check-in";

const byCreated = <T extends { createdAt: string }>(rows: T[]) =>
  [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

export function taskViews(records: TaskRecord[], now: Date): Task[] {
  const today = dayKey(now);
  const weekAhead = dayKey(addDays(now, 6));

  return byCreated(records).flatMap((record) => {
    const done = record.completed === true;
    const due = record.dueDate ? new Date(record.dueDate) : null;
    const dueKey = due ? dayKey(due) : null;
    // Finished work from earlier days drops off the list.
    if (done && (dueKey ?? dayKey(new Date(record.createdAt))) < today) return [];

    const bucket = dueKey && dueKey > today ? "upcoming" : "today";
    const overdue = !done && dueKey !== null && dueKey < today;
    let label = "Today";
    if (due && dueKey && dueKey !== today) {
      label = dueKey > today && dueKey <= weekAhead ? formatDate(due, { weekday: "short" }) : shortDate(due);
    }
    const detail = !due ? "No due date" : overdue ? `Overdue · ${label}` : `Due ${label === "Today" ? "today" : label}`;

    return [{ id: record.id, title: record.title, bucket, detail, label: overdue ? "Overdue" : label, overdue, done, dueDay: dueKey ?? "" }];
  });
}

export function habitViews(records: HabitRecord[], logs: HabitLogRecord[], now: Date): Habit[] {
  return byCreated(records).map((record) => {
    const days = new Set(
      logs.filter((log) => log.habitId === record.id && log.completed).map((log) => log.logDate),
    );
    const streak = streakLength(days, now);
    return {
      id: record.id,
      title: record.title,
      streak,
      history: [6, 5, 4, 3, 2, 1].map((ago) => days.has(dayKey(addDays(now, -ago)))),
      done: days.has(dayKey(now)),
      isNew: streak === 0 && dayKey(new Date(record.createdAt)) === dayKey(now),
    };
  });
}

/** Share of habit-days completed over the last week, counting only days a habit existed. */
export function weeklyRate(records: HabitRecord[], logs: HabitLogRecord[], now: Date) {
  let possible = 0;
  let completed = 0;
  for (const habit of records) {
    const created = dayKey(new Date(habit.createdAt));
    for (let ago = 0; ago < 7; ago++) {
      const day = dayKey(addDays(now, -ago));
      const done = logs.some((l) => l.habitId === habit.id && l.logDate === day && l.completed);
      if (day >= created || done) possible++;
      if (done) completed++;
    }
  }
  return possible === 0 ? 0 : Math.round((completed / possible) * 100);
}

export function goalViews(records: GoalRecord[]): Goal[] {
  return byCreated(records).map((record) => {
    const progress = Math.round(Number(record.progress ?? 0));
    const target = record.targetDate ? ` · by ${shortDate(fromDayKey(record.targetDate))}` : "";
    return {
      id: record.id,
      title: record.title,
      progress,
      note: `${progress >= 100 ? "Reached" : "In progress"}${target}`,
    };
  });
}

export function expenseViews(records: TransactionRecord[], today: string): Expense[] {
  return byCreated(records)
    .reverse()
    .filter((r) => r.type === "expense" && r.transactionDate === today)
    .map((r) => ({
      id: r.id,
      note: r.description ?? "Expense",
      detail: `${r.category ?? "Expense"} · ${clockTime(new Date(r.createdAt))}`,
      cents: Math.round(Number(r.amount) * 100),
    }));
}

export function incomeViews(records: TransactionRecord[], now: Date): Income[] {
  const today = dayKey(now);
  return [...records]
    .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate) || b.createdAt.localeCompare(a.createdAt))
    .filter((r) => r.type === "income")
    .map((r) => {
      const dateLabel =
        r.transactionDate === today ? "Today" : shortDate(fromDayKey(r.transactionDate));
      return {
        id: r.id,
        note: r.description ?? "Payroll",
        detail: `${r.category ?? "Payroll"} · ${dateLabel}`,
        cents: Math.round(Number(r.amount) * 100),
      };
    });
}

export function totalTransactionCents(records: TransactionRecord[], type: "income" | "expense") {
  return records
    .filter((r) => r.type === type)
    .reduce((sum, r) => sum + Math.round(Number(r.amount) * 100), 0);
}

// The journals table has no energy column, so both are stored in `mood`: "Calm · Steady".
export const encodeFeeling = (mood: Mood | null, energy: Energy | null) =>
  [mood, energy].filter(Boolean).join(" · ") || null;

export function decodeFeeling(value: string | null) {
  const parts = value?.split(" · ") ?? [];
  return {
    mood: MOODS.find((m) => parts.includes(m)) ?? null,
    energy: ENERGY_LEVELS.find((e) => parts.includes(e)) ?? null,
  };
}

export function entryViews(records: JournalRecord[], now: Date): JournalEntry[] {
  return byCreated(records)
    .reverse()
    .flatMap((r) => {
      if (!r.content) return [];
      const created = new Date(r.createdAt);
      const day =
        dayKey(created) === dayKey(now)
          ? "Today"
          : formatDate(created, { weekday: "short", month: "short", day: "numeric" });
      return [{ id: r.id, when: `${day} · ${clockTime(created)}`, tag: r.mood ?? "", note: r.content }];
    });
}

/** Today's mood and energy: from the check-in row, else the latest reflection. */
export function todaysFeeling(records: JournalRecord[], now: Date) {
  const todays = byCreated(records).reverse().filter((r) => dayKey(new Date(r.createdAt)) === dayKey(now));
  const checkIn = todays.find((r) => r.title === CHECK_IN_TITLE && !r.content);
  return { checkInId: checkIn?.id, ...decodeFeeling((checkIn ?? todays[0])?.mood ?? null) };
}
