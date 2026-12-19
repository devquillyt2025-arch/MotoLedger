"use client";

import { AlertTriangle, X } from "lucide-react";
import { useEffect, useRef } from "react";

// Shared between stacked dialogs so closing a confirm doesn't unlock the sheet still open underneath.
let locks = 0;

/** Stops the page behind a dialog from scrolling (phones otherwise chain the sheet's scroll into it). */
export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    if (locks++ === 0) root.style.overflow = "hidden";
    return () => {
      if (--locks === 0) root.style.overflow = "";
    };
  }, [active]);
}

/** Pinned while a tall sheet scrolls, so the title and close button stay reachable. */
export const SHEET_HEADER = "sticky -top-5 z-10 -mx-5 -mt-5 mb-1 flex items-center justify-between gap-3 bg-zinc-900 px-5 pb-3 pt-5";
export const SHEET =
  "card max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-b-none border-zinc-700 bg-zinc-900 p-5 text-left pb-[calc(env(safe-area-inset-bottom)+1.25rem)] sm:rounded-2xl sm:pb-5";

/** Centered dialog on desktop, bottom sheet on phones. Closes on backdrop tap or Escape. */
export function Modal({
  title,
  onClose,
  children,
  z = "z-50",
}: {
  title: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  z?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollLock();

  useEffect(() => {
    // Only the topmost dialog answers Escape, so a confirm over an edit sheet closes just the confirm.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const dialogs = document.querySelectorAll('[role="dialog"]');
      if (dialogs[dialogs.length - 1] === ref.current) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className={`fixed inset-0 ${z} flex items-end justify-center bg-black/70 sm:items-center`} onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className={SHEET}
      >
        <div className={SHEET_HEADER}>
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="text-zinc-500 hover:text-zinc-300" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** "Are you sure?" step before anything destructive. Sits above other modals. */
export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Delete",
  busy = false,
  error,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal title={title} onClose={busy ? () => {} : onCancel} z="z-[60]">
      <div className="flex gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red-500/15 text-red-400">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <div className="text-sm text-zinc-300">{message}</div>
      </div>
      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" className="btn-ghost" onClick={onCancel} disabled={busy} autoFocus>
          No, keep it
        </button>
        <button type="button" className="btn bg-red-500 text-white hover:bg-red-400" onClick={onConfirm} disabled={busy}>
          {busy ? "Working…" : `Yes, ${confirmLabel.toLowerCase()}`}
        </button>
      </div>
    </Modal>
  );
}
