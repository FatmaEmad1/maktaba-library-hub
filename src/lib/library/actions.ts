import { addDays } from "date-fns";
import { RULES } from "./config";
import {
  activeLoans,
  borrowChecks,
  dueDateFrom,
  firstFailure,
  fineFor,
  iso,
  lateDays,
  renewChecks,
  reserveChecks,
  unpaidFines,
} from "./rules";
import type { Book, DB, Result, User } from "./types";

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

const fail = (reason: string): Result => ({ ok: false, reason });

export function borrowBook(db: DB, memberId: string, bookId: string, now: Date): Result {
  const reason = firstFailure(borrowChecks(db, memberId, bookId));
  if (reason) return fail(reason);
  return {
    ok: true,
    db: {
      ...db,
      loans: [
        ...db.loans,
        {
          id: uid("loan"),
          bookId,
          memberId,
          borrowedAt: iso(now),
          dueAt: iso(dueDateFrom(now)),
          returnedAt: null,
          renewals: 0,
        },
      ],
      // Borrowing a book that was held for this member completes their reservation.
      reservations: db.reservations.map((r) =>
        r.bookId === bookId && r.memberId === memberId && r.status === "ready"
          ? { ...r, status: "fulfilled" as const }
          : r,
      ),
    },
  };
}

export function reserveBook(db: DB, memberId: string, bookId: string, now: Date): Result {
  const reason = firstFailure(reserveChecks(db, memberId, bookId));
  if (reason) return fail(reason);
  return {
    ok: true,
    db: {
      ...db,
      reservations: [
        ...db.reservations,
        {
          id: uid("res"),
          bookId,
          memberId,
          createdAt: iso(now),
          status: "waiting",
          readyAt: null,
          expiresAt: null,
        },
      ],
    },
  };
}

export function cancelReservation(db: DB, reservationId: string, memberId: string): Result {
  const r = db.reservations.find((x) => x.id === reservationId);
  if (!r || r.memberId !== memberId) return fail("Reservation not found.");
  if (r.status !== "waiting" && r.status !== "ready") return fail("This reservation is closed.");
  return {
    ok: true,
    db: {
      ...db,
      reservations: db.reservations.map((x) =>
        x.id === reservationId ? { ...x, status: "cancelled" as const } : x,
      ),
    },
  };
}

export function renewLoan(db: DB, loanId: string, memberId: string, now: Date): Result {
  const loan = db.loans.find((l) => l.id === loanId);
  if (!loan || loan.memberId !== memberId) return fail("Loan not found.");
  const reason = firstFailure(renewChecks(db, loanId, now));
  if (reason) return fail(reason);
  return {
    ok: true,
    db: {
      ...db,
      loans: db.loans.map((l) =>
        l.id === loanId
          ? {
              ...l,
              dueAt: iso(addDays(new Date(l.dueAt), RULES.loanDays)),
              renewals: l.renewals + 1,
            }
          : l,
      ),
    },
  };
}

/** Returns a book. A late return creates a fine of late days x the daily rate. */
export function returnBook(db: DB, loanId: string, payNow: boolean, now: Date): Result {
  const loan = db.loans.find((l) => l.id === loanId);
  if (!loan || loan.returnedAt) return fail("This loan is no longer active.");
  const amount = fineFor(loan.dueAt, now);
  return {
    ok: true,
    db: {
      ...db,
      loans: db.loans.map((l) => (l.id === loanId ? { ...l, returnedAt: iso(now) } : l)),
      fines:
        amount > 0
          ? [
              ...db.fines,
              {
                id: uid("fine"),
                loanId,
                memberId: loan.memberId,
                amount,
                lateDays: lateDays(loan.dueAt, now),
                status: payNow ? "paid" : "unpaid",
                createdAt: iso(now),
                paidAt: payNow ? iso(now) : null,
              },
            ]
          : db.fines,
    },
  };
}

export function payFine(db: DB, fineId: string, memberId: string | null, now: Date): Result {
  const fine = db.fines.find((f) => f.id === fineId);
  if (!fine || (memberId !== null && fine.memberId !== memberId)) return fail("Fine not found.");
  if (fine.status === "paid") return fail("This fine is already paid.");
  return {
    ok: true,
    db: {
      ...db,
      fines: db.fines.map((f) =>
        f.id === fineId ? { ...f, status: "paid" as const, paidAt: iso(now) } : f,
      ),
    },
  };
}

export type BookInput = Omit<Book, "id" | "addedAt">;

export function saveBook(db: DB, input: BookInput, id: string | null, now: Date): Result {
  if (!input.title.trim() || !input.author.trim()) return fail("Title and author are required.");
  if (db.books.some((b) => b.id !== id && b.isbn.trim() && b.isbn === input.isbn.trim()))
    return fail("Another book already uses this ISBN.");
  const clean = { ...input, title: input.title.trim(), author: input.author.trim() };
  return {
    ok: true,
    db: {
      ...db,
      books: id
        ? db.books.map((b) => (b.id === id ? { ...b, ...clean } : b))
        : [{ ...clean, id: uid("book"), addedAt: iso(now) }, ...db.books],
    },
  };
}

export function bookDeleteBlock(db: DB, bookId: string): string | null {
  return db.loans.some((l) => l.bookId === bookId && !l.returnedAt) ? "On loan" : null;
}

export function deleteBook(db: DB, bookId: string): Result {
  const block = bookDeleteBlock(db, bookId);
  if (block) return fail("This book is on loan and can't be deleted.");
  return {
    ok: true,
    db: {
      ...db,
      books: db.books.filter((b) => b.id !== bookId),
      reservations: db.reservations.map((r) =>
        r.bookId === bookId && (r.status === "waiting" || r.status === "ready")
          ? { ...r, status: "cancelled" as const }
          : r,
      ),
    },
  };
}

export interface MemberInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export function saveMember(db: DB, input: MemberInput, id: string | null, now: Date): Result {
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim()) return fail("Name is required.");
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email address.");
  if (db.users.some((u) => u.id !== id && u.email === email))
    return fail("An account with this email already exists.");
  if (!id && input.password.length < 8) return fail("Password must be at least 8 characters.");
  if (id) {
    return {
      ok: true,
      db: {
        ...db,
        users: db.users.map((u) =>
          u.id === id
            ? {
                ...u,
                name: input.name.trim(),
                email,
                phone: input.phone.trim(),
                password: input.password || u.password,
              }
            : u,
        ),
      },
    };
  }
  const user: User = {
    id: uid("user"),
    name: input.name.trim(),
    email,
    phone: input.phone.trim(),
    password: input.password,
    role: "member",
    status: "active",
    joinedAt: iso(now),
  };
  return { ok: true, db: { ...db, users: [...db.users, user] } };
}

export function setMemberStatus(db: DB, id: string, status: User["status"]): Result {
  return {
    ok: true,
    db: { ...db, users: db.users.map((u) => (u.id === id ? { ...u, status } : u)) },
  };
}

export function memberDeleteBlock(db: DB, id: string): string | null {
  if (activeLoans(db, id).length > 0) return "Has books on loan";
  if (unpaidFines(db, id).length > 0) return "Has unpaid fines";
  return null;
}

export function deleteMember(db: DB, id: string): Result {
  const block = memberDeleteBlock(db, id);
  if (block) return fail(`${block} — can't delete this member yet.`);
  return {
    ok: true,
    db: {
      ...db,
      users: db.users.filter((u) => u.id !== id),
      reservations: db.reservations.map((r) =>
        r.memberId === id && (r.status === "waiting" || r.status === "ready")
          ? { ...r, status: "cancelled" as const }
          : r,
      ),
    },
  };
}
