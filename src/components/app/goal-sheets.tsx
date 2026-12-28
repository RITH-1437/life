"use client";

import { Field, inputClass } from "@/components/ui/field";
import type { Goal } from "@/types/life";
import { FormSheet } from "./form-sheet";
import { useLife } from "./life-provider";

const progressField = (initial: number) => (
  <Field label="Progress (%)">
    <input name="progress" type="number" min="0" max="100" step="1" required defaultValue={initial} className={`${inputClass} tabular-nums`} />
  </Field>
);

export function NewGoalSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addGoal } = useLife();
  return (
    <FormSheet
      open={open}
      title="Add a savings goal"
      submitLabel="Save goal"
      onClose={onClose}
      onSave={async (values) => {
        const title = String(values.get("title")).trim();
        return title
          ? addGoal(title, Number(values.get("progress")), String(values.get("targetDate")) || null)
          : false;
      }}
    >
      <Field label="Goal">
        <input name="title" required maxLength={255} placeholder="Studio tax reserve" className={inputClass} />
      </Field>
      {progressField(0)}
      <Field label="Target date (optional)">
        <input name="targetDate" type="date" className={inputClass} />
      </Field>
    </FormSheet>
  );
}

export function GoalProgressSheet({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const { setGoalProgress } = useLife();
  return (
    <FormSheet
      open={goal !== null}
      title={goal?.title ?? ""}
      submitLabel="Update progress"
      onClose={onClose}
      onSave={async (values) => (goal ? setGoalProgress(goal.id, Number(values.get("progress"))) : false)}
    >
      {progressField(goal?.progress ?? 0)}
    </FormSheet>
  );
}
