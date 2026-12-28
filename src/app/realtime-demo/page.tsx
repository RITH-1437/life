import type { Metadata } from "next";
import { RealtimeNotesClient } from "@/components/app/realtime-notes-client";

export const metadata: Metadata = { title: "Live notes" };

export default function RealtimeDemoPage() {
  return <RealtimeNotesClient />;
}
