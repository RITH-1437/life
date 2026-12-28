import { useId } from "react";

/** A titled section: ochre stamp on the left, quiet note on the right. */
export function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between">
        <h2 id={id} className="text-label-sm uppercase tracking-wider text-primary">
          {title}
        </h2>
        {aside && <span className="text-label-sm tabular-nums text-on-surface-variant">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

export const ruledList = "divide-y divide-outline-variant border-y border-outline-variant";
