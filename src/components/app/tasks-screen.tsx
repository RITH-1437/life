"use client";

import { useState } from "react";
import { PrimaryButton } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field, inputClass } from "@/components/ui/field";
import { ruledList, Section } from "@/components/ui/section";
import { weekday } from "@/lib/dates";
import { capitalize, countWord } from "@/lib/format";
import type { Task, TaskBucket } from "@/types/life";
import { EditTaskSheet } from "./edit-sheets";
import { FormSheet } from "./form-sheet";
import { useLife } from "./life-provider";
import { PageHeading, Screen } from "./screen";
import { TaskRow } from "./task-row";

type Filter = "all" | TaskBucket | "done";

const matches = (task: Task, filter: Filter) =>
  filter === "all" || (filter === "done" ? task.done : task.bucket === filter);

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" },
  { id: "done", label: "Done" },
];

const GROUPS: { bucket: TaskBucket; title: string; unit: string }[] = [
  { bucket: "today", title: "Today · Focus", unit: "left" },
  { bucket: "upcoming", title: "Upcoming", unit: "queued" },
];

export function TasksScreen() {
  const { now, tasks, toggleTask, addTask } = useLife();
  const [filter, setFilter] = useState<Filter>("all");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const open = (bucket: TaskBucket) => tasks.filter((t) => t.bucket === bucket && !t.done).length;

  return (
    <Screen action={{ icon: "add", label: "Add new task", onClick: () => setAdding(true) }}>
      <PageHeading lead="Daily" accent="Tasks">
        {capitalize(countWord(open("today")))} focus {open("today") === 1 ? "item" : "items"} left for {weekday(now)}, plus{" "}
        {open("upcoming") === 0 ? "nothing" : countWord(open("upcoming"))} queued ahead.
      </PageHeading>

      <div role="group" aria-label="Filter tasks" className="flex flex-wrap gap-gutter-sm">
        {FILTERS.map(({ id, label }) => (
          <Chip key={id} selected={filter === id} onClick={() => setFilter(id)}>
            {label} ({tasks.filter((t) => matches(t, id)).length})
          </Chip>
        ))}
      </div>

      {(() => {
        const hasVisible = GROUPS.some(({ bucket }) => tasks.some((t) => t.bucket === bucket && matches(t, filter)));
        if (!hasVisible) {
          return (
            <p className="rounded-md border border-dashed border-outline-variant bg-surface-container-low px-gutter-lg py-gutter-xl text-center text-body-md text-on-surface-variant">
              {filter === "done"
                ? "No completed tasks yet."
                : filter === "today"
                  ? "Nothing left for today."
                  : filter === "upcoming"
                    ? "No upcoming tasks queued."
                    : "No tasks yet. Add your first one below."}
            </p>
          );
        }
        return GROUPS.map(({ bucket, title, unit }) => {
          const visible = tasks.filter((t) => t.bucket === bucket && matches(t, filter));
          if (visible.length === 0) return null;
          return (
            <Section key={bucket} title={title} aside={`${open(bucket)} ${unit}`}>
              <div className={ruledList}>
                {visible.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    detail={task.detail}
                    trailing={task.done ? "Done" : task.label}
                    trailingClass={task.done ? "text-success" : task.overdue ? "text-error" : undefined}
                    onToggle={() => toggleTask(task.id)}
                    onEdit={() => setEditingId(task.id)}
                  />
                ))}
              </div>
            </Section>
          );
        });
      })()}

      <PrimaryButton icon="add" className="w-full" onClick={() => setAdding(true)}>
        Add new task
      </PrimaryButton>

      <FormSheet
        open={adding}
        title="Add a task"
        submitLabel="Save task"
        onClose={() => setAdding(false)}
        onSave={async (values) => {
          const title = String(values.get("title")).trim();
          return title ? addTask(title, values.get("bucket") === "upcoming" ? "upcoming" : "today") : false;
        }}
      >
        <Field label="Task title">
          <input name="title" required maxLength={255} placeholder="Prepare January moodboard" className={inputClass} />
        </Field>
        <Field label="Schedule">
          <select name="bucket" className={inputClass}>
            <option value="today">Today</option>
            <option value="upcoming">Upcoming</option>
          </select>
        </Field>
      </FormSheet>
      <EditTaskSheet item={tasks.find((t) => t.id === editingId)} onClose={() => setEditingId(null)} />
    </Screen>
  );
}
