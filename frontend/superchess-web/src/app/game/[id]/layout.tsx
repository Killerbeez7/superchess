import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Game", template: "%s · SuperChess" } };

export default function Layout({ children }: LayoutProps<"/game/[id]">) {
  return children;
}
