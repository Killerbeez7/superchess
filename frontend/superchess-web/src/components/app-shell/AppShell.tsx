import { AppNav } from "./AppNav";
import { Scene } from "./Scene";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-toast rounded-control bg-green px-4 py-3 font-semibold text-on-green focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Scene />
      <AppNav />
      <div className="relative z-[1] min-w-0 lg:pl-[var(--sc-nav)] phone-land:pl-16">{children}</div>
    </>
  );
}
