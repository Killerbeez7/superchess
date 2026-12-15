import type { Metadata } from "next";
import { GamesClient } from "./GamesClient";

export const metadata: Metadata = { title: "Your games" };

export default function GamesPage() {
  return <GamesClient />;
}
