import type { Metadata } from "next";
import { TodayScreen } from "@/components/app/today-screen";

export const metadata: Metadata = { title: "Today" };

export default function DashboardPage() {
  return <TodayScreen />;
}
