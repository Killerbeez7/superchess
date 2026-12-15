"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import clsx from "clsx";
import { FaBookOpen, FaChessKnight, FaCircleInfo, FaGear, FaHouse, FaUser } from "react-icons/fa6";

import { Logo, LogoMark } from "@/components/brand/Logo";
import { useAuth } from "@/features/auth/hooks/useAuth";

import { useShellDialogs } from "./ShellDialogs";

const LINKS: { href: string; label: string; icon: ReactNode; match: (path: string) => boolean }[] = [
  { href: "/", label: "Home", icon: <FaHouse />, match: (p) => p === "/" },
  { href: "/play", label: "Play", icon: <FaChessKnight />, match: (p) => p.startsWith("/play") || p.startsWith("/game/") },
  { href: "/games", label: "Games", icon: <FaBookOpen />, match: (p) => p.startsWith("/games") },
  { href: "/about", label: "About", icon: <FaCircleInfo />, match: (p) => p.startsWith("/about") },
];

const itemClass = (active: boolean) =>
  clsx(
    "press relative flex min-h-11 items-center gap-3 rounded-control px-3 font-medium",
    active
      ? "bg-raised font-semibold text-ink before:absolute before:inset-y-2.5 before:-left-3 before:w-[3px] before:rounded-r-full before:bg-brass"
      : "text-ink-muted hover:bg-raised hover:text-ink"
  );

const iconButton =
  "press grid size-11 place-items-center rounded-control text-[1.05rem] text-ink-muted hover:bg-raised hover:text-ink";

/**
 * Desktop: a side rail. Phones upright: a top bar. Phones sideways: a narrow
 * rail, so the board can use the full height.
 */
export function AppNav() {
  const pathname = usePathname();
  const { user, isReady } = useAuth();
  const { openSettings, openAccount } = useShellDialogs();
  const accountLabel = !isReady ? "Account" : user ? `Account, ${user.displayName}` : "Sign in";

  return (
    <>
      {/* Side rail on desktops. */}
      <nav
        aria-label="Main"
        className="fixed inset-y-0 left-0 z-nav hidden w-[var(--sc-nav)] flex-col border-r border-line bg-well/88 px-3 py-5 backdrop-blur-md lg:flex"
      >
        <Link href="/" aria-label="SuperChess home" className="mb-7 rounded-control px-2 py-1">
          <Logo />
        </Link>
        <ul className="grid gap-1">
          {LINKS.map((link) => {
            const active = link.match(pathname);
            return (
              <li key={link.href}>
                <Link href={link.href} aria-current={active ? "page" : undefined} className={itemClass(active)}>
                  <span className="w-5 text-center text-[1rem]" aria-hidden>
                    {link.icon}
                  </span>
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-auto grid gap-1 border-t border-line pt-4">
          <button type="button" onClick={openSettings} className={itemClass(false)}>
            <span className="w-5 text-center" aria-hidden>
              <FaGear />
            </span>
            Settings
          </button>
          <button type="button" onClick={openAccount} disabled={!isReady} className={clsx(itemClass(false), "text-left")}>
            <span className="w-5 text-center" aria-hidden>
              <FaUser />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold text-ink">{user?.displayName ?? (isReady ? "Sign in" : "Account")}</span>
              {user ? <span className="block truncate text-small">{user.email}</span> : null}
            </span>
          </button>
        </div>
      </nav>

      {/* Top bar on phones and tablets, a narrow rail on phones held sideways. */}
      <header
        className={clsx(
          "sticky top-0 z-nav flex h-[var(--sc-topbar)] items-center gap-1 border-b border-line bg-well/88 px-2 backdrop-blur-md lg:hidden phone-land:border-r phone-land:border-b-0",
          "phone-land:fixed phone-land:inset-y-0 phone-land:left-0 phone-land:h-auto phone-land:w-16 phone-land:flex-col phone-land:py-2"
        )}
      >
        <Link href="/" aria-label="SuperChess home" className="mr-auto rounded-control px-1.5 py-1 phone-land:mr-0 phone-land:mb-2">
          <span className="phone-land:hidden">
            <Logo compact />
          </span>
          <LogoMark className="hidden size-9 phone-land:grid" />
        </Link>
        <nav aria-label="Main" className="contents">
          {LINKS.slice(1).map((link) => {
            const active = link.match(pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-label={link.label}
                aria-current={active ? "page" : undefined}
                className={clsx(iconButton, active && "bg-raised text-ink")}
              >
                {link.icon}
              </Link>
            );
          })}
        </nav>
        <button type="button" aria-label="Settings" onClick={openSettings} className={clsx(iconButton, "phone-land:mt-auto")}>
          <FaGear />
        </button>
        <button type="button" aria-label={accountLabel} onClick={openAccount} disabled={!isReady} className={iconButton}>
          <FaUser />
        </button>
      </header>
    </>
  );
}
