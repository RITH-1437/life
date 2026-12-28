export interface Stat {
  label: string;
  value: string;
  accent?: boolean;
}

/** The ruled three-column summary band at the top of a screen. */
export function PulseBand({ title, aside, stats }: { title: string; aside: string; stats: Stat[] }) {
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-gutter-md rounded-sm border-y-2 border-primary bg-surface-container-low px-gutter-md py-gutter-lg"
    >
      <div className="flex items-center justify-between text-label-sm uppercase tracking-wider">
        <span className="text-primary">{title}</span>
        <span className="tabular-nums text-on-surface-variant">{aside}</span>
      </div>
      <dl className="grid grid-cols-3 divide-x divide-outline-variant">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col gap-gutter-xs px-gutter-sm first:pl-0 last:pr-0">
            <dt className="text-label-sm text-on-surface-variant">{stat.label}</dt>
            <dd
              className={`font-headline text-headline-md tabular-nums ${stat.accent ? "text-primary" : "text-on-surface"}`}
            >
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
