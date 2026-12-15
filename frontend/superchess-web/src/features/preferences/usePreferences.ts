"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  applyPreferences,
  getPreferences,
  getServerPreferences,
  subscribeToPreferences,
} from "./preferences";

export function usePreferences() {
  return useSyncExternalStore(subscribeToPreferences, getPreferences, getServerPreferences);
}

/** Mount once. Follows the device theme while "Match device" is chosen. */
export function usePreferenceEffects() {
  const preferences = usePreferences();

  useEffect(() => {
    applyPreferences(preferences);
    if (preferences.theme !== "system") return;

    const query = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => applyPreferences(preferences);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [preferences]);

  return preferences;
}
