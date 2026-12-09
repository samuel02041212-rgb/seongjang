"use client";

import { useSyncExternalStore } from "react";

const CHANGE_EVENT = "homeEditModeChange";

let open = false;

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function setHomeEditMode(next: boolean) {
  open = next;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function toggleHomeEditMode() {
  setHomeEditMode(!open);
}

export function useHomeEditMode(): [boolean, (next: boolean) => void] {
  return [useSyncExternalStore(subscribe, () => open, () => false), setHomeEditMode];
}
