"use client";

import { useState } from "react";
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

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    const saved = await onSave(new FormData(form));
    setPending(false);
    if (!saved) return;
    form.reset();
    onSaved?.();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-gutter-md">
      {children}
      <PrimaryButton type="submit" disabled={pending} className="w-full disabled:opacity-60">
        {pending ? "Saving…" : submitLabel}
      </PrimaryButton>
    </form>
  );
}
