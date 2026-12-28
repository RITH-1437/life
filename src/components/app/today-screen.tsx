"use client";

import Link from "next/link";
import { useState } from "react";
import { PrimaryButton } from "@/components/ui/button";
import { PulseBand } from "@/components/ui/pulse-band";
import { ruledList, Section } from "@/components/ui/section";
import { formatDate, weekday } from "@/lib/dates";
import { countWord, money } from "@/lib/format";
import { ExpenseSheet } from "./expense-sheet";
import { HabitRow } from "./habit-row";
import { IncomeSheet } from "./income-sheet";
import { useLife } from "./life-provider";
import { MoodPicker } from "./mood-picker";
import { PageHeading, Screen } from "./screen";
import { TaskRow } from "./task-row";

const empty = "py-gutter-md text-body-md text-on-surface-variant";

export function TodayScreen() {
  const { now, tasks, habits, goals, mood, incomeCents, spentCents, leftCents, toggleTask, toggleHabit } = useLife();
  const [logging, setLogging] = useState(false);
  const [addingIncome, setAddingIncome] = useState(false);

  const todays = tasks.filter((t) => t.bucket === "today");
  // With more than three, open tasks take priority over finished ones.
  const priorities = [...todays].sort((a, b) => Number(a.done) - Number(b.done)).slice(0, 3);
  const done = priorities.filter((t) => t.done).length;
  const left = priorities.length - done;
  const habitsDone = habits.filter((h) => h.done).length;
  const goal = goals.find((g) => g.progress < 100) ?? goals[0];
  const hour = now.getHours();
  const greeting = hour < 12 ? "Morning check-in" : hour < 17 ? "Afternoon check-in" : "Evening wrap-up";

  return (
    <Screen action={{ icon: "add", label: "Log expense", onClick: () => setLogging(true) }}>
      <PageHeading lead="Quiet" accent={weekday(now)} circled>
        {greeting} —{" "}
        {left === 0 ? "nothing left on today's list" : `${countWord(left)} ${left === 1 ? "priority" : "priorities"} left`}
        {leftCents > 0 ? ", and budget room to spare." : ", and today's budget is used up."}
      </PageHeading>

      <PulseBand
        title="Today's pulse"
        aside={`Mood: ${mood ?? "—"}`}
        stats={[
          { label: "Tasks", value: `${done} / ${priorities.length}` },
          { label: "Budget", value: `$${Math.round(leftCents / 100)} left` },
          { label: "Goal", value: goal ? `${goal.progress}%` : "—", accent: true },
        ]}
      />

      <Section title="Mood" aside="Tap to update">
        <MoodPicker />
      </Section>

      <Section title="Top 3 priorities" aside={`${left} left`}>
        <div className={ruledList}>
          {priorities.length === 0 && (
            <p className={empty}>
              Nothing for today. <Link href="/tasks" className="text-primary underline">Add a task</Link>
            </p>
          )}
          {priorities.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              trailing={task.done ? "Done" : task.label}
              trailingClass={task.done ? "text-success" : task.overdue ? "text-error" : undefined}
              onToggle={() => toggleTask(task.id)}
            />
          ))}
        </div>
      </Section>

      <Section title="Daily habits" aside={`${habitsDone} / ${habits.length}`}>
        <ul className={ruledList}>
          {habits.length === 0 && (
            <li className={empty}>
              No habits yet. <Link href="/habits" className="text-primary underline">Add one</Link>
            </li>
          )}
          {habits.slice(0, 3).map((habit) => (
            <HabitRow key={habit.id} habit={habit} onToggle={() => toggleHabit(habit.id)} />
          ))}
        </ul>
      </Section>

      <Section title="Money & goals" aside={`${formatDate(now, { month: "short" })} payroll ${money(incomeCents)}`}>
        <ul className={ruledList}>
          {goal ? (
            <li className="flex min-h-touch-target items-center justify-between gap-gutter-md py-gutter-md">
              <span className="text-body-md">{goal.title}</span>
              <span className="shrink-0 rounded-full bg-primary-container px-gutter-sm py-gutter-xs text-label-sm tabular-nums text-primary">
                {goal.progress}%
              </span>
            </li>
          ) : (
            <li className={empty}>
              No savings goal yet. <Link href="/money" className="text-primary underline">Add one</Link>
            </li>
          )}
          <li className="flex min-h-touch-target items-center justify-between gap-gutter-md py-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="text-body-md">Today&apos;s spend</span>
              <span className="text-label-sm tabular-nums text-on-surface-variant">
                {money(spentCents)} spent · {leftCents < 0 ? `-${money(Math.abs(leftCents))}` : money(leftCents)} left
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-gutter-xs">
              <button
                type="button"
                onClick={() => setAddingIncome(true)}
                className="inline-flex min-h-touch-target items-center rounded-full border border-outline-variant bg-surface-container-low px-gutter-md text-label-lg text-primary hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                + Payroll
              </button>
              <PrimaryButton className="shrink-0 px-gutter-lg py-gutter-sm" onClick={() => setLogging(true)}>
                Log
              </PrimaryButton>
            </div>
          </li>
        </ul>
      </Section>

      <ExpenseSheet open={logging} onClose={() => setLogging(false)} />
      <IncomeSheet open={addingIncome} onClose={() => setAddingIncome(false)} />
    </Screen>
  );
}
