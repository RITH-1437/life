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
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="mx-auto mb-0 mt-auto w-full max-w-[390px] rounded-t-lg border-t-2 border-primary bg-surface px-page-margin pb-gutter-xl pt-gutter-lg text-on-surface backdrop:bg-ink-cta/40"
    >
      {/* Mounted only while open, so form fields start empty each time. */}
      {open && (
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between">
            <h3 id={titleId} className="font-headline text-headline-md">
              {title}
            </h3>
            <IconButton icon="close" label="Close" onClick={onClose} className="text-on-surface" />
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
