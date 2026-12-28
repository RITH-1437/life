"use client";

import { Field, inputClass } from "@/components/ui/field";
import { FormSheet } from "./form-sheet";
import { useLife } from "./life-provider";

export function ExpenseSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addExpense } = useLife();

  return (
    <FormSheet
      open={open}
      title="Log today's expense"
      submitLabel="Save expense"
      onClose={onClose}
      onSave={async (values) => {
        const cents = Math.round(Number(values.get("amount")) * 100);
        const note = String(values.get("note")).trim();
        return cents > 0 && note ? addExpense(note, cents) : false;
      }}
    >
      <Field label="Amount ($)">
        <input name="amount" type="number" step="0.01" min="0.01" required placeholder="12.50" className={`${inputClass} tabular-nums`} />
      </Field>
      <Field label="Note">
        <input name="note" required placeholder="Groceries or studio coffee" className={inputClass} />
      </Field>
    </FormSheet>
  );
}
