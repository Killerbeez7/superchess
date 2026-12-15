"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** "sheet" rises from the bottom on phones and is a centred dialog elsewhere. */
  variant?: "dialog" | "sheet";
  width?: string;
};

/**
 * Native <dialog>: focus moves in, is trapped, returns to the trigger, and
 * Escape closes. Content stays mounted until the closing transition ends.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  variant = "dialog",
  width = "26rem",
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [isRendered, setIsRendered] = useState(open);

  if (open && !isRendered) {
    setIsRendered(true);
  }

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, isRendered]);

  if (!isRendered) return null;

  return (
    <dialog
      ref={ref}
      data-variant={variant}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className="sc-dialog"
      style={{ width }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && !open) setIsRendered(false);
      }}
    >
      <div className={clsx("p-6 sm:p-7", variant === "sheet" && "max-sm:pt-3")}>
        {variant === "sheet" ? (
          <div aria-hidden className="mx-auto mb-4 h-1 w-10 rounded-full bg-line sm:hidden" />
        ) : null}
        <h2 id={titleId} className="font-display text-title font-semibold">
          {title}
        </h2>
        {description ? (
          <p id={descriptionId} className="mt-1.5 text-ink-muted">
            {description}
          </p>
        ) : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </dialog>
  );
}
