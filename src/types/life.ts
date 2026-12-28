// Rows as the API returns them (JSON), and the shapes the screens display.
export type Mood = "Calm" | "Focused" | "Tired" | "Energized";
export type Energy = "Low" | "Steady" | "High";
export type TaskBucket = "today" | "upcoming";

export interface TaskRecord {
  id: string;
  title: string;
  dueDate: string | null;
  completed: boolean | null;
  createdAt: string;
}

export interface HabitRecord {
  id: string;
  title: string;
  createdAt: string;
}

export interface HabitLogRecord {
  id: string;
  habitId: string;
  logDate: string;
  completed: boolean | null;
}

export interface JournalRecord {
  id: string;
  title: string;
  content: string | null;
  mood: string | null;
  createdAt: string;
}

export interface TransactionRecord {
  id: string;
  type: "income" | "expense";
  category: string | null;
  amount: string;
  description: string | null;
  transactionDate: string;
  createdAt: string;
}

export interface GoalRecord {
  id: string;
  title: string;
  targetDate: string | null;
  progress: string | null;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  bucket: TaskBucket;
  /** Line under the title on the Tasks screen. */
  detail: string;
  /** Trailing label while the task is open. */
  label: string;
  overdue: boolean;
  /** YYYY-MM-DD, or empty when there is no due date. */
  dueDay: string;
  done: boolean;
}

export interface Habit {
  id: string;
  title: string;
  streak: number;
  /** The six days before today, oldest first. */
  history: boolean[];
  done: boolean;
  isNew: boolean;
}

export interface Goal {
  id: string;
  title: string;
  progress: number;
  note: string;
}

export interface Expense {
  id: string;
  note: string;
  detail: string;
  /** Whole cents, to avoid floating point drift. */
  cents: number;
}

export interface Income {
  id: string;
  note: string;
  detail: string;
  /** Whole cents, to avoid floating point drift. */
  cents: number;
}

export interface JournalEntry {
  id: string;
  when: string;
  tag: string;
  note: string;
}
