"use client";

import { ChoiceGroup } from "@/components/ui/fields";

export type GameModeId = "classical" | "battlegrounds" | "special-event";

const MODES = [
  { value: "classical" as const, label: "Classical", description: "Standard chess rules" },
  { value: "battlegrounds" as const, label: "Battlegrounds", description: "Arena rules", disabled: true, badge: "Coming soon" },
  { value: "special-event" as const, label: "Special Event", description: "Limited-time rules", disabled: true, badge: "Coming soon" },
];

/** Only Classical is playable. The other modes are shown as what is coming. */
export function GameModePicker() {
  return <ChoiceGroup legend="Mode" value="classical" onChange={() => undefined} choices={MODES} />;
}
