import Link from "next/link";
import type { ComponentProps } from "react";
import clsx from "clsx";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-green text-on-green transition-[background-color,box-shadow] duration-200 hover:bg-green-hover hover:shadow-glow-green active:bg-green-press",
  secondary: "bg-raised text-ink shadow-[inset_0_1px_0_oklch(0.62_0.09_80/0.16),0_0_0_1px_var(--sc-line)] hover:bg-raised-hover",
  quiet: "bg-transparent text-ink-muted hover:bg-raised hover:text-ink",
  danger: "bg-danger text-on-danger hover:brightness-110",
};

export function buttonClass(variant: ButtonVariant = "secondary", className?: string) {
  return clsx(
    "press inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4.5 text-body font-semibold whitespace-nowrap",
    "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
    variants[variant],
    className
  );
}

type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant };

export function Button({ variant, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: ButtonVariant };

export function ButtonLink({ variant, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}
