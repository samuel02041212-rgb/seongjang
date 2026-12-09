"use client";

import { useCallback, useEffect } from "react";

import { useStoredChoice } from "@/lib/stored-choice";

export type Theme = "light" | "dark";

function applyTheme(t: Theme) {
  document.documentElement.classList.toggle("dark", t === "dark");
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, store] = useStoredChoice<Theme>("theme", ["light", "dark"], "light");

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "theme") applyTheme(e.newValue === "dark" ? "dark" : "light");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = useCallback(
    (t: Theme) => {
      store(t);
      applyTheme(t);
    },
    [store],
  );

  return [theme, setTheme];
}
