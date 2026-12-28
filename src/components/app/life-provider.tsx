"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { PrimaryButton, IconButton } from "@/components/ui/button";
import { api, apiList } from "@/lib/api-client";
import { addDays, dayKey, fromDayKey, streakLength } from "@/lib/dates";
import * as views from "@/lib/life-views";
import type {
  Energy, GoalRecord, HabitLogRecord, HabitRecord, JournalRecord, Mood, TaskBucket, TaskRecord,
  TransactionRecord,
} from "@/types/life";

interface Data {
  tasks: TaskRecord[];
  habits: HabitRecord[];
  logs: HabitLogRecord[];
  journals: JournalRecord[];
  transactions: TransactionRecord[];
  goals: GoalRecord[];
}

async function fetchData(): Promise<Data> {
  const [tasks, habits, logs, journals, transactions, goals] = await Promise.all([
    apiList<TaskRecord>("tasks"),
    apiList<HabitRecord>("habits"),
    apiList<HabitLogRecord>("habit-logs"),
    apiList<JournalRecord>("journals"),
    apiList<TransactionRecord>("transactions"),
    apiList<GoalRecord>("goals"),
  ]);
  return { tasks, habits, logs, journals, transactions, goals };
}

const replace = <T extends { id: string }>(rows: T[], next: T) =>
  rows.some((r) => r.id === next.id) ? rows.map((r) => (r.id === next.id ? next : r)) : [...rows, next];

