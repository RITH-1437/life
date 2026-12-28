"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { IconButton, PrimaryButton } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { DeleteButton } from "@/components/ui/delete-button";
import { Field, inputClass } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { ruledList, Section } from "@/components/ui/section";
import { PageHeading, Screen } from "./screen";

type NoteCategory = "note" | "activity" | "password" | "important";
type FilterCategory = "all" | NoteCategory;

interface NoteItem {
  id: string;
  title: string;
  category: NoteCategory;
  isSecret: boolean;
  content: string | null;
  pinned: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

const FILTERS: ReadonlyArray<{ id: FilterCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "note", label: "Notes" },
  { id: "activity", label: "Activity" },
  { id: "password", label: "Passwords" },
  { id: "important", label: "Important" },
];

const CATEGORY_OPTIONS: ReadonlyArray<{ value: NoteCategory; label: string }> = [
  { value: "note", label: "Note" },
  { value: "activity", label: "Activity" },
  { value: "password", label: "Password" },
  { value: "important", label: "Important" },
];

const CATEGORY_BADGE_LABELS: Record<NoteCategory, string> = {
  note: "Note",
  activity: "Activity",
  password: "Password",
  important: "Important",
};

function getErrorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === "object" && "error" in body && typeof body.error === "string" && body.error.trim()) {
    return body.error;
  }
  return fallback;
}

function sortNotes(list: NoteItem[]): NoteItem[] {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    const aTime = Date.parse(a.updatedAt ?? a.createdAt ?? "") || 0;
    const bTime = Date.parse(b.updatedAt ?? b.createdAt ?? "") || 0;
    return bTime - aTime;
  });
}

