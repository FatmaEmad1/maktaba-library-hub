export type Role = "member" | "librarian";
export type MemberStatus = "active" | "suspended";

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  status: MemberStatus;
  phone: string;
  joinedAt: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  subject: string;
  isbn: string;
  year: number;
  description: string;
  addedAt: string;
}

export interface Loan {
  id: string;
  bookId: string;
  memberId: string;
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  renewals: number;
}

export type ReservationStatus = "waiting" | "ready" | "fulfilled" | "cancelled" | "expired";

export interface Reservation {
  id: string;
  bookId: string;
  memberId: string;
  createdAt: string;
  status: ReservationStatus;
  readyAt: string | null;
  expiresAt: string | null;
}

export interface Fine {
  id: string;
  loanId: string;
  memberId: string;
  amount: number;
  lateDays: number;
  status: "unpaid" | "paid";
  createdAt: string;
  paidAt: string | null;
}

export interface DB {
  users: User[];
  books: Book[];
  loans: Loan[];
  reservations: Reservation[];
  fines: Fine[];
}

export type BookStatus = "available" | "borrowed" | "reserved";

export interface RuleCheck {
  label: string;
  ok: boolean;
  reason: string;
}

export type Result = { ok: true; db: DB } | { ok: false; reason: string };
