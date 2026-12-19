import { RULES } from "./config";
import { fmtDate, money } from "./format";
import { activeLoans, daysLeft, unpaidFines } from "./rules";
import type { DB, User } from "./types";

export interface Notice {
  id: string;
  tone: "red" | "yellow" | "green";
  title: string;
  body: string;
}

/** Notifications are worked out from the current data, so they are never stale. */
export function noticesFor(db: DB, user: User, now: Date): Notice[] {
  const title = (bookId: string) => db.books.find((b) => b.id === bookId)?.title ?? "A book";
  const out: Notice[] = [];

  if (user.role === "librarian") {
    for (const loan of db.loans) {
      if (loan.returnedAt) continue;
      const left = daysLeft(loan.dueAt, now);
      if (left >= 0) continue;
      const who = db.users.find((u) => u.id === loan.memberId)?.name ?? "A member";
      out.push({
        id: `overdue-${loan.id}`,
        tone: "red",
        title: `${title(loan.bookId)} is overdue`,
        body: `${who} · ${-left} day${left === -1 ? "" : "s"} late`,
      });
    }
    return out;
  }

  for (const fine of unpaidFines(db, user.id)) {
    out.push({
      id: `fine-${fine.id}`,
      tone: "red",
      title: `Unpaid fine of ${money(fine.amount)}`,
      body: "Pay it to borrow or renew again.",
    });
  }
  for (const loan of activeLoans(db, user.id)) {
    const left = daysLeft(loan.dueAt, now);
    if (left < 0) {
      out.push({
        id: `overdue-${loan.id}`,
        tone: "red",
        title: `${title(loan.bookId)} is overdue`,
        body: `${-left} day${left === -1 ? "" : "s"} late · ${money(-left * RULES.finePerDay)} so far`,
      });
    } else if (left <= RULES.dueSoonDays) {
      out.push({
        id: `soon-${loan.id}`,
        tone: "yellow",
        title: `${title(loan.bookId)} is due soon`,
        body: `Due ${fmtDate(loan.dueAt)}`,
      });
    }
  }
  for (const r of db.reservations) {
    if (r.memberId === user.id && r.status === "ready" && r.expiresAt) {
      out.push({
        id: `ready-${r.id}`,
        tone: "green",
        title: `${title(r.bookId)} is ready for you`,
        body: `Held until ${fmtDate(r.expiresAt)}`,
      });
    }
  }
  return out;
}
