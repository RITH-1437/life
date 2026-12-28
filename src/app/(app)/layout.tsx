import { BottomNav } from "@/components/app/bottom-nav";
import { LifeProvider } from "@/components/app/life-provider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <LifeProvider>
      <div className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col border-l-2 border-outline-variant bg-surface">
        {children}
        <BottomNav />
      </div>
    </LifeProvider>
  );
}
