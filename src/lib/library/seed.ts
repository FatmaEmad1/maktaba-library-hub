import { addDays } from "date-fns";
import { RULES } from "./config";
import { iso } from "./rules";
import type { Book, DB, Fine, Loan, Reservation, User } from "./types";

export const DEMO_PASSWORD = "Demo@123";
export const DEMO_MEMBER_EMAIL = "member@maktaba.com";
export const DEMO_LIBRARIAN_EMAIL = "librarian@maktaba.com";

const BOOKS: Array<[string, string, string, string, number, string]> = [
  ["Palace Walk", "Naguib Mahfouz", "Fiction", "978-0385264662", 1956, "The first volume of the Cairo Trilogy, following a family through a changing Egypt."],
  ["Sapiens", "Yuval Noah Harari", "History", "978-0062316097", 2011, "A brief history of humankind, from the Stone Age to the present."],
  ["Clean Code", "Robert C. Martin", "Technology", "978-0132350884", 2008, "A handbook of agile software craftsmanship."],
  ["The Alchemist", "Paulo Coelho", "Fiction", "978-0062315007", 1988, "A shepherd's journey from Andalusia to the Egyptian pyramids."],
  ["Thinking, Fast and Slow", "Daniel Kahneman", "Psychology", "978-0374533557", 2011, "How two systems of thought shape our judgement and decisions."],
  ["A Brief History of Time", "Stephen Hawking", "Science", "978-0553380163", 1988, "From the Big Bang to black holes, explained for everyone."],
  ["The Design of Everyday Things", "Don Norman", "Design", "978-0465050659", 1988, "Why some products satisfy and others only frustrate."],
  ["Season of Migration to the North", "Tayeb Salih", "Fiction", "978-1590173022", 1966, "A classic of modern Arabic literature set on the banks of the Nile."],
  ["The Pragmatic Programmer", "Andrew Hunt & David Thomas", "Technology", "978-0135957059", 1999, "Practical advice for becoming a better developer."],
  ["1984", "George Orwell", "Fiction", "978-0451524935", 1949, "A chilling vision of a world under total surveillance."],
  ["The Muqaddimah", "Ibn Khaldun", "History", "978-0691166285", 1377, "An introduction to history and the rise and fall of civilisations."],
  ["Cosmos", "Carl Sagan", "Science", "978-0345539434", 1980, "A journey through space, time and the story of science."],
  ["Atomic Habits", "James Clear", "Self-help", "978-0735211292", 2018, "Small changes that deliver remarkable results."],
  ["Pride and Prejudice", "Jane Austen", "Fiction", "978-0141439518", 1813, "Wit, manners and love in Regency England."],
  ["Introduction to Algorithms", "Thomas H. Cormen", "Technology", "978-0262046305", 1990, "The standard reference on algorithms and data structures."],
  ["The Prophet", "Kahlil Gibran", "Philosophy", "978-0394404288", 1923, "Poetic essays on love, work, freedom and life."],
  ["Dune", "Frank Herbert", "Fiction", "978-0441172719", 1965, "Politics, religion and survival on a desert planet."],
  ["Educated", "Tara Westover", "Biography", "978-0399590504", 2018, "A memoir about a woman who leaves her survivalist family for school."],
  ["The Selfish Gene", "Richard Dawkins", "Science", "978-0198788607", 1976, "Evolution seen from the gene's point of view."],
  ["Meditations", "Marcus Aurelius", "Philosophy", "978-0812968255", 180, "Private notes of a Roman emperor on living well."],
];

