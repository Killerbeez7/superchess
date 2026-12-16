import clsx from "clsx";

/** The crest: a gold knight on a stone shield. Built by scripts/build-brand.mjs. */
export function LogoMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small static SVG; next/image adds nothing here
    <img
      src="/brand/crest.svg"
      alt=""
      aria-hidden
      width={36}
      height={36}
      className={clsx("shrink-0 drop-shadow-[0_2px_6px_oklch(0.05_0.005_60/0.6)]", className)}
    />
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className="size-9" />
      <span
        className={clsx(
          "font-display text-[1rem] leading-none font-bold tracking-[0.09em] text-brass-ink uppercase",
          compact && "max-[359px]:sr-only"
        )}
      >
        SuperChess
      </span>
    </span>
  );
}