async function fetchDecryptedNote(id: string, signal?: AbortSignal): Promise<NoteItem> {
  const res = await fetch(`/api/notes/${encodeURIComponent(id)}`, {
    cache: "no-store",
    signal,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body || typeof body !== "object" || !("data" in body)) {
    throw new Error(getErrorMessage(body, "Could not decrypt note."));
  }
  return body.data as NoteItem;
}

export function NotesScreen() {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterCategory>("all");

  // Revealed secret plaintext keyed by note id (cleared immediately when hidden).
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [revealingId, setRevealingId] = useState<string | null>(null);
  const [copyingId, setCopyingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<string, string>>({});

  const [sheetMode, setSheetMode] = useState<"closed" | "add" | "edit">("closed");
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/notes", { cache: "no-store" });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(getErrorMessage(body, "Could not load notes."));
        return;
      }
      const list = Array.isArray(body?.data) ? (body.data as NoteItem[]) : [];
      setNotes(list);
    } catch {
      setError("Network error while loading notes. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/notes", { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (controller.signal.aborted) return;
        if (!res.ok) {
          setError(getErrorMessage(body, "Could not load notes."));
          return;
        }
        const list = Array.isArray(body?.data) ? (body.data as NoteItem[]) : [];
        setNotes(list);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Network error while loading notes. Please try again.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const clearRevealed = useCallback((id: string) => {
    setRevealed((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const filteredNotes = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matches = notes.filter((note) => {
      if (filter !== "all" && note.category !== filter) return false;
      if (query && !note.title.toLowerCase().includes(query)) return false;
      return true;
    });
    return sortNotes(matches);
  }, [notes, filter, search]);

  async function handleToggleReveal(note: NoteItem) {
    if (note.id in revealed) {
      clearRevealed(note.id);
      setRowError((prev) => {
        if (!(note.id in prev)) return prev;
        const next = { ...prev };
        delete next[note.id];
        return next;
      });
      return;
    }

    setRevealingId(note.id);
    setRowError((prev) => {
      if (!(note.id in prev)) return prev;
      const next = { ...prev };
      delete next[note.id];
      return next;
    });

    try {
      const full = await fetchDecryptedNote(note.id);
      setRevealed((prev) => ({ ...prev, [note.id]: full.content ?? "" }));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not decrypt note.";
      setRowError((prev) => ({ ...prev, [note.id]: message }));
    } finally {
      setRevealingId((current) => (current === note.id ? null : current));
    }
  }

  async function handleCopySecret(note: NoteItem) {
    setCopyingId(note.id);
    setRowError((prev) => {
      if (!(note.id in prev)) return prev;
      const next = { ...prev };
      delete next[note.id];
      return next;
    });

    try {
      let secretText = revealed[note.id];
      if (secretText === undefined) {
        const full = await fetchDecryptedNote(note.id);
        secretText = full.content ?? "";
      }
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard is unavailable in this browser.");
      }
      await navigator.clipboard.writeText(secretText);
      setCopiedId(note.id);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedId((current) => (current === note.id ? null : current));
      }, 2000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not copy secret.";
      setRowError((prev) => ({ ...prev, [note.id]: message }));
    } finally {
      setCopyingId((current) => (current === note.id ? null : current));
    }
  }

  function openAdd() {
    setEditingNote(null);
    setSheetMode("add");
  }

  function openEdit(note: NoteItem) {
    setEditingNote(note);
    setSheetMode("edit");
  }

  function closeSheet() {
    setSheetMode("closed");
    setEditingNote(null);
  }

  function handleSaved(saved: NoteItem) {
    clearRevealed(saved.id);
    setNotes((prev) => {
      const exists = prev.some((n) => n.id === saved.id);
      if (exists) return prev.map((n) => (n.id === saved.id ? saved : n));
      return [saved, ...prev];
    });
    closeSheet();
  }

  function handleDeleted(id: string) {
    clearRevealed(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
    closeSheet();
  }

  const secretCount = notes.filter((n) => n.isSecret).length;

  return (
    <Screen action={{ icon: "add", label: "Add note", onClick: openAdd }}>
      <PageHeading lead="Private" accent="notes">
        {loading
          ? "Loading your private notes and encrypted secrets…"
          : notes.length === 0
            ? "Keep personal notes, activity logs, and encrypted passwords in one quiet place."
            : `${notes.length} ${notes.length === 1 ? "entry" : "entries"} saved${
                secretCount > 0 ? ` · ${secretCount} encrypted at rest` : ""
              }.`}
      </PageHeading>

      <div className="flex flex-col gap-gutter-md">
        <div className="relative">
          <Icon
            name="search"
            className="pointer-events-none absolute left-gutter-md top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes by title…"
            aria-label="Search notes by title"
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="flex flex-wrap gap-gutter-sm" role="group" aria-label="Filter notes by category">
          {FILTERS.map((item) => (
            <Chip key={item.id} selected={filter === item.id} onClick={() => setFilter(item.id)}>
              {item.label}
            </Chip>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-gutter-md rounded-md border border-error/40 bg-surface-container-low p-gutter-lg"
        >
          <p className="text-body-md text-error">{error}</p>
          <button
            type="button"
            onClick={() => void loadNotes()}
            className="inline-flex min-h-touch-target items-center justify-center gap-gutter-sm self-start rounded-full border border-outline-variant bg-surface px-gutter-lg text-label-lg text-on-surface transition duration-[120ms] hover:border-primary hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Icon name="refresh" className="text-[18px]" />
            Retry
          </button>
        </div>
      )}

      <Section
        title={filter === "all" ? "All notes" : FILTERS.find((f) => f.id === filter)?.label ?? "Notes"}
        aside={loading ? "Loading…" : `${filteredNotes.length} ${filteredNotes.length === 1 ? "note" : "notes"}`}
      >
        <ul className={ruledList}>
          {loading ? (
            <li role="status" className="py-gutter-xl text-center text-body-md text-on-surface-variant">
              Loading notes…
            </li>
          ) : filteredNotes.length === 0 ? (
            <li className="py-gutter-xl text-center text-body-md text-on-surface-variant">
              {notes.length === 0
                ? "No notes yet. Tap + above or the button below to add your first note."
                : "No notes match your search or filter."}
            </li>
          ) : (
            filteredNotes.map((note) => {
              const isRevealed = note.id in revealed;
              const isRevealing = revealingId === note.id;
              const isCopying = copyingId === note.id;
              const isCopied = copiedId === note.id;
              const isAccentBadge = note.category === "password" || note.category === "important";

              return (
                <li key={note.id} className="flex flex-col gap-gutter-sm py-gutter-md">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        {note.pinned && (
                          <span
                            title="Pinned"
                            aria-label="Pinned"
                            className="inline-flex items-center text-primary"
                          >
                            <Icon name="push_pin" filled className="text-[16px]" />
                          </span>
                        )}
                        <h3 className="break-words text-body-lg font-medium text-on-surface">{note.title}</h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <span
                          className={`inline-flex items-center rounded-sm border px-gutter-sm py-0.5 text-label-sm uppercase tracking-wider ${
                            isAccentBadge
                              ? "border-primary/40 bg-primary-container text-primary"
                              : "border-outline-variant bg-surface-container-low text-on-surface-variant"
                          }`}
                        >
                          {CATEGORY_BADGE_LABELS[note.category] ?? note.category}
                        </span>
                        {note.isSecret && (
                          <span className="inline-flex items-center gap-1 text-label-sm text-primary">
                            <Icon name="lock" className="text-[14px]" />
                            Encrypted
                          </span>
                        )}
                      </div>
                    </div>

                    <IconButton
                      icon="edit"
                      label={`Edit ${note.title}`}
                      title="Edit note"
                      onClick={() => openEdit(note)}
                    />
                  </div>

                  {note.isSecret ? (
                    <div className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm">
                      <div className="flex items-start gap-gutter-sm">
                        <Icon name="lock" className="mt-1 shrink-0 text-[16px] text-primary" />
                        {isRevealed ? (
                          <p className="min-w-0 flex-1 whitespace-pre-wrap break-all font-mono text-body-md text-on-surface">
                            {revealed[note.id]}
                          </p>
                        ) : (
                          <span
                            aria-label="Encrypted content hidden"
                            className="font-mono text-body-md tracking-widest text-on-surface-variant select-none"
                          >
                            ••••••••••••
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <button
                          type="button"
                          disabled={isRevealing}
                          onClick={() => void handleToggleReveal(note)}
                          className="inline-flex min-h-[36px] items-center gap-gutter-xs rounded-full border border-outline-variant bg-surface px-gutter-md text-label-lg text-on-surface transition duration-[120ms] enabled:hover:border-primary enabled:hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
                        >
                          <Icon name={isRevealed ? "visibility_off" : "visibility"} className="text-[16px]" />
                          {isRevealing ? "Decrypting…" : isRevealed ? "Hide" : "Reveal"}
                        </button>

                        <button
                          type="button"
                          disabled={isCopying}
                          onClick={() => void handleCopySecret(note)}
                          className="inline-flex min-h-[36px] items-center gap-gutter-xs rounded-full border border-outline-variant bg-surface px-gutter-md text-label-lg text-on-surface transition duration-[120ms] enabled:hover:border-primary enabled:hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
                        >
                          <Icon name={isCopied ? "check" : "content_copy"} className="text-[16px]" />
                          {isCopied ? "Copied" : isCopying ? "Copying…" : "Copy"}
                        </button>
                      </div>

                      {rowError[note.id] && (
                        <p role="alert" className="text-body-md text-error">
                          {rowError[note.id]}
                        </p>
                      )}
                    </div>
                  ) : (
                    note.content && (
                      <p className="whitespace-pre-wrap break-words text-body-md text-on-surface-variant">
                        {note.content}
                      </p>
                    )
                  )}
                </li>
              );
            })
          )}
        </ul>
      </Section>

      <PrimaryButton icon="add" className="w-full" onClick={openAdd}>
        Add new note
      </PrimaryButton>

      <BottomSheet
        open={sheetMode !== "closed"}
        title={sheetMode === "edit" ? "Edit note" : "Add a note"}
        onClose={closeSheet}
      >
        <NoteSheetForm
          key={editingNote?.id ?? "new"}
          note={sheetMode === "edit" ? editingNote : null}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
          onClose={closeSheet}
        />
      </BottomSheet>
    </Screen>
  );
}

function NoteSheetForm({
  note,
  onSaved,
  onDeleted,
  onClose,
}: {
  note: NoteItem | null;
  onSaved: (saved: NoteItem) => void;
  onDeleted: (id: string) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [category, setCategory] = useState<NoteCategory>(note?.category ?? "note");
  const [isSecret, setIsSecret] = useState(note ? note.isSecret || note.category === "password" : false);
  const [pinned, setPinned] = useState(note?.pinned ?? false);
  const [content, setContent] = useState(note && !note.isSecret ? (note.content ?? "") : "");

  const [loadingSecret, setLoadingSecret] = useState(Boolean(note?.isSecret));
  const [secretLoadError, setSecretLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const effectiveIsSecret = category === "password" || isSecret;

  const loadSecretForEdit = useCallback(
    async (signal?: AbortSignal) => {
      if (!note?.isSecret) return;
      setLoadingSecret(true);
      setSecretLoadError(null);
      try {
        const full = await fetchDecryptedNote(note.id, signal);
        setContent(full.content ?? "");
      } catch (err) {
        if (signal?.aborted) return;
        setSecretLoadError(err instanceof Error ? err.message : "Could not load decrypted content.");
      } finally {
        if (!signal?.aborted) setLoadingSecret(false);
      }
    },
    [note],
  );

  useEffect(() => {
    if (!note?.isSecret) return;
    const controller = new AbortController();
    fetchDecryptedNote(note.id, controller.signal)
      .then((full) => {
        if (!controller.signal.aborted) setContent(full.content ?? "");
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setSecretLoadError(err instanceof Error ? err.message : "Could not load decrypted content.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSecret(false);
      });
    return () => controller.abort();
  }, [note]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || loadingSecret || secretLoadError) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError("Title is required.");
      return;
    }
    if (trimmedTitle.length > 255) {
      setFormError("Title must be 255 characters or fewer.");
      return;
    }
    if (!content.trim()) {
      setFormError("Content is required.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      const url = note ? `/api/notes/${encodeURIComponent(note.id)}` : "/api/notes";
      const method = note ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          category,
          isSecret: effectiveIsSecret,
          content,
          pinned,
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body || typeof body !== "object" || !("data" in body)) {
        setFormError(getErrorMessage(body, "Could not save note."));
        return;
      }
      onSaved(body.data as NoteItem);
    } catch {
      setFormError("Network error while saving note. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(): Promise<boolean> {
    if (!note) return false;
    setFormError(null);
    try {
      const res = await fetch(`/api/notes/${encodeURIComponent(note.id)}`, {
        method: "DELETE",
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setFormError(getErrorMessage(body, "Could not delete note."));
        return false;
      }
      onDeleted(note.id);
      return true;
    } catch {
      setFormError("Network error while deleting note. Please try again.");
      return false;
    }
  }

  return (
    <>
      {formError && (
        <p role="alert" className="text-body-md text-error">
          {formError}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-lg">
        <Field label="Title">
          <input
            type="text"
            name="title"
            required
            maxLength={255}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Wi-Fi password, meeting notes…"
            className={inputClass}
          />
        </Field>

        <Field label="Category">
          <select
            name="category"
            value={category}
            onChange={(e) => {
              const nextCategory = e.target.value as NoteCategory;
              setCategory(nextCategory);
              if (nextCategory === "password") {
                setIsSecret(true);
              }
            }}
            className={inputClass}
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </Field>

        <div className="flex flex-col gap-gutter-xs">
          <label className="flex min-h-touch-target cursor-pointer items-center gap-gutter-md rounded-md px-gutter-xs text-body-md text-on-surface">
            <input
              type="checkbox"
              name="isSecret"
              checked={effectiveIsSecret}
              disabled={category === "password"}
              onChange={(e) => setIsSecret(e.target.checked)}
              className="h-5 w-5 rounded border-outline bg-surface-container-low text-primary focus:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
            />
            <span className="flex flex-col">
              <span>Encrypt at rest (secret / password)</span>
              {category === "password" && (
                <span className="text-label-sm text-on-surface-variant">
                  Always enabled for password notes
                </span>
              )}
            </span>
          </label>

          <label className="flex min-h-touch-target cursor-pointer items-center gap-gutter-md rounded-md px-gutter-xs text-body-md text-on-surface">
            <input
              type="checkbox"
              name="pinned"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="h-5 w-5 rounded border-outline bg-surface-container-low text-primary focus:ring-primary"
            />
            <span>Pin to top</span>
          </label>
        </div>

        <Field label="Content">
          {loadingSecret ? (
            <div
              role="status"
              className="flex min-h-[120px] items-center justify-center rounded-md border border-outline bg-surface-container-low px-gutter-md py-gutter-sm text-body-md text-on-surface-variant"
            >
              Decrypting content…
            </div>
          ) : secretLoadError ? (
            <div
              role="alert"
              className="flex flex-col gap-gutter-sm rounded-md border border-error/40 bg-surface-container-low p-gutter-md"
            >
              <p className="text-body-md text-error">{secretLoadError}</p>
              <button
                type="button"
                onClick={() => void loadSecretForEdit()}
                className="inline-flex min-h-[36px] items-center gap-gutter-xs self-start rounded-full border border-outline-variant bg-surface px-gutter-md text-label-lg text-on-surface hover:border-primary hover:bg-primary-container"
              >
                <Icon name="refresh" className="text-[16px]" />
                Retry decrypt
              </button>
            </div>
          ) : (
            <textarea
              name="content"
              rows={5}
              required
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder={effectiveIsSecret ? "Enter secret, password, or recovery key…" : "Write your note…"}
              className={`${inputClass} min-h-[120px] resize-y`}
            />
          )}
        </Field>

        <PrimaryButton
          type="submit"
          disabled={saving || loadingSecret || Boolean(secretLoadError)}
          className="w-full"
        >
          {saving ? "Saving…" : note ? "Save changes" : "Save note"}
        </PrimaryButton>
      </form>

      {note && (
        <DeleteButton
          warning="This permanently deletes this note."
          onDelete={handleDelete}
          onDeleted={onClose}
        />
      )}
    </>
  );
}
