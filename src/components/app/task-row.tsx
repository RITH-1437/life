import { IconButton } from "@/components/ui/button";
import type { Task } from "@/types/life";

export function TaskRow({
  task,
  detail,
  trailing,
  trailingClass = "text-on-surface-variant",
  onToggle,
  onEdit,
}: {
  task: Task;
  detail?: string;
  trailing: string;
  trailingClass?: string;
  onToggle: () => void;
  onEdit?: () => void;
}) {
  const row = (
    <label className="flex min-h-touch-target min-w-0 flex-1 cursor-pointer select-none items-center justify-between gap-gutter-md py-gutter-md">
      <span className="flex min-w-0 items-center gap-gutter-md">
        <input
          type="checkbox"
          checked={task.done}
          onChange={onToggle}
          className="h-6 w-6 shrink-0 cursor-pointer rounded-sm border-2 border-primary bg-surface text-primary checked:bg-primary focus:ring-primary focus:ring-offset-surface"
        />
        <span className="flex min-w-0 flex-col">
          <span className={`text-body-md ${task.done ? "text-on-surface-variant line-through" : "text-on-surface"}`}>
            {task.title}
          </span>
          {detail && <span className="text-label-sm text-on-surface-variant">{detail}</span>}
        </span>
      </span>
      <span className={`shrink-0 text-label-sm ${trailingClass}`}>{trailing}</span>
    </label>
  );

  if (!onEdit) return row;

  // The button sits outside the label, so tapping it never ticks the box.
  return (
    <div className="flex items-center gap-gutter-xs">
      {row}
      <IconButton icon="edit" label={`Edit ${task.title}`} onClick={onEdit} />
    </div>
  );
}
