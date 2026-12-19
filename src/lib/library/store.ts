import { useSyncExternalStore } from "react";
import * as A from "./actions";
import { settleReservations } from "./rules";
import { createSeed } from "./seed";
import type { DB, Result, User } from "./types";

const DB_KEY = "maktaba.db.v1";
const SESSION_KEY = "maktaba.session";

export interface AppState {
  db: DB;
  userId: string | null;
}

let state: AppState | null = null;
const listeners = new Set<() => void>();

function load(): AppState {
  const now = new Date();
  let db: DB | null = null;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) db = JSON.parse(raw) as DB;
  } catch {
    db = null;
  }
  if (!db || !Array.isArray(db.books) || !Array.isArray(db.users)) db = createSeed(now);
  db = settleReservations(db, now);
  const userId = localStorage.getItem(SESSION_KEY);
  const valid = userId && db.users.some((u) => u.id === userId) ? userId : null;
  const next = { db, userId: valid };
  persist(next);
  return next;
}

function persist(s: AppState) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(s.db));
    if (s.userId) localStorage.setItem(SESSION_KEY, s.userId);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage full or blocked: keep working in memory for this visit.
  }
}

function set(next: AppState) {
  state = next;
  persist(next);
  listeners.forEach((l) => l());
}

function get(): AppState {
  if (!state) state = load();
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === DB_KEY || e.key === SESSION_KEY || e.key === null) {
      state = load();
      listeners.forEach((l) => l());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Null while rendering on the server and during hydration; the saved data after. */
export function useApp(): AppState | null {
  return useSyncExternalStore(subscribe, get, () => null);
}

type Outcome = { ok: true } | { ok: false; reason: string };

function run(fn: (db: DB, now: Date) => Result): Outcome {
  const now = new Date();
  const current = get();
  const result = fn(current.db, now);
  if (!result.ok) return result;
  set({ ...current, db: settleReservations(result.db, now) });
  return { ok: true };
}

function currentUser(): User | undefined {
  const s = get();
  return s.db.users.find((u) => u.id === s.userId);
}

/** Staff-only changes are refused unless a librarian is signed in. */
function asLibrarian(fn: (db: DB, now: Date) => Result): Outcome {
  if (currentUser()?.role !== "librarian") return { ok: false, reason: "Librarians only." };
  return run(fn);
}

/** Member changes always apply to the signed-in member, never to someone else. */
function asMember(fn: (db: DB, now: Date, memberId: string) => Result): Outcome {
  const user = currentUser();
  if (!user || user.role !== "member") return { ok: false, reason: "Please sign in as a member." };
  return run((db, now) => fn(db, now, user.id));
}

export const library = {
  login(email: string, password: string): { ok: true; user: User } | { ok: false; reason: string } {
    const s = get();
    const user = s.db.users.find((u) => u.email === email.trim().toLowerCase());
    if (!user || user.password !== password)
      return { ok: false, reason: "Wrong email or password." };
    set({ ...s, userId: user.id });
    return { ok: true, user };
  },
  logout() {
    set({ ...get(), userId: null });
  },
  register(input: A.MemberInput): Outcome {
    const out = run((db, now) => A.saveMember(db, input, null, now));
    if (!out.ok) return out;
    const s = get();
    const user = s.db.users.find((u) => u.email === input.email.trim().toLowerCase());
    if (user) set({ ...s, userId: user.id });
    return out;
  },
  updateProfile(name: string, phone: string): Outcome {
    const user = currentUser();
    if (!user) return { ok: false, reason: "Please sign in." };
    if (!name.trim()) return { ok: false, reason: "Name is required." };
    return run((db) => ({
      ok: true,
      db: {
        ...db,
        users: db.users.map((u) =>
          u.id === user.id ? { ...u, name: name.trim(), phone: phone.trim() } : u,
        ),
      },
    }));
  },
  resetDemo() {
    const now = new Date();
    const db = settleReservations(createSeed(now), now);
    const s = get();
    set({ db, userId: db.users.some((u) => u.id === s.userId) ? s.userId : null });
  },

  borrow: (bookId: string) => asMember((db, now, me) => A.borrowBook(db, me, bookId, now)),
  reserve: (bookId: string) => asMember((db, now, me) => A.reserveBook(db, me, bookId, now)),
  cancelReservation: (id: string) => asMember((db, _n, me) => A.cancelReservation(db, id, me)),
  renew: (loanId: string) => asMember((db, now, me) => A.renewLoan(db, loanId, me, now)),
  payFine: (fineId: string) => asMember((db, now, me) => A.payFine(db, fineId, me, now)),

  issue: (memberId: string, bookId: string) =>
    asLibrarian((db, now) => A.borrowBook(db, memberId, bookId, now)),
  returnBook: (loanId: string, payNow: boolean) =>
    asLibrarian((db, now) => A.returnBook(db, loanId, payNow, now)),
  recordPayment: (fineId: string) => asLibrarian((db, now) => A.payFine(db, fineId, null, now)),
  saveBook: (input: A.BookInput, id: string | null) =>
    asLibrarian((db, now) => A.saveBook(db, input, id, now)),
  deleteBook: (id: string) => asLibrarian((db) => A.deleteBook(db, id)),
  saveMember: (input: A.MemberInput, id: string | null) =>
    asLibrarian((db, now) => A.saveMember(db, input, id, now)),
  setMemberStatus: (id: string, status: User["status"]) =>
    asLibrarian((db) => A.setMemberStatus(db, id, status)),
  deleteMember: (id: string) => asLibrarian((db) => A.deleteMember(db, id)),
};
