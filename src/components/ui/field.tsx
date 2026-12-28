export const inputClass =
  "min-h-touch-target w-full rounded-md border border-outline bg-surface-container-low px-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-gutter-xs">
      <span className="text-label-sm uppercase text-primary">{label}</span>
      {children}
    </label>
  );
}
