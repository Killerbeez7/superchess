import type { Metadata } from "next";
import { Suspense } from "react";

import { LocalGameClient } from "./LocalGameClient";

export const metadata: Metadata = { title: "Offline game" };

export default function LocalGamePage() {
  return (
    <Suspense>
      <LocalGameClient />
    </Suspense>
  );
}
