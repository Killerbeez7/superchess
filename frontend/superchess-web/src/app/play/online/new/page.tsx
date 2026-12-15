import type { Metadata } from "next";
import { Suspense } from "react";

import { NewOnlineGameClient } from "./NewOnlineGameClient";

export const metadata: Metadata = { title: "New game" };

export default function NewOnlineGamePage() {
  return (
    <Suspense>
      <NewOnlineGameClient />
    </Suspense>
  );
}
