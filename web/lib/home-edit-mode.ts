"use client";

import { useCallback, useEffect, useState } from "react";

const CHANGE_EVENT = "homeEditModeChange";

let open = false;

export function toggleHomeEditMode() {
  open = !open;
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: open }));
}

export function setHomeEditMode(next: boolean) {
  open = next;
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: open }));
}

export function useHomeEditMode(): [boolean, (next: boolean) => void] {
  const [state, setState] = useState(open);

  useEffect(() => {
    setState(open);
    const onChange = (e: Event) => {
      setState(Boolean((e as CustomEvent<boolean>).detail));
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, []);

  const set = useCallback((next: boolean) => {
    setHomeEditMode(next);
  }, []);

  return [state, set];
}