/** Builds the demo library, with every date relative to the moment it is created. */
export function createSeed(now: Date): DB {
  const d = (days: number) => iso(addDays(now, days));

  const books: Book[] = BOOKS.map(([title, author, subject, isbn, year, description], i) => ({
    id: `b${i + 1}`,
    title,
    author,
    subject,
    isbn,
    year,
    description,
    addedAt: d(-300 + i * 6),
  }));

  const member = (
    id: string,
    name: string,
    email: string,
    phone: string,
    joined: number,
    status: User["status"] = "active",
  ): User => ({
    id,
    name,
    email,
    phone,
    password: DEMO_PASSWORD,
    role: "member",
    status,
    joinedAt: d(joined),
  });

  const users: User[] = [
    {
      id: "lib1",
      name: "Hana Mansour",
      email: DEMO_LIBRARIAN_EMAIL,
      password: DEMO_PASSWORD,
      role: "librarian",
      status: "active",
      phone: "+20 100 555 0100",
      joinedAt: d(-400),
    },
    member("m1", "Omar Khaled", DEMO_MEMBER_EMAIL, "+20 100 555 0101", -220),
    member("m2", "Nour Adel", "nour@maktaba.com", "+20 100 555 0102", -200),
    member("m3", "Youssef Samir", "youssef@maktaba.com", "+20 100 555 0103", -180),
    member("m4", "Mariam Fathy", "mariam@maktaba.com", "+20 100 555 0104", -150),
    member("m5", "Karim Mostafa", "karim@maktaba.com", "+20 100 555 0105", -120, "suspended"),
  ];

  const loan = (
    id: string,
    bookId: string,
    memberId: string,
    borrowed: number,
    returned: number | null = null,
    renewals = 0,
  ): Loan => ({
    id,
    bookId,
    memberId,
    borrowedAt: d(borrowed),
    dueAt: d(borrowed + RULES.loanDays * (1 + renewals)),
    returnedAt: returned === null ? null : d(returned),
    renewals,
  });

  const loans: Loan[] = [
    // Demo member: one loan due soon, one overdue, one past late return (unpaid fine).
    loan("l1", "b1", "m1", -12),
    loan("l2", "b2", "m1", -19),
    loan("l3", "b3", "m1", -40, -23),
    loan("l4", "b4", "m2", -4),
    loan("l5", "b5", "m3", -16),
    loan("l6", "b6", "m3", -27, null, 1),
    loan("l7", "b7", "m4", -2),
    loan("l8", "b10", "m5", -60, -44),
  ];

  const fines: Fine[] = [
    { id: "f1", loanId: "l3", memberId: "m1", amount: 3 * RULES.finePerDay, lateDays: 3, status: "unpaid", createdAt: d(-23), paidAt: null },
    { id: "f2", loanId: "l8", memberId: "m5", amount: 2 * RULES.finePerDay, lateDays: 2, status: "unpaid", createdAt: d(-44), paidAt: null },
  ];

  // Older returned loans, so History and Reports have something to show.
  const memberIds = ["m1", "m2", "m3", "m4", "m5"];
  for (let i = 0; i < 36; i++) {
    const borrowed = -(150 - i * 4);
    const length = 4 + ((i * 5) % 13);
    const returned = Math.min(borrowed + length, -1);
    const id = `h${i + 1}`;
    const memberId = memberIds[i % memberIds.length] ?? "m1";
    loans.push(loan(id, `b${((i * 7) % 11) + 10}`, memberId, borrowed, returned));
    const late = returned - (borrowed + RULES.loanDays);
    if (late > 0) {
      fines.push({
        id: `hf${i + 1}`,
        loanId: id,
        memberId,
        amount: late * RULES.finePerDay,
        lateDays: late,
        status: "paid",
        createdAt: d(returned),
        paidAt: d(returned + 1),
      });
    }
  }

  const reservations: Reservation[] = [
    { id: "r1", bookId: "b5", memberId: "m1", createdAt: d(-3), status: "waiting", readyAt: null, expiresAt: null },
    { id: "r2", bookId: "b1", memberId: "m2", createdAt: d(-2), status: "waiting", readyAt: null, expiresAt: null },
    { id: "r3", bookId: "b8", memberId: "m4", createdAt: d(-9), status: "ready", readyAt: d(-1), expiresAt: d(2) },
    { id: "r4", bookId: "b9", memberId: "m3", createdAt: d(-7), status: "ready", readyAt: d(-2), expiresAt: d(1) },
    { id: "r5", bookId: "b12", memberId: "m1", createdAt: d(-70), status: "fulfilled", readyAt: d(-66), expiresAt: d(-63) },
  ];

  return { users, books, loans, reservations, fines };
}
