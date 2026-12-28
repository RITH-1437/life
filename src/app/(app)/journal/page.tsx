import type { Metadata } from "next";
import { JournalScreen } from "@/components/app/journal-screen";

export const metadata: Metadata = { title: "Mood journal" };

export default function JournalPage() {
  return <JournalScreen />;
}
