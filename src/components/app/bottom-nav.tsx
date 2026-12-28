"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";

const TABS = [
  { href: "/dashboard", label: "Today", icon: "today" },
  { href: "/tasks", label: "Tasks", icon: "check_box" },
  { href: "/habits", label: "Habits", icon: "loop" },
  { href: "/journal", label: "Mood", icon: "mood" },
  { href: "/money", label: "Money", icon: "account_balance_wallet" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-1/2 z-30 w-full max-w-[390px] -translate-x-1/2 border-t-2 border-outline-variant bg-surface px-gutter-xs pt-gutter-xs pb-[max(8px,env(safe-area-inset-bottom))] sm:border-x"
    >
      <ul className="grid grid-cols-5 items-center">
        {TABS.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-touch-target flex-col items-center justify-center gap-gutter-xs rounded-md py-gutter-xs text-label-sm tracking-normal transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary ${
                  active ? "bg-primary-container text-primary" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <Icon name={tab.icon} filled={active} className="text-[22px]" />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
