import { addDays, differenceInCalendarDays } from "date-fns";
import { RULES } from "./config";
import type { BookStatus, DB, Fine, Loan, Reservation, RuleCheck } from "./types";

export const iso = (d: Date) => d.toISOString();

export function activeLoans(db: DB, memberId: string): Loan[] {
  return db.loans.filter((l) => l.memberId === memberId && !l.returnedAt);
}

export function unpaidFines(db: DB, memberId: string): Fine[] {
  return db.fines.filter((f) => f.memberId === memberId && f.status === "unpaid");
}

export function unpaidTotal(db: DB, memberId: string): number {
  return unpaidFines(db, memberId).reduce((sum, f) => sum + f.amount, 0);
}

/** Whole calendar days a loan is late at the given moment (0 when on time). */
export function lateDays(dueAt: string, at: Date): number {
  return Math.max(0, differenceInCalendarDays(at, new Date(dueAt)));
}

export function fineFor(dueAt: string, at: Date): number {
  return lateDays(dueAt, at) * RULES.finePerDay;
}

/** Days until the due date; negative when overdue. */
export function daysLeft(dueAt: string, now: Date): number {
  return differenceInCalendarDays(new Date(dueAt), now);
}

export type LoanState = "returned" | "overdue" | "dueSoon" | "onTime";

export function loanState(loan: Loan, now: Date): LoanState {
  if (loan.returnedAt) return "returned";
  const left = daysLeft(loan.dueAt, now);
  if (left < 0) return "overdue";
  if (left <= RULES.dueSoonDays) return "dueSoon";
  return "onTime";
}

export function dueDateFrom(start: Date): Date {
  return addDays(start, RULES.loanDays);
}

export function activeLoanForBook(db: DB, bookId: string): Loan | undefined {
  return db.loans.find((l) => l.bookId === bookId && !l.returnedAt);
}

/** The reservation a returned book is currently being held for, if any. */
export function heldReservation(db: DB, bookId: string): Reservation | undefined {
  return db.reservations.find((r) => r.bookId === bookId && r.status === "ready");
}

export function openReservations(db: DB, bookId: string): Reservation[] {
  return db.reservations
    .filter((r) => r.bookId === bookId && (r.status === "waiting" || r.status === "ready"))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function bookStatus(db: DB, bookId: string): BookStatus {
  if (activeLoanForBook(db, bookId)) return "borrowed";
  if (heldReservation(db, bookId)) return "reserved";
  return "available";
}

/** True when this member could take the book home right now (free, or held for them). */
export function bookFreeFor(db: DB, bookId: string, memberId: string): boolean {
  if (activeLoanForBook(db, bookId)) return false;
  const held = heldReservation(db, bookId);
  return !held || held.memberId === memberId;
}

/**
 * Expire holds older than the hold period and hand each free book to the next
 * person in its queue. Runs on load and after every change.
 */
export function settleReservations(db: DB, now: Date): DB {
  let changed = false;
  let reservations = db.reservations.map((r) => {
    if (r.status === "ready" && r.expiresAt && new Date(r.expiresAt) < now) {
      changed = true;
      return { ...r, status: "expired" as const };
    }
    return r;
  });
  for (const book of db.books) {
    const onLoan = db.loans.some((l) => l.bookId === book.id && !l.returnedAt);
    if (onLoan) continue;
    if (reservations.some((r) => r.bookId === book.id && r.status === "ready")) continue;
    const next = reservations
      .filter((r) => r.bookId === book.id && r.status === "waiting")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
    if (!next) continue;
    changed = true;
    reservations = reservations.map((r) =>
      r.id === next.id
        ? {
            ...r,
            status: "ready" as const,
            readyAt: iso(now),
            expiresAt: iso(addDays(now, RULES.reservationHoldDays)),
          }
        : r,
    );
  }
  return changed ? { ...db, reservations } : db;
}

export function firstFailure(checks: RuleCheck[]): string | null {
  return checks.find((c) => !c.ok)?.reason ?? null;
}

function memberChecks(db: DB, memberId: string): RuleCheck[] {
  const member = db.users.find((u) => u.id === memberId && u.role === "member");
  const owed = unpaidTotal(db, memberId);
  return [
    {
      label: "Member account is active",
      ok: !!member && member.status === "active",
      reason: member ? "This account is suspended." : "Member not found.",
    },
    {
      label: "No unpaid fines",
      ok: owed === 0,
      reason: `Unpaid fine of ${owed} ${RULES.currency} must be paid first.`,
    },
  ];
}

export function borrowChecks(db: DB, memberId: string, bookId: string): RuleCheck[] {
  const count = activeLoans(db, memberId).length;
  const book = db.books.find((b) => b.id === bookId);
  const loan = activeLoanForBook(db, bookId);
  const held = heldReservation(db, bookId);
  let bookReason = "Book not found.";
  if (book) {
    if (loan?.memberId === memberId) bookReason = "This member already has this book.";
    else if (loan) bookReason = "This book is currently on loan.";
    else if (held) bookReason = "This book is being held for another member.";
  }
  return [
    ...memberChecks(db, memberId),
    {
      label: `Under the loan limit (${count} of ${RULES.maxActiveLoans})`,
      ok: count < RULES.maxActiveLoans,
      reason: `Loan limit reached (${RULES.maxActiveLoans} of ${RULES.maxActiveLoans}).`,
    },
    {
      label: "Book is available",
      ok: !!book && bookFreeFor(db, bookId, memberId),
      reason: bookReason,
    },
  ];
}

export function reserveChecks(db: DB, memberId: string, bookId: string): RuleCheck[] {
  const member = db.users.find((u) => u.id === memberId);
  const mine = db.reservations.some(
    (r) =>
      r.bookId === bookId &&
      r.memberId === memberId &&
      (r.status === "waiting" || r.status === "ready"),
  );
  const loan = activeLoanForBook(db, bookId);
  return [
    {
      label: "Member account is active",
      ok: !!member && member.status === "active",
      reason: "This account is suspended.",
    },
    {
      label: "Book is not available right now",
      ok: !bookFreeFor(db, bookId, memberId),
      reason: "This book is available — borrow it instead.",
    },
    {
      label: "Not already borrowed by this member",
      ok: loan?.memberId !== memberId,
      reason: "You already have this book.",
    },
    { label: "Not already reserved", ok: !mine, reason: "You already reserved this book." },
  ];
}

export function renewChecks(db: DB, loanId: string, now: Date): RuleCheck[] {
  const loan = db.loans.find((l) => l.id === loanId);
  if (!loan || loan.returnedAt) {
    return [{ label: "Loan is active", ok: false, reason: "This loan is no longer active." }];
  }
  const reservedByOther = db.reservations.some(
    (r) =>
      r.bookId === loan.bookId &&
      r.memberId !== loan.memberId &&
      (r.status === "waiting" || r.status === "ready"),
  );
  return [
    ...memberChecks(db, loan.memberId),
    {
      label: "Not renewed before",
      ok: loan.renewals < RULES.maxRenewals,
      reason: "Already renewed once — a loan can only be renewed once.",
    },
    {
      label: "Not reserved by someone else",
      ok: !reservedByOther,
      reason: "Another member has reserved this book.",
    },
    {
      label: "Not overdue",
      ok: daysLeft(loan.dueAt, now) >= 0,
      reason: "Overdue books can't be renewed — please return it.",
    },
  ];
}
