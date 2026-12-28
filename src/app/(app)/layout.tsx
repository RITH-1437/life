import { BottomNav } from "@/components/app/bottom-nav";
import { LifeProvider } from "@/components/app/life-provider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <LifeProvider>
      <div className="min-h-dvh bg-surface-container/40">
        <div className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col bg-surface sm:border-x sm:border-outline-variant sm:shadow-sm">
          {children}
          <BottomNav />
        </div>
      </div>
    </LifeProvider>
  );
}
