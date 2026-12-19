import { createContext, useContext } from "react";
import type { DB, User } from "@/lib/library/types";

export interface LibraryContextValue {
  db: DB;
  user: User;
  now: Date;
}

export const LibraryContext = createContext<LibraryContextValue | null>(null);

/** The saved library data and the signed-in user, for pages inside the app shell. */
export function useLibrary(): LibraryContextValue {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("useLibrary must be used inside the app shell");
  return value;
}
