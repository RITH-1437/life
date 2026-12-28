"use client";

import { useRef } from "react";
import { Chip } from "@/components/ui/chip";
import { inputClass } from "@/components/ui/field";
import { ruledList, Section } from "@/components/ui/section";
import { SaveForm } from "@/components/ui/sheet-form";
import { weekday } from "@/lib/dates";
import { ENERGY_LEVELS } from "@/lib/life-views";
import { useLife } from "./life-provider";
import { MoodPicker } from "./mood-picker";
import { PageHeading, Screen } from "./screen";

export function JournalScreen() {
  const { now, mood, energy, setEnergy, entries, reflectionStreak, addEntry } = useLife();
  const noteRef = useRef<HTMLTextAreaElement>(null);

  function focusNote() {
    noteRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    noteRef.current?.focus({ preventScroll: true });
  }

  return (
    <Screen action={{ icon: "edit_note", label: "New journal entry", onClick: focusNote }}>
      <PageHeading lead="Mood &" accent="Wellness">
        {mood ? `Feeling ${mood} this ${weekday(now)}` : "How does today feel?"}
        {reflectionStreak > 0 ? ` — ${reflectionStreak}-day reflection streak active.` : ""}
      </PageHeading>

      <section
        aria-label="Check-in"
        className="flex flex-col gap-gutter-lg rounded-sm border-y-2 border-primary bg-surface-container-low px-gutter-md py-gutter-lg"
      >
        <div className="flex items-center justify-between text-label-sm uppercase tracking-wider">
          <span className="text-primary">Check-in</span>
          <span className="text-on-surface-variant">
            {mood ?? "—"} · {energy ?? "—"}
          </span>
        </div>
        <div className="flex flex-col gap-gutter-sm">
          <span className="text-label-sm text-on-surface-variant">Mood</span>
          <MoodPicker />
        </div>
        <div className="flex flex-col gap-gutter-sm">
          <span className="text-label-sm text-on-surface-variant">Energy</span>
          <div role="group" aria-label="Select energy level" className="grid grid-cols-3 gap-gutter-sm">
            {ENERGY_LEVELS.map((level) => (
              <Chip key={level} selected={energy === level} onClick={() => setEnergy(level)}>
                {level}
              </Chip>
            ))}
          </div>
        </div>
      </section>

      <Section title="Quick reflection" aside="1–2 lines">
        <SaveForm
          submitLabel="Save reflection"
          onSave={async (values) => {
            const note = String(values.get("note")).trim();
            return note ? addEntry(note) : false;
          }}
        >
          <textarea
            ref={noteRef}
            name="note"
            rows={3}
            required
            aria-label="Write a brief note on how today felt"
            placeholder="What felt grounding or draining today?"
            className={`${inputClass} p-gutter-md`}
          />
        </SaveForm>
      </Section>

      <Section title="Recent entries" aside={`${entries.length} ${entries.length === 1 ? "entry" : "entries"}`}>
        <ul className={ruledList}>
          {entries.length === 0 && <li className="py-gutter-md text-body-md text-on-surface-variant">No reflections yet.</li>}
          {entries.slice(0, 20).map((entry) => (
            <li key={entry.id} className="flex flex-col gap-gutter-xs py-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="text-label-sm tabular-nums text-on-surface-variant">{entry.when}</span>
                {entry.tag && (
                  <span className="rounded-full bg-primary-container px-gutter-sm py-gutter-xs text-label-sm text-primary">
                    {entry.tag}
                  </span>
                )}
              </div>
              <p className="text-pretty text-body-md">{entry.note}</p>
            </li>
          ))}
        </ul>
      </Section>
    </Screen>
  );
}
