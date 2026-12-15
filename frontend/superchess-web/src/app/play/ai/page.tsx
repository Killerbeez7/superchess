import type { Metadata } from "next";
import { Suspense } from "react";

import { PlayAiClient } from "./PlayAiClient";

export const metadata: Metadata = { title: "Play the bot" };

export default function PlayAiPage() {
  return (
    <Suspense>
      <PlayAiClient />
    </Suspense>
  );
}
