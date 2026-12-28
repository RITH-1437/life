"use client";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { DeleteButton } from "@/components/ui/delete-button";
import { SaveForm } from "@/components/ui/sheet-form";
import { useLife } from "./life-provider";

export function FormSheet({
  open,
  title,
  submitLabel,
  onClose,
  onSave,
  onDelete,
  deleteWarning = "",
  children,
}: {
  open: boolean;
  title: string;
  submitLabel: string;
  onClose: () => void;
  onSave: (values: FormData) => Promise<boolean>;
  onDelete?: () => Promise<boolean>;
  deleteWarning?: string;
  children: React.ReactNode;
}) {
  const { error, clearError } = useLife();
  const close = () => {
    clearError();
    onClose();
  };

  return (
    <BottomSheet open={open} title={title} onClose={close}>
      {error && (
        <p role="alert" className="text-body-md text-error">
          {error}
        </p>
      )}
      <SaveForm submitLabel={submitLabel} onSave={onSave} onSaved={onClose}>
        {children}
      </SaveForm>
      {onDelete && <DeleteButton warning={deleteWarning} onDelete={onDelete} onDeleted={onClose} />}
    </BottomSheet>
  );
}
