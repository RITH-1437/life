import { Icon } from "./icon";

/** The near-black ink pill used for primary actions. */
export function PrimaryButton({
  icon,
  className = "",
  children,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & { icon?: string }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-touch-target items-center justify-center gap-gutter-sm rounded-full bg-ink-cta px-gutter-xl py-gutter-md text-label-lg text-on-ink-cta transition duration-[120ms] enabled:hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary enabled:active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 ${className}`}
      {...props}
    >
      {icon && <Icon name={icon} className="text-[20px]" />}
      {children}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  className = "",
  ...props
}: React.ComponentProps<"button"> & { icon: string; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`inline-flex h-touch-target w-touch-target shrink-0 items-center justify-center rounded-full text-primary transition duration-[120ms] enabled:hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary enabled:active:scale-[0.96] disabled:pointer-events-none disabled:opacity-60 ${className}`}
      {...props}
    >
      <Icon name={icon} className="text-[22px]" />
    </button>
  );
}
