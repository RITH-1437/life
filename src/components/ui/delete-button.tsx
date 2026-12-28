"use client";

import { useId, useRef, useState } from "react";

/** Deletes on the second tap, with a cancel option. */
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
  const busyRef = useRef(false);
  const warningId = useId();

  async function press() {
    if (step === "idle") return setStep("confirm");
    if (busyRef.current) return;
    busyRef.current = true;
    setStep("pending");
    try {
      if (await onDelete()) onDeleted();
      else setStep("idle");
    } catch {
      setStep("idle");
    } finally {
      busyRef.current = false;
    }
  }

  return (
    <div className="flex flex-col items-center gap-gutter-xs">
      {step !== "idle" && (
        <p id={warningId} role="status" className="text-center text-body-md text-on-surface-variant">
          {warning}
        </p>
      )}
      <div className="flex w-full gap-gutter-sm">
        {step === "confirm" && (
          <button
            type="button"
            onClick={() => setStep("idle")}
            className="min-h-touch-target flex-1 rounded-full border border-outline-variant bg-surface-container-low text-label-lg text-on-surface transition duration-[120ms] hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={press}
          disabled={step === "pending"}
          aria-describedby={step !== "idle" ? warningId : undefined}
          className="min-h-touch-target flex-1 rounded-full border border-error text-label-lg text-error transition duration-[120ms] enabled:hover:bg-error/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error enabled:active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60"
        >
          {step === "idle" ? "Delete" : step === "confirm" ? "Tap again to delete" : "Deleting…"}
        </button>
      </div>
    </div>
  );
}
