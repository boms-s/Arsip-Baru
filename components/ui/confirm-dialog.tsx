"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, AlertTriangle, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const FOCUSABLE_SELECTOR = [
  "a[href]:not([disabled])",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "textarea:not([disabled])",
  "select:not([disabled])",
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
].join(", ");

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  error?: string;
  requireConfirmText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (props.open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      return;
    }

    if (previousFocusRef.current) {
      const target = previousFocusRef.current;
      previousFocusRef.current = null;
      target.focus();
    }
  }, [props.open]);

  if (!props.open) return null;

  return <ConfirmDialogPanel {...props} />;
}

function ConfirmDialogPanel({
  title,
  description,
  confirmLabel = "Ya, hapus",
  cancelLabel = "Batal",
  loading = false,
  error = "",
  requireConfirmText,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const confirmInputId = useId();

  const [typedText, setTypedText] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  const confirmTextMatches =
    !requireConfirmText ||
    typedText.trim().toUpperCase() === requireConfirmText.toUpperCase();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      cancelButtonRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!loading) onCancel();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((element) => element.offsetParent !== null);

        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (
            !active ||
            active === first ||
            !dialogRef.current.contains(active)
          ) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          !active ||
          active === last ||
          !dialogRef.current.contains(active)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [loading, onCancel]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0B2447]/50 p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClick={(event) => event.stopPropagation()}
        className="animate-content-enter w-full max-w-md rounded-2xl border border-[#E5EAF2] bg-white p-6 shadow-[0_24px_60px_rgba(11,36,71,0.22)]"
      >
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDE8E8] text-[#D61F26]">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              className="text-lg font-bold leading-snug text-[#0B2447]"
            >
              {title}
            </h2>
            <p
              id={descriptionId}
              className="mt-1.5 text-sm leading-relaxed text-[#6B7A90]"
            >
              {description}
            </p>
          </div>
        </div>

        {requireConfirmText && (
          <div className="mt-4">
            <label
              htmlFor={confirmInputId}
              className="block text-xs font-semibold text-[#0B2447]"
            >
              Ketik{" "}
              <span className="rounded bg-[#FDE8E8] px-1.5 py-0.5 font-mono text-[#D61F26]">
                {requireConfirmText}
              </span>{" "}
              untuk melanjutkan
            </label>
            <input
              id={confirmInputId}
              type="text"
              value={typedText}
              disabled={loading}
              autoComplete="off"
              onChange={(event) => setTypedText(event.target.value)}
              placeholder={requireConfirmText}
              className="mt-2 h-11 w-full rounded-xl border border-[#E5EAF2] bg-white px-3.5 text-sm font-semibold uppercase tracking-wider text-[#0B2447] outline-none transition placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-[#94A3B8] focus:border-[#D61F26] focus:ring-4 focus:ring-[#D61F26]/10 disabled:bg-[#F5F7FB]"
            />
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F8B4B4] bg-[#FDE8E8] px-3.5 py-2.5 text-xs font-medium text-[#C81E1E]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button
            ref={cancelButtonRef}
            type="button"
            variant="ghost"
            disabled={loading}
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={loading || !confirmTextMatches}
            onClick={onConfirm}
            className="w-full sm:w-auto"
          >
            {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
            <span>{loading ? "Menghapus..." : confirmLabel}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
