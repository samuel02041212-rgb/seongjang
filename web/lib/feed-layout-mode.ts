"use client";

import { useStoredChoice } from "@/lib/stored-choice";

export type FeedLayoutMode = "daily" | "timeline";
export const FEED_LAYOUT_TIMELINE = "timeline" as const;

export function useFeedLayoutMode() {
  return useStoredChoice<FeedLayoutMode>(
    "feedLayoutMode",
    ["daily", "timeline"],
    "timeline",
  );
}
