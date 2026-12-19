import { addDays, differenceInCalendarDays } from "date-fns";
import { describe, expect, it } from "vitest";
import { borrowBook, payFine, renewLoan, reserveBook, returnBook } from "@/lib/library/actions";
import { RULES } from "@/lib/library/config";
import { activeLoans, bookStatus, settleReservations, unpaidFines } from "@/lib/library/rules";
import { createSeed } from "@/lib/library/seed";
import type { DB } from "@/lib/library/types";

const now = new Date("2026-06-15T10:00:00Z");
const must = (r: ReturnType<typeof borrowBook>): DB => {
  if (!r.ok) throw new Error(r.reason);
  return r.db;
};
/** A clean library: seed books and members, no loans, reservations or fines. */
const empty = (): DB => ({ ...createSeed(now), loans: [], reservations: [], fines: [] });

describe("library rules", () => {
  it("uses the agreed numbers", () => {
    expect(RULES).toMatchObject({
      maxActiveLoans: 5,
      loanDays: 14,
      maxRenewals: 1,
      finePerDay: 5,
      reservationHoldDays: 3,
    });
  });

  it("seeds 20 books, 5 members and the demo member with 2 loans, 1 overdue, 1 unpaid fine", () => {
    const db = createSeed(now);
    expect(db.books).toHaveLength(20);
    expect(db.users.filter((u) => u.role === "member")).toHaveLength(5);
    const loans = activeLoans(db, "m1");
    expect(loans).toHaveLength(2);
    expect(loans.filter((l) => new Date(l.dueAt) < now)).toHaveLength(1);
    expect(unpaidFines(db, "m1")).toHaveLength(1);
  });

  it("makes a loan due 14 days after borrowing", () => {
    const db = must(borrowBook(empty(), "m2", "b1", now));
    const loan = db.loans[0];
    expect(differenceInCalendarDays(new Date(loan?.dueAt ?? ""), now)).toBe(14);
  });

  it("refuses a sixth active loan", () => {
    let db = empty();
    for (const id of ["b1", "b2", "b3", "b4", "b5"]) db = must(borrowBook(db, "m2", id, now));
    expect(borrowBook(db, "m2", "b6", now)).toMatchObject({ ok: false });
  });

  it("charges 5 EGP per late day on return, and nothing when on time", () => {
    const db = must(borrowBook(empty(), "m2", "b1", now));
    const loanId = db.loans[0]?.id ?? "";
    const late = must(returnBook(db, loanId, false, addDays(now, 14 + 4)));
    expect(late.fines).toMatchObject([{ amount: 20, lateDays: 4, status: "unpaid" }]);
    const onTime = must(returnBook(db, loanId, false, addDays(now, 14)));
    expect(onTime.fines).toHaveLength(0);
  });

  it("blocks borrowing and renewing while a fine is unpaid, and allows both once paid", () => {
    let db = must(borrowBook(empty(), "m2", "b1", now));
    db = must(borrowBook(db, "m2", "b2", addDays(now, 10)));
    db = must(returnBook(db, db.loans[0]?.id ?? "", false, addDays(now, 16)));
    const when = addDays(now, 17);
    const second = db.loans[1]?.id ?? "";
    expect(borrowBook(db, "m2", "b3", when)).toMatchObject({ ok: false });
    expect(renewLoan(db, second, "m2", when)).toMatchObject({ ok: false });
    db = must(payFine(db, db.fines[0]?.id ?? "", "m2", when));
    expect(borrowBook(db, "m2", "b3", when).ok).toBe(true);
    expect(renewLoan(db, second, "m2", when).ok).toBe(true);
  });

  it("allows one renewal of 14 more days, then refuses a second", () => {
    let db = must(borrowBook(empty(), "m2", "b1", now));
    const id = db.loans[0]?.id ?? "";
    db = must(renewLoan(db, id, "m2", addDays(now, 5)));
    expect(differenceInCalendarDays(new Date(db.loans[0]?.dueAt ?? ""), now)).toBe(28);
    expect(renewLoan(db, id, "m2", addDays(now, 6))).toMatchObject({ ok: false });
  });

  it("refuses renewal when another member reserved the book", () => {
    let db = must(borrowBook(empty(), "m2", "b1", now));
    db = must(reserveBook(db, "m3", "b1", now));
    expect(renewLoan(db, db.loans[0]?.id ?? "", "m2", now)).toMatchObject({ ok: false });
  });

  it("holds a returned book for the reserver for 3 days, then releases it", () => {
    let db = must(borrowBook(empty(), "m2", "b1", now));
    db = must(reserveBook(db, "m3", "b1", now));
    const back = addDays(now, 2);
    db = settleReservations(must(returnBook(db, db.loans[0]?.id ?? "", false, back)), back);
    expect(bookStatus(db, "b1")).toBe("reserved");
    expect(borrowBook(db, "m4", "b1", back)).toMatchObject({ ok: false });
    expect(borrowBook(db, "m3", "b1", addDays(back, 3)).ok).toBe(true);
    db = settleReservations(db, addDays(back, 4));
    expect(bookStatus(db, "b1")).toBe("available");
    expect(borrowBook(db, "m4", "b1", addDays(back, 4)).ok).toBe(true);
  });
});
