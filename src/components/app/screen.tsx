"use client";

import Link from "next/link";
import { IconButton } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { shortDate } from "@/lib/dates";
import { useLife } from "./life-provider";
import { SignOutButton } from "./sign-out-button";

/** Top row plus scrollable body, cleared for the fixed tab bar. */
export function Screen({
  action,
  children,
}: {
  action: { icon: string; label: string; onClick: () => void };
  children: React.ReactNode;
}) {
  const { now } = useLife();
  return (
    <>
      <header className="flex items-center justify-between border-b border-outline-variant/60 px-page-margin pb-gutter-sm pt-[max(16px,env(safe-area-inset-top))]">
        <span className="text-label-sm uppercase tracking-wider text-primary">life-2027 · {shortDate(now)}</span>
        <div className="flex items-center gap-gutter-sm">
          <Link
            href="/notes"
            aria-label="Notes"
            title="Notes"
            className="inline-flex h-touch-target w-touch-target shrink-0 items-center justify-center rounded-full text-primary transition duration-[120ms] hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.96]"
          >
            <Icon name="note_alt" className="text-[22px]" />
          </Link>
          <SignOutButton />
          <IconButton {...action} title={action.label} className="border border-outline-variant bg-surface" />
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-section px-page-margin pb-[calc(104px+env(safe-area-inset-bottom))] pt-gutter-md">
        {children}
      </main>
    </>
  );
}

/** Serif headline with an italic accent word and a freehand marker stroke. */
export function PageHeading({
  lead,
  accent,
  circled = false,
  children,
}: {
  lead: string;
  accent: string;
  circled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-gutter-sm pt-gutter-xs">
      <h1 className="text-balance font-headline text-display-lg-mobile">
        {lead}{" "}
        <span className="relative inline-block px-gutter-xs italic text-primary">
          {accent}
          <svg
            aria-hidden="true"
            fill="none"
            preserveAspectRatio="none"
            viewBox={circled ? "0 0 132 42" : "0 0 110 14"}
            className={`pointer-events-none absolute ${
              circled ? "-inset-x-1 -inset-y-0.5 h-[calc(100%+4px)] w-[calc(100%+8px)]" : "-bottom-1 left-0 h-3 w-full"
            }`}
          >
            <path
              d={
                circled
                  ? "M12 31C36 37 98 37 122 25C130 21 128 11 114 7C88 1 28 3 10 13C2 18 3 28 18 32"
                  : "M3 9C28 3 78 3 106 8"
              }
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </h1>
      <p className="text-pretty text-body-md text-on-surface-variant">{children}</p>
    </section>
  );
}
