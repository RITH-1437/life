"use client";

import { useState } from "react";
import { IconButton, PrimaryButton } from "@/components/ui/button";
import { PulseBand } from "@/components/ui/pulse-band";
import { ruledList, Section } from "@/components/ui/section";
import { weekday } from "@/lib/dates";
import { money } from "@/lib/format";
import type { Goal } from "@/types/life";
import { EditExpenseSheet, EditIncomeSheet } from "./edit-sheets";
import { ExpenseSheet } from "./expense-sheet";
import { GoalProgressSheet, NewGoalSheet } from "./goal-sheets";
import { IncomeSheet } from "./income-sheet";
import { useLife } from "./life-provider";
import { PageHeading, Screen } from "./screen";

const empty = "py-gutter-md text-body-md text-on-surface-variant";

export function MoneyScreen() {
  const { now, goals, expenses, incomes, incomeCents, totalSpentCents, leftCents } = useLife();
  const [logging, setLogging] = useState(false);
  const [addingIncome, setAddingIncome] = useState(false);
  const [addingGoal, setAddingGoal] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [expenseId, setExpenseId] = useState<string | null>(null);
  const [incomeId, setIncomeId] = useState<string | null>(null);
  const mainGoal = goals.find((g) => g.progress < 100) ?? goals[0];

  const remainingLabel =
    leftCents < 0 ? `-${money(Math.abs(leftCents))}` : money(leftCents);

  return (
    <Screen action={{ icon: "add", label: "Log expense", onClick: () => setLogging(true) }}>
      <PageHeading lead="Money &" accent="Goals">
        {weekday(now)} balance —{" "}
        {incomeCents === 0 && totalSpentCents === 0
          ? "add your payroll to set your budget."
          : leftCents >= 0
            ? `${remainingLabel} remaining from payroll.`
            : `${money(Math.abs(leftCents))} over budget.`}
      </PageHeading>

      <PulseBand
        title="Budget balance"
        aside={mainGoal ? `Goal ${mainGoal.progress}%` : "Payroll"}
        stats={[
          { label: "Remaining", value: remainingLabel },
          { label: "Payroll", value: money(incomeCents), accent: incomeCents > 0 },
          { label: "Spent", value: money(totalSpentCents) },
        ]}
      />

      <div className="grid grid-cols-2 gap-gutter-sm">
        <PrimaryButton icon="payments" className="w-full" onClick={() => setAddingIncome(true)}>
          Add payroll
        </PrimaryButton>
        <button
          type="button"
          onClick={() => setLogging(true)}
          className="inline-flex min-h-touch-target w-full items-center justify-center gap-gutter-xs rounded-full border border-outline-variant bg-surface-container-low px-gutter-lg py-gutter-sm text-label-lg text-on-surface transition duration-[120ms] hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98]"
        >
          Log expense
        </button>
      </div>

      <Section title="Payroll & income" aside={`${incomes.length} ${incomes.length === 1 ? "deposit" : "deposits"}`}>
        <ul className={ruledList}>
          {incomes.length === 0 && (
            <li className={empty}>
              No payroll deposits yet.{" "}
              <button
                type="button"
                onClick={() => setAddingIncome(true)}
                className="text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Add funds
              </button>
            </li>
          )}
          {incomes.map((income) => (
            <li key={income.id} className="flex min-h-touch-target items-center justify-between gap-gutter-md py-gutter-md">
              <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
                <span className="text-body-md">{income.note}</span>
                <span className="text-label-sm text-on-surface-variant">{income.detail}</span>
              </div>
              <span className="text-body-md tabular-nums text-success">+{money(income.cents)}</span>
              <IconButton icon="edit" label={`Edit ${income.note}`} onClick={() => setIncomeId(income.id)} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Savings goals" aside={`${goals.filter((g) => g.progress < 100).length} active`}>
        <ul className={ruledList}>
          {goals.length === 0 && <li className={empty}>No savings goals yet.</li>}
          {goals.map((goal) => {
            const main = goal.id === mainGoal?.id;
            const pct = Math.max(0, Math.min(100, goal.progress));
            return (
              <li key={goal.id}>
                <button
                  type="button"
                  onClick={() => setEditing(goal)}
                  className="flex min-h-touch-target w-full flex-col gap-gutter-sm rounded-sm py-gutter-md text-left transition-colors duration-[120ms] hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="flex items-center justify-between gap-gutter-sm">
                    <span className="text-body-md">{goal.title}</span>
                    <span
                      className={`rounded-full px-gutter-sm py-gutter-xs text-label-sm tabular-nums ${
                        main ? "bg-primary-container text-primary" : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {pct}%
                    </span>
                  </span>
                  <span
                    role="progressbar"
                    aria-label={`${goal.title} progress`}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="block h-2 w-full overflow-hidden rounded-full bg-surface-container"
                  >
                    <span
                      className={`block h-full rounded-full ${main ? "bg-primary" : "bg-secondary"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  <span className="text-label-sm tabular-nums text-on-surface-variant">{goal.note}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={() => setAddingGoal(true)}
          className="inline-flex min-h-touch-target items-center self-start rounded-sm text-label-lg text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Add a goal
        </button>
      </Section>

      <Section title="Today's spending" aside={`${expenses.length} ${expenses.length === 1 ? "entry" : "entries"}`}>
        <ul className={ruledList}>
          {expenses.length === 0 && <li className={empty}>Nothing spent today.</li>}
          {expenses.map((expense) => (
            <li key={expense.id} className="flex min-h-touch-target items-center justify-between gap-gutter-md py-gutter-md">
              <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
                <span className="text-body-md">{expense.note}</span>
                <span className="text-label-sm text-on-surface-variant">{expense.detail}</span>
              </div>
              <span className="text-body-md tabular-nums">-{money(expense.cents)}</span>
              <IconButton icon="edit" label={`Edit ${expense.note}`} onClick={() => setExpenseId(expense.id)} />
            </li>
          ))}
        </ul>
      </Section>

      <PrimaryButton icon="add" className="w-full" onClick={() => setLogging(true)}>
        Log expense
      </PrimaryButton>

      <ExpenseSheet open={logging} onClose={() => setLogging(false)} />
      <EditExpenseSheet item={expenses.find((e) => e.id === expenseId)} onClose={() => setExpenseId(null)} />
      <IncomeSheet open={addingIncome} onClose={() => setAddingIncome(false)} />
      <EditIncomeSheet item={incomes.find((i) => i.id === incomeId)} onClose={() => setIncomeId(null)} />
      <NewGoalSheet open={addingGoal} onClose={() => setAddingGoal(false)} />
      <GoalProgressSheet goal={editing} onClose={() => setEditing(null)} />
    </Screen>
  );
}