function useLifeStore(data: Data, setData: React.Dispatch<React.SetStateAction<Data | null>>, reload: () => Promise<void>) {
  const [error, setError] = useState("");
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const now = new Date();
  const today = dayKey(now);
  const feeling = views.todaysFeeling(data.journals, now);
  /** Due at the end of the chosen local day. */
  const endOfDay = (date: Date) => {
    date.setHours(23, 59, 0, 0);
    return date.toISOString();
  };

  /** A check-in row created since load, remembered with its day. */
  const created = useRef<{ day: string; id: string } | null>(null);

  /** Writes run one at a time, so quick repeated taps reach the server in order. */
  const enqueue = <T,>(job: () => Promise<T>) => {
    const next = queue.current.then(job);
    queue.current = next.catch(() => {});
    return next;
  };

  const update = (change: (d: Data) => Partial<Data>) => setData((d) => d && { ...d, ...change(d) });

  const fail = (reason: unknown) =>
    setError(`Not saved: ${reason instanceof Error ? reason.message : "something went wrong"}`);

  /** For taps: the screen has already changed; reload the truth if saving fails. */
  const save = (job: () => Promise<unknown>) => {
    setError("");
    enqueue(job).catch((reason) => {
      fail(reason);
      enqueue(reload).catch(() => {});
    });
  };

  /** For forms: resolves false on failure so the form keeps what was typed. */
  const create = (job: () => Promise<unknown>) => {
    setError("");
    return enqueue(job).then(
      () => true,
      (reason) => {
        fail(reason);
        return false;
      },
    );
  };

  function checkIn(mood: Mood | null, energy: Energy | null) {
    const value = views.encodeFeeling(mood, energy);
    const draft = feeling.checkInId ?? "pending-check-in";
    update((d) => {
      const existing = d.journals.find((j) => j.id === draft);
      const row = existing ?? { id: draft, title: views.CHECK_IN_TITLE, content: null, mood: null, createdAt: new Date().toISOString() };
      return { journals: replace(d.journals, { ...row, mood: value }) };
    });
    save(async () => {
      const saved = feeling.checkInId === "pending-check-in" ? undefined : feeling.checkInId;
      const id = created.current?.day === today ? created.current.id : saved;
      const row = id
        ? await api<JournalRecord>(`journals/${id}`, "PATCH", { mood: value })
        : await api<JournalRecord>("journals", "POST", { title: views.CHECK_IN_TITLE, mood: value });
      created.current = { day: today, id: row.id };
      // Only swap the placeholder id: a later tap may already show a newer mood.
      update((d) => ({ journals: d.journals.map((j) => (j.id === "pending-check-in" ? { ...j, id: row.id } : j)) }));
    });
  }

  const expenses = views.expenseViews(data.transactions, today);
  const incomes = views.incomeViews(data.transactions, now);
  const incomeCents = views.totalTransactionCents(data.transactions, "income");
  const totalSpentCents = views.totalTransactionCents(data.transactions, "expense");
  const spentCents = expenses.reduce((sum, e) => sum + e.cents, 0);
  const reflectionDays = new Set(
    data.journals.filter((j) => j.content).map((j) => dayKey(new Date(j.createdAt))),
  );

  return {
    now,
    error,
    clearError: () => setError(""),
    tasks: views.taskViews(data.tasks, now),
    habits: views.habitViews(data.habits, data.logs, now),
    weeklyRate: views.weeklyRate(data.habits, data.logs, now),
    goals: views.goalViews(data.goals),
    entries: views.entryViews(data.journals, now),
    reflectionStreak: streakLength(reflectionDays, now),
    mood: feeling.mood,
    energy: feeling.energy,
    expenses,
    incomes,
    incomeCents,
    totalSpentCents,
    spentCents,
    leftCents: incomeCents + views.DAILY_CAP_CENTS - totalSpentCents,

    setMood: (mood: Mood) => checkIn(mood, feeling.energy),
    setEnergy: (energy: Energy) => checkIn(feeling.mood, energy),

    toggleTask(id: string) {
      const completed = !data.tasks.find((t) => t.id === id)?.completed;
      update((d) => ({ tasks: d.tasks.map((t) => (t.id === id ? { ...t, completed } : t)) }));
      save(() => api(`tasks/${id}`, "PATCH", { completed }));
    },

    toggleHabit(habitId: string) {
      const find = (logs: HabitLogRecord[]) => logs.find((l) => l.habitId === habitId && l.logDate === today);
      const current = find(data.logs);
      const completed = !current?.completed;
      const pending = `pending-${habitId}-${today}`;
      update((d) => ({
        logs: replace(d.logs, { ...(find(d.logs) ?? { id: pending, habitId, logDate: today }), completed }),
      }));
      save(async () => {
        // Look the row up again: an earlier queued tap may have just created it.
        const [existing] = await apiList<HabitLogRecord>("habit-logs", { habitId, logDate: today });
        const row = existing
          ? await api<HabitLogRecord>(`habit-logs/${existing.id}`, "PATCH", { completed })
          : await api<HabitLogRecord>("habit-logs", "POST", { habitId, logDate: today, completed });
        update((d) => ({ logs: d.logs.map((l) => (l.id === pending ? { ...l, id: row.id } : l)) }));
      });
    },

    addTask: (title: string, bucket: TaskBucket) =>
      create(async () => {
        const dueDate = endOfDay(addDays(new Date(), bucket === "today" ? 0 : 1));
        const row = await api<TaskRecord>("tasks", "POST", { title, dueDate });
        update((d) => ({ tasks: [...d.tasks, row] }));
      }),

    /** dueDay: undefined keeps the date, "" clears it. */
    updateTask: (id: string, title: string, dueDay: string | undefined) =>
      create(async () => {
        const due = dueDay === undefined ? {} : { dueDate: dueDay ? endOfDay(fromDayKey(dueDay)) : null };
        const row = await api<TaskRecord>(`tasks/${id}`, "PATCH", { title, ...due });
        update((d) => ({ tasks: replace(d.tasks, row) }));
      }),

    deleteTask: (id: string) =>
      create(async () => {
        await api(`tasks/${id}`, "DELETE");
        update((d) => ({ tasks: d.tasks.filter((t) => t.id !== id) }));
      }),

    renameHabit: (id: string, title: string) =>
      create(async () => {
        const row = await api<HabitRecord>(`habits/${id}`, "PATCH", { title });
        update((d) => ({ habits: replace(d.habits, row) }));
      }),

    deleteHabit: (id: string) =>
      create(async () => {
        await api(`habits/${id}`, "DELETE");
        update((d) => ({
          habits: d.habits.filter((h) => h.id !== id),
          logs: d.logs.filter((l) => l.habitId !== id),
        }));
      }),

    updateExpense: (id: string, note: string, cents: number) =>
      create(async () => {
        const row = await api<TransactionRecord>(`transactions/${id}`, "PATCH", {
          amount: (cents / 100).toFixed(2),
          description: note,
        });
        update((d) => ({ transactions: replace(d.transactions, row) }));
      }),

    deleteExpense: (id: string) =>
      create(async () => {
        await api(`transactions/${id}`, "DELETE");
        update((d) => ({ transactions: d.transactions.filter((t) => t.id !== id) }));
      }),

    addHabit: (title: string) =>
      create(async () => {
        const row = await api<HabitRecord>("habits", "POST", { title });
        update((d) => ({ habits: [...d.habits, row] }));
      }),

    addExpense: (note: string, cents: number) =>
      create(async () => {
        const row = await api<TransactionRecord>("transactions", "POST", {
          type: "expense",
          amount: (cents / 100).toFixed(2),
          description: note,
          transactionDate: dayKey(new Date()),
        });
        update((d) => ({ transactions: [...d.transactions, row] }));
      }),

    addIncome: (note: string, cents: number, transactionDate?: string) =>
      create(async () => {
        const row = await api<TransactionRecord>("transactions", "POST", {
          type: "income",
          category: "Payroll",
          amount: (cents / 100).toFixed(2),
          description: note,
          transactionDate: transactionDate || dayKey(new Date()),
        });
        update((d) => ({ transactions: [...d.transactions, row] }));
      }),

    addEntry: (content: string) =>
      create(async () => {
        const mood = views.encodeFeeling(feeling.mood, feeling.energy);
        const row = await api<JournalRecord>("journals", "POST", { title: "Reflection", content, mood });
        update((d) => ({ journals: [...d.journals, row] }));
      }),

    addGoal: (title: string, progress: number, targetDate: string | null) =>
      create(async () => {
        const row = await api<GoalRecord>("goals", "POST", { title, progress, targetDate });
        update((d) => ({ goals: [...d.goals, row] }));
      }),

    setGoalProgress: (id: string, progress: number) =>
      create(async () => {
        const row = await api<GoalRecord>(`goals/${id}`, "PATCH", { progress });
        update((d) => ({ goals: replace(d.goals, row) }));
      }),
  };
}

