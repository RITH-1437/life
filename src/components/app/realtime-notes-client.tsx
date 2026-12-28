"use client";

import {
  createRealtimeClient,
  type LiveQuerySnapshot,
  type SealedLiveQuery,
} from "@neon/realtime/client";
import { useEffect, useState } from "react";
import { PrimaryButton } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";

type RealtimeNoteRow = {
  id: string;
  body: string;
  created_at: Date;
};

type SealedResponse = {
  url: string;
  sealed: SealedLiveQuery<RealtimeNoteRow>;
};

const RENEW_EARLY_MS = 10_000;
const RETRY_MS = 1_000;

async function fetchSealedNotes(): Promise<SealedResponse> {
  const res = await fetch("/api/realtime/notes", { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Could not fetch sealed query (${res.status})`);
  }
  return (await res.json()) as SealedResponse;
}

export function RealtimeNotesClient() {
  const [snapshot, setSnapshot] = useState<LiveQuerySnapshot<RealtimeNoteRow> | null>(null);
  const [noteBody, setNoteBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let active = true;
    let renewTimer: ReturnType<typeof setTimeout> | undefined;
    let client: ReturnType<typeof createRealtimeClient> | undefined;
    let unsubscribe: (() => void) | undefined;

    function scheduleRenewal(
      sub: ReturnType<ReturnType<typeof createRealtimeClient>["subscribe"]>,
      expiresAt: number,
    ) {
      if (renewTimer) clearTimeout(renewTimer);
      if (!active) return;
      const delay = Math.max(0, expiresAt - Date.now() - RENEW_EARLY_MS);
      renewTimer = setTimeout(async () => {
        if (!active) return;
        try {
          const next = await fetchSealedNotes();
          if (!active) return;
          scheduleRenewal(sub, next.sealed.expiresAt);
          await sub.renew(next.sealed);
        } catch {
          if (active) {
            renewTimer = setTimeout(() => scheduleRenewal(sub, Date.now() + RETRY_MS), RETRY_MS);
          }
        }
      }, delay);
    }

    (async () => {
      try {
        const { url, sealed } = await fetchSealedNotes();
        if (!active) return;

        client = createRealtimeClient({ url });
        const sub = client.subscribe<RealtimeNoteRow>(sealed);
        unsubscribe = sub.onChange((nextSnapshot) => {
          if (active) setSnapshot(nextSnapshot);
        });
        scheduleRenewal(sub, sealed.expiresAt);
      } catch (err) {
        if (!active) return;
        setSnapshot({
          data: undefined,
          status: "error",
          error: {
            code: "connection_failed",
            message: err instanceof Error ? err.message : "Failed to connect to Neon Realtime",
            retryable: true,
          },
        } as unknown as LiveQuerySnapshot<RealtimeNoteRow>);
      }
    })();

    return () => {
      active = false;
      if (renewTimer) clearTimeout(renewTimer);
      unsubscribe?.();
      client?.close();
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = noteBody.trim();
    if (!trimmed) return;

    setSubmitError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/realtime/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { error?: string };
        setSubmitError(payload.error ?? `Failed to save note (${res.status})`);
      } else {
        setNoteBody("");
      }
    } catch {
      setSubmitError("Couldn't reach the server. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const rows = snapshot?.data ?? [];
  const status = snapshot?.status ?? "connecting";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col gap-gutter-xl border-x border-outline-variant bg-surface px-page-margin py-gutter-xl">
      <header className="flex flex-col gap-gutter-xs">
        <span className="text-label-sm uppercase tracking-wider text-primary">Neon Realtime</span>
        <h1 className="font-headline text-display-lg-mobile">
          Live <span className="italic text-primary">notes</span>
        </h1>
        <p className="text-body-md text-on-surface-variant">
          Status:{" "}
          <span className={status === "live" ? "font-medium text-success" : status === "error" ? "text-error" : "text-primary"}>
            {status}
          </span>
        </p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-sm">
        <Field label="New note">
          <input
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            placeholder="Write a live note…"
            maxLength={500}
            required
            className={inputClass}
          />
        </Field>
        {submitError && (
          <p role="alert" className="text-body-md text-error">
            {submitError}
          </p>
        )}
        <PrimaryButton type="submit" disabled={submitting} className="disabled:opacity-60">
          {submitting ? "Adding…" : "Add note"}
        </PrimaryButton>
      </form>

      {status === "error" && snapshot?.error && (
        <p role="alert" className="rounded-md border border-error/40 bg-surface-container-low p-gutter-md text-body-md text-error">
          Live updates stopped: {snapshot.error.message}
        </p>
      )}

      <ul className="flex flex-col divide-y divide-outline-variant rounded-md border border-outline-variant bg-surface-container-low">
        {rows.length === 0 ? (
          <li className="p-gutter-md text-body-md text-on-surface-variant">
            {status === "connecting" ? "Loading live notes…" : "No notes yet. Add one above."}
          </li>
        ) : (
          rows.map((row) => (
            <li key={row.id} className="flex flex-col gap-gutter-xs p-gutter-md">
              <p className="text-body-md text-on-surface">{row.body}</p>
              <span className="text-label-sm text-on-surface-variant">
                {row.created_at instanceof Date ? row.created_at.toLocaleString() : String(row.created_at)}
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
