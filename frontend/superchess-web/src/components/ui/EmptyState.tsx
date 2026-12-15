import Image from "next/image";
import type { ReactNode } from "react";

type EmptyStateProps = {
  art: "no-games" | "no-rooms" | "not-found" | "offline";
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
};

/** One drawing, one sentence, one action. */
export function EmptyState({ art, title, children, action, compact = false }: EmptyStateProps) {
  return (
    <div className="grid justify-items-center gap-1 px-4 py-6 text-center">
      <Image
        src={`/art/${art}.svg`}
        alt=""
        width={320}
        height={180}
        className={compact ? "mb-2 h-auto w-44" : "mb-3 h-auto w-60"}
      />
      <h3 className="font-display text-title font-semibold">{title}</h3>
      {children ? <p className="max-w-[40ch] text-ink-muted">{children}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
