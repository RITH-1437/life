import type { Metadata } from "next";
import { MoneyScreen } from "@/components/app/money-screen";

export const metadata: Metadata = { title: "Money" };

export default function MoneyPage() {
  return <MoneyScreen />;
}
