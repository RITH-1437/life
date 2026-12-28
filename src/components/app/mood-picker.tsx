"use client";

import { Chip } from "@/components/ui/chip";
import type { Mood } from "@/types/life";
import { useLife } from "./life-provider";

const OPTIONS: { mood: Mood; icon: string }[] = [
  { mood: "Calm", icon: "spa" },
  { mood: "Focused", icon: "bolt" },
  { mood: "Tired", icon: "bedtime" },
  { mood: "Energized", icon: "wb_sunny" },
];

export function MoodPicker() {
  const { mood, setMood } = useLife();
  return (
    <div role="group" aria-label="Select mood" className="flex flex-wrap gap-gutter-sm">
      {OPTIONS.map((option) => (
        <Chip
          key={option.mood}
          icon={option.icon}
          selected={mood === option.mood}
          onClick={() => setMood(option.mood)}
        >
          {option.mood}
        </Chip>
      ))}
    </div>
  );
}
