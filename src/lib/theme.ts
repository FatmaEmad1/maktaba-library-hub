import { useSyncExternalStore } from "react";

const KEY = "maktaba.theme";
const listeners = new Set<() => void>();

const isDark = () => document.documentElement.classList.contains("dark");

export function setDark(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem(KEY, dark ? "dark" : "light");
  } catch {
    // Ignore: the choice still applies for this visit.
  }
  listeners.forEach((l) => l());
}

export function useDark(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    isDark,
    () => false,
  );
}

/** Runs before first paint so a saved dark choice never flashes light. */
export const themeScript = `try{var t=localStorage.getItem("${KEY}");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;
