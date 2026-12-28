"use client";

import { useRef, useState } from "react";
import { PrimaryButton } from "./button";

/**
 * A form that waits for the save to finish. On success it resets and calls
 * onSaved; on failure the typed values stay.
 */
export function SaveForm({
  submitLabel,
  onSave,
  onSaved,
  children,
}: {
  submitLabel: string;
  onSave: (values: FormData) => Promise<boolean>;
  onSaved?: () => void;
  children: React.ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const busyRef = useRef(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current) return;
    const form = event.currentTarget;
    busyRef.current = true;
    setPending(true);
    let saved = false;
    try {
      saved = await onSave(new FormData(form));
    } finally {
      busyRef.current = false;
      setPending(false);
    }
    if (!saved) return;
    form.reset();
    onSaved?.();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-gutter-md" aria-busy={pending}>
      {children}
      <PrimaryButton type="submit" disabled={pending} className="w-full">
        {pending ? "Saving…" : submitLabel}
      </PrimaryButton>
    </form>
  );
}
