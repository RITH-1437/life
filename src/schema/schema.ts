import { relations, type InferInsertModel, type InferSelectModel } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// Column helpers (functions, so every table gets its own builder).
const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow();

/** Owner of a row. Deleting the user deletes the row. */
const userId = () =>
  uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

export const users = pgTable("users", {
  id: id(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: createdAt(),
});

export const goals = pgTable(
  "goals",
  {
    id: id(),
    userId: userId(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    targetDate: date("target_date"),
    // numeric values are read and written as strings, e.g. "42.50"
    progress: numeric("progress", { precision: 5, scale: 2 }).default("0"),
    status: varchar("status", { length: 50 }).default("IN_PROGRESS"),
    createdAt: createdAt(),
  },
  (t) => [index("goals_user_id_idx").on(t.userId)],
);

export const tasks = pgTable(
  "tasks",
  {
    id: id(),
    userId: userId(),
    // Optional: a task can exist without a goal, and outlives a deleted goal.
    goalId: uuid("goal_id").references(() => goals.id, { onDelete: "set null" }),
    title: varchar("title", { length: 255 }).notNull(),
    dueDate: timestamp("due_date", { withTimezone: true }),
    completed: boolean("completed").default(false),
    createdAt: createdAt(),
  },
  (t) => [
    index("tasks_user_id_idx").on(t.userId),
    index("tasks_goal_id_idx").on(t.goalId),
  ],
);

export const habits = pgTable(
  "habits",
  {
    id: id(),
    userId: userId(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    frequency: varchar("frequency", { length: 50 }).default("daily"),
    createdAt: createdAt(),
  },
  (t) => [index("habits_user_id_idx").on(t.userId)],
);

export const habitLogs = pgTable(
  "habit_logs",
  {
    id: id(),
    habitId: uuid("habit_id")
      .notNull()
      .references(() => habits.id, { onDelete: "cascade" }),
    logDate: date("log_date").notNull(),
    completed: boolean("completed").default(false),
    createdAt: createdAt(),
  },
  // One log per habit per day. This also serves as the index on habit_id.
  (t) => [unique("habit_logs_habit_id_log_date_key").on(t.habitId, t.logDate)],
);

export const journals = pgTable(
  "journals",
  {
    id: id(),
    userId: userId(),
    title: varchar("title", { length: 255 }).notNull(),
    content: text("content"),
    mood: varchar("mood", { length: 50 }),
    createdAt: createdAt(),
    // Refreshed by Drizzle on update; raw SQL updates must set it themselves.
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("journals_user_id_idx").on(t.userId)],
);

export const transactions = pgTable(
  "transactions",
  {
    id: id(),
    userId: userId(),
    // The enum only narrows the TypeScript type; the database accepts any string.
    type: varchar("type", { length: 20, enum: ["income", "expense"] }).notNull(),
    category: varchar("category", { length: 100 }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    description: text("description"),
    transactionDate: date("transaction_date").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("transactions_user_id_idx").on(t.userId)],
);

// Small table for Neon Realtime live query demo (primary key required, no RLS).
export const realtimeNotes = pgTable("realtime_notes", {
  id: id(),
  body: text("body").notNull(),
  createdAt: createdAt(),
});

export const NOTE_CATEGORIES = ["note", "activity", "password", "important"] as const;
export type NoteCategory = (typeof NOTE_CATEGORIES)[number];

/** Personal notes, activity logs, important info, and encrypted-at-rest secrets/passwords. */
export const notes = pgTable(
  "notes",
  {
    id: id(),
    userId: userId(),
    title: varchar("title", { length: 255 }).notNull(),
    category: varchar("category", { length: 50, enum: NOTE_CATEGORIES }).notNull().default("note"),
    isSecret: boolean("is_secret").notNull().default(false),
    content: text("content").notNull(),
    pinned: boolean("pinned").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("notes_user_id_idx").on(t.userId)],
);

// ---------------------------------------------------------------------------
// Relations (used by db.query.*; the foreign keys above enforce them)
// ---------------------------------------------------------------------------

export const usersRelations = relations(users, ({ many }) => ({
  goals: many(goals),
  tasks: many(tasks),
  habits: many(habits),
  journals: many(journals),
  transactions: many(transactions),
}));

export const goalsRelations = relations(goals, ({ one, many }) => ({
  user: one(users, { fields: [goals.userId], references: [users.id] }),
  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  user: one(users, { fields: [tasks.userId], references: [users.id] }),
  goal: one(goals, { fields: [tasks.goalId], references: [goals.id] }),
}));

export const habitsRelations = relations(habits, ({ one, many }) => ({
  user: one(users, { fields: [habits.userId], references: [users.id] }),
  logs: many(habitLogs),
}));

export const habitLogsRelations = relations(habitLogs, ({ one }) => ({
  habit: one(habits, { fields: [habitLogs.habitId], references: [habits.id] }),
}));

export const journalsRelations = relations(journals, ({ one }) => ({
  user: one(users, { fields: [journals.userId], references: [users.id] }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, { fields: [transactions.userId], references: [users.id] }),
}));

// ---------------------------------------------------------------------------
// Row types
// ---------------------------------------------------------------------------

export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;
export type Goal = InferSelectModel<typeof goals>;
export type NewGoal = InferInsertModel<typeof goals>;
export type Task = InferSelectModel<typeof tasks>;
export type NewTask = InferInsertModel<typeof tasks>;
export type Habit = InferSelectModel<typeof habits>;
export type NewHabit = InferInsertModel<typeof habits>;
export type HabitLog = InferSelectModel<typeof habitLogs>;
export type NewHabitLog = InferInsertModel<typeof habitLogs>;
export type Journal = InferSelectModel<typeof journals>;
export type NewJournal = InferInsertModel<typeof journals>;
export type Transaction = InferSelectModel<typeof transactions>;
export type NewTransaction = InferInsertModel<typeof transactions>;
export type RealtimeNote = InferSelectModel<typeof realtimeNotes>;
export type NewRealtimeNote = InferInsertModel<typeof realtimeNotes>;
export type Note = InferSelectModel<typeof notes>;
export type NewNote = InferInsertModel<typeof notes>;
