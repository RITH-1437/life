import { Icon } from "./icon";

export function Chip({
  selected,
  icon,
  children,
  onClick,
}: {
  selected: boolean;
  icon?: string;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex min-h-touch-target items-center justify-center gap-gutter-xs rounded-full border px-gutter-lg py-gutter-sm text-label-lg tabular-nums transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        selected
          ? "border-ink-cta bg-ink-cta text-on-ink-cta"
          : "border-outline-variant bg-surface text-on-surface hover:border-primary hover:bg-primary-container"
      }`}
    >
      {icon && <Icon name={icon} className="text-[18px]" />}
      {children}
    </button>
  );
}
