"use client";

import { Field, inputClass } from "@/components/ui/field";
import type { Expense, Habit, Income, Task } from "@/types/life";
import { FormSheet } from "./form-sheet";
import { useLife } from "./life-provider";

/** Each sheet is open while it has an item to edit. */
interface Props<T> {
  item: T | undefined;
  onClose: () => void;
}

export function EditTaskSheet({ item, onClose }: Props<Task>) {
  const { updateTask, deleteTask } = useLife();
  return (
    <FormSheet
      open={item !== undefined}
      title="Edit task"
      submitLabel="Save changes"
      onClose={onClose}
      onSave={async (values) => {
        const title = String(values.get("title")).trim();
        const dueDay = String(values.get("dueDay"));
        if (!item || !title) return false;
        // An untouched date is left out, so any time already set on it survives.
        return updateTask(item.id, title, dueDay === item.dueDay ? undefined : dueDay);
      }}
      onDelete={async () => (item ? deleteTask(item.id) : false)}
      deleteWarning="This removes the task for good."
    >
      <Field label="Task title">
        <input name="title" required maxLength={255} defaultValue={item?.title} className={inputClass} />
      </Field>
      <Field label="Due date">
        <input name="dueDay" type="date" defaultValue={item?.dueDay} className={inputClass} />
      </Field>
    </FormSheet>
  );
}

export function EditHabitSheet({ item, onClose }: Props<Habit>) {
  const { renameHabit, deleteHabit } = useLife();
  return (
    <FormSheet
      open={item !== undefined}
      title="Edit habit"
      submitLabel="Save changes"
      onClose={onClose}
      onSave={async (values) => {
        const title = String(values.get("title")).trim();
        return item && title ? renameHabit(item.id, title) : false;
      }}
      onDelete={async () => (item ? deleteHabit(item.id) : false)}
      deleteWarning="This also erases the habit's history and streak."
    >
      <Field label="Habit name">
        <input name="title" required maxLength={255} defaultValue={item?.title} className={inputClass} />
      </Field>
    </FormSheet>
  );
}

export function EditExpenseSheet({ item, onClose }: Props<Expense>) {
  const { updateExpense, deleteExpense } = useLife();
  return (
    <FormSheet
      open={item !== undefined}
      title="Edit expense"
      submitLabel="Save changes"
      onClose={onClose}
      onSave={async (values) => {
        const cents = Math.round(Number(values.get("amount")) * 100);
        const note = String(values.get("note")).trim();
        return item && cents > 0 && note ? updateExpense(item.id, note, cents) : false;
      }}
      onDelete={async () => (item ? deleteExpense(item.id) : false)}
      deleteWarning="This removes the expense from today's spending."
    >
      <Field label="Amount ($)">
        <input name="amount" type="number" step="0.01" min="0.01" required defaultValue={item && (item.cents / 100).toFixed(2)} className={`${inputClass} tabular-nums`} />
      </Field>
      <Field label="Note">
        <input name="note" required defaultValue={item?.note} className={inputClass} />
      </Field>
    </FormSheet>
  );
}

export function EditIncomeSheet({ item, onClose }: Props<Income>) {
  const { updateExpense, deleteExpense } = useLife();
  return (
    <FormSheet
      open={item !== undefined}
      title="Edit payroll / income"
      submitLabel="Save changes"
      onClose={onClose}
      onSave={async (values) => {
        const cents = Math.round(Number(values.get("amount")) * 100);
        const note = String(values.get("note") ?? "").trim();
        return item && cents > 0 && note ? updateExpense(item.id, note, cents) : false;
      }}
      onDelete={async () => (item ? deleteExpense(item.id) : false)}
      deleteWarning="This removes the deposit from your budget balance."
    >
      <Field label="Amount ($)">
        <input
          name="amount"
          type="number"
          step="0.01"
          min="0.01"
          inputMode="decimal"
          required
          defaultValue={item && (item.cents / 100).toFixed(2)}
          className={`${inputClass} tabular-nums`}
        />
      </Field>
      <Field label="Source / Note">
        <input name="note" required maxLength={255} defaultValue={item?.note} className={inputClass} />
      </Field>
    </FormSheet>
  );
}