const LifeContext = createContext<ReturnType<typeof useLifeStore> | null>(null);

function Store({
  data,
  setData,
  reload,
  children,
}: {
  data: Data;
  setData: React.Dispatch<React.SetStateAction<Data | null>>;
  reload: () => Promise<void>;
  children: React.ReactNode;
}) {
  const store = useLifeStore(data, setData, reload);
  return (
    <LifeContext.Provider value={store}>
      {store.error && (
        <div role="alert" className="fixed left-1/2 top-0 z-50 flex w-full max-w-[390px] -translate-x-1/2 items-center justify-between gap-gutter-sm border-b-2 border-error bg-surface px-page-margin">
          <span className="text-body-md text-error">{store.error}</span>
          <IconButton icon="close" label="Dismiss" onClick={store.clearError} />
        </div>
      )}
      {children}
    </LifeContext.Provider>
  );
}

/** Loads the signed-in user's data once and shares it between the screens. */
export function LifeProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => setData(await fetchData()), []);

  const load = useCallback(() => {
    fetchData().then(setData, () => setFailed(true));
  }, []);

  useEffect(load, [load]);

  if (data) {
    return (
      <Store data={data} setData={setData} reload={reload}>
        {children}
      </Store>
    );
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-gutter-md px-page-margin text-body-md text-on-surface-variant">
      {failed ? (
        <>
          <p role="alert">Couldn&apos;t load your notebook.</p>
          <PrimaryButton
            onClick={() => {
              setFailed(false);
              load();
            }}
          >
            Try again
          </PrimaryButton>
        </>
      ) : (
        <p role="status">Opening your notebook…</p>
      )}
    </main>
  );
}

export function useLife() {
  const life = useContext(LifeContext);
  if (!life) throw new Error("useLife must be used inside <LifeProvider>");
  return life;
}
