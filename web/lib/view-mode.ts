"use client";

import { useStoredChoice } from "@/lib/stored-choice";

export type PostViewMode = "popup" | "split";

export function usePostViewMode() {
  return useStoredChoice<PostViewMode>("postViewMode", ["popup", "split"], "split");
}
