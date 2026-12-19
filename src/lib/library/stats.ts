import { addDays, addMonths, format, isSameDay, isSameMonth, startOfMonth } from "date-fns";
import type { DB } from "./types";

/** Loans issued per day for the last `days` days, oldest first. */
export function loansPerDay(db: DB, now: Date, days: number) {
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(now, i - days + 1);
    return {
      label: format(day, "d MMM"),
      loans: db.loans.filter((l) => isSameDay(new Date(l.borrowedAt), day)).length,
    };
  });
}

/** Loans issued and fines charged/collected per month for the last `months` months. */
export function monthly(db: DB, now: Date, months: number) {
  return Array.from({ length: months }, (_, i) => {
    const month = addMonths(startOfMonth(now), i - months + 1);
    const fines = db.fines.filter((f) => isSameMonth(new Date(f.createdAt), month));
    return {
      label: format(month, "MMM"),
      loans: db.loans.filter((l) => isSameMonth(new Date(l.borrowedAt), month)).length,
      paid: fines.filter((f) => f.status === "paid").reduce((s, f) => s + f.amount, 0),
      unpaid: fines.filter((f) => f.status === "unpaid").reduce((s, f) => s + f.amount, 0),
    };
  });
}

export function loansBySubject(db: DB) {
  const counts = new Map<string, number>();
  for (const loan of db.loans) {
    const subject = db.books.find((b) => b.id === loan.bookId)?.subject;
    if (subject) counts.set(subject, (counts.get(subject) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([subject, loans]) => ({ subject, loans }))
    .sort((a, b) => b.loans - a.loans)
    .slice(0, 6);
}
