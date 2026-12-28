"use client";

import { useEffect, useId, useRef } from "react";
import { IconButton } from "./button";

/** Modal sheet built on <dialog>, which handles focus trapping and Escape. */
export function BottomSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleBackdropClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (event.target === ref.current) onClose();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => {
        if (open) onClose();
      }}
      onClick={handleBackdropClick}
      className="mx-auto mb-0 mt-auto max-h-[88dvh] w-full max-w-[390px] overflow-y-auto rounded-t-lg border-t-2 border-primary bg-surface px-page-margin pt-gutter-lg pb-[max(24px,env(safe-area-inset-bottom))] text-on-surface backdrop:bg-ink-cta/40 sm:border-x sm:border-x-outline-variant"
    >
      {/* Mounted only while open, so form fields start empty each time. */}
      {open && (
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 id={titleId} className="font-headline text-headline-md">
              {title}
            </h2>
            <IconButton icon="close" label="Close" title="Close" onClick={onClose} className="text-on-surface" />
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
