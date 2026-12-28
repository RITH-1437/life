"use client";

import { useState } from "react";

/** Deletes on the second tap. */
export function DeleteButton({
  warning,
  onDelete,
  onDeleted,
}: {
  warning: string;
  onDelete: () => Promise<boolean>;
  onDeleted: () => void;
}) {
  const [step, setStep] = useState<"idle" | "confirm" | "pending">("idle");

  async function press() {
    if (step === "idle") return setStep("confirm");
    setStep("pending");
    if (await onDelete()) onDeleted();
    else setStep("idle");
  }

  return (
    <div className="flex flex-col items-center gap-gutter-xs">
      {step !== "idle" && (
        <p role="status" className="text-body-md text-on-surface-variant">
          {warning}
        </p>
      )}
      <button
        type="button"
        onClick={press}
        disabled={step === "pending"}
        className="min-h-touch-target w-full rounded-full border border-error text-label-lg text-error disabled:opacity-60"
      >
        {step === "idle" ? "Delete" : step === "confirm" ? "Tap again to delete" : "Deleting…"}
      </button>
    </div>
  );
}
