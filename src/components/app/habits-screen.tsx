"use client";

import { useState } from "react";
import { PrimaryButton } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { PulseBand } from "@/components/ui/pulse-band";
import { ruledList, Section } from "@/components/ui/section";
import { addDays, shortDate } from "@/lib/dates";
import { capitalize, countWord } from "@/lib/format";
import { EditHabitSheet } from "./edit-sheets";
import { FormSheet } from "./form-sheet";
import { HabitRow } from "./habit-row";
import { useLife } from "./life-provider";
import { PageHeading, Screen } from "./screen";

export function HabitsScreen() {
  const { now, habits, weeklyRate, toggleHabit, addHabit } = useLife();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const done = habits.filter((h) => h.done).length;
  const left = habits.length - done;
  const best = Math.max(0, ...habits.map((h) => h.streak));

  return (
    <Screen action={{ icon: "add", label: "Add new habit", onClick: () => setAdding(true) }}>
      <PageHeading lead="Habit" accent="Streaks">
        {habits.length === 0
          ? "Add your first daily ritual to start a streak."
          : `${capitalize(countWord(done))} of ${countWord(habits.length)} rituals checked off today—${
              left === 0 ? "all done before bedtime." : `${countWord(left)} ${left === 1 ? "habit" : "habits"} left before bedtime.`
            }`}
      </PageHeading>

      <PulseBand
        title="Weekly rhythm"
        aside={`${shortDate(addDays(now, -6))} – ${shortDate(now)}`}
        stats={[
          { label: "Today", value: `${done} / ${habits.length}` },
          { label: "Best Streak", value: `${best} ${best === 1 ? "day" : "days"}`, accent: true },
          { label: "Weekly", value: `${weeklyRate}%` },
        ]}
      />

      <Section title="Daily rituals" aside={habits.length > 0 && left === 0 ? "All done today" : `${left} left today`}>
        <ul className={ruledList}>
          {habits.length === 0 && (
            <li className="py-gutter-lg text-center text-body-md text-on-surface-variant">
              No habits yet. Add your first daily ritual below.
            </li>
          )}
          {habits.map((habit) => (
            <HabitRow key={habit.id} habit={habit} showWeek onToggle={() => toggleHabit(habit.id)} onEdit={() => setEditingId(habit.id)} />
          ))}
        </ul>
      </Section>

      <PrimaryButton icon="add" className="w-full" onClick={() => setAdding(true)}>
        Add new habit
      </PrimaryButton>

      <FormSheet
        open={adding}
        title="Add a daily habit"
        submitLabel="Save habit"
        onClose={() => setAdding(false)}
        onSave={async (values) => {
          const title = String(values.get("title")).trim();
          return title ? addHabit(title) : false;
        }}
      >
        <Field label="Habit name">
          <input name="title" required maxLength={255} placeholder="Stretch for 10 minutes" className={inputClass} />
        </Field>
      </FormSheet>
      <EditHabitSheet item={habits.find((h) => h.id === editingId)} onClose={() => setEditingId(null)} />
    </Screen>
  );
}
