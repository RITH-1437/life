export const inputClass =
  "min-h-touch-target w-full rounded-md border border-outline bg-surface-container-low px-gutter-md py-gutter-sm text-body-lg text-on-surface placeholder:text-on-surface-variant/80 focus:border-primary focus:ring-0 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-gutter-xs">
      <span className="text-label-sm uppercase tracking-wider text-primary">{label}</span>
      {children}
    </label>
  );
}
