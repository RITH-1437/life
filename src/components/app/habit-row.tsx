import { IconButton } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { Habit } from "@/types/life";

export function HabitRow({
  habit,
  showWeek = false,
  onToggle,
  onEdit,
}: {
  habit: Habit;
  /** Tracker layout with seven day dots; otherwise the compact Today layout. */
  showWeek?: boolean;
  onToggle: () => void;
  onEdit?: () => void;
}) {
  const { done, streak, history, isNew } = habit;
  const completedDays = history.filter(Boolean).length + (done ? 1 : 0);

  return (
    <li className="flex min-h-touch-target items-center justify-between gap-gutter-md py-gutter-sm">
      <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
        <span className={`text-body-md ${done ? "text-on-surface-variant line-through" : "text-on-surface"}`}>
          {habit.title}
        </span>
        <div className="flex items-center gap-gutter-sm">
          <span className={`text-label-sm tabular-nums ${done ? "text-success" : "text-on-surface-variant"}`}>
            {showWeek
              ? `${isNew ? "New · " : ""}${streak}d streak`
              : `${done ? "Completed · " : ""}${streak}-day streak`}
          </span>
          {showWeek && (
            <div role="img" aria-label={`Last 7 days: ${completedDays} completed`} className="flex gap-gutter-xs">
              {history.map((hit, day) => (
                <span
                  key={day}
                  className={`h-2 w-2 rounded-full ${hit ? "bg-success" : "bg-outline-variant"}`}
                />
              ))}
              <span className={`h-2 w-2 rounded-full ${done ? "bg-success" : "border border-outline bg-surface"}`} />
            </div>
          )}
        </div>
      </div>
      {onEdit && <IconButton icon="edit" label={`Edit ${habit.title}`} onClick={onEdit} />}
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={done}
        aria-label={done ? `Mark ${habit.title} incomplete` : `Complete ${habit.title}`}
        className={`inline-flex h-touch-target w-touch-target shrink-0 items-center justify-center rounded-full transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          done ? "text-success hover:bg-success-container" : "text-primary hover:bg-primary-container"
        }`}
      >
        <Icon name={done ? "check_circle" : "radio_button_unchecked"} filled={done} className="text-[24px]" />
      </button>
    </li>
  );
}
