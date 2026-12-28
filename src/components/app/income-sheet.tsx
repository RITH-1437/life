"use client";

import { Field, inputClass } from "@/components/ui/field";
import { dayKey } from "@/lib/dates";
import { FormSheet } from "./form-sheet";
import { useLife } from "./life-provider";

export function IncomeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addIncome } = useLife();

  return (
    <FormSheet
      open={open}
      title="Add payroll / income"
      submitLabel="Add funds"
      onClose={onClose}
      onSave={async (values) => {
        const cents = Math.round(Number(values.get("amount")) * 100);
        const note = String(values.get("note") ?? "").trim() || "Payroll";
        const date = String(values.get("date") ?? "").trim() || undefined;
        return cents > 0 ? addIncome(note, cents, date) : false;
      }}
    >
      <Field label="Amount ($)">
        <input
          name="amount"
          type="number"
          step="0.01"
          min="0.01"
          inputMode="decimal"
          required
          placeholder="1500.00"
          className={`${inputClass} tabular-nums`}
        />
      </Field>
      <Field label="Source / Note">
        <input
          name="note"
          maxLength={255}
          defaultValue="Payroll"
          placeholder="Monthly payroll, bonus, freelance…"
          className={inputClass}
        />
      </Field>
      <Field label="Date received">
        <input name="date" type="date" defaultValue={dayKey(new Date())} className={inputClass} />
      </Field>
    </FormSheet>
  );
}
