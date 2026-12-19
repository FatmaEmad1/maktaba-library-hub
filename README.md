# Maktaba Library Hub

Build "Maktaba", a modern English-only library management web app (React + Tailwind + shadcn/ui). Frontend only: store everything in localStorage, seeded with mock data on first load. Add a "Reset demo data" button in Profile.

DESIGN: clean premium look (like Linear/Stripe). White space, rounded-2xl cards, soft shadows, Inter font, Lucide icons, indigo #4F46E5 primary, orange #F97316 accent, light + dark mode, responsive (sidebar on desktop, bottom nav on mobile). Colored status badges (green available/paid, yellow reserved/due soon, red overdue/unpaid, gray borrowed). Toasts, confirm modals, empty states.

DEMO ACCOUNTS (quick-fill buttons on Login):
- Member: member@maktaba.com / Demo@123 (2 loans, 1 overdue, 1 unpaid fine)
- Librarian: librarian@maktaba.com / Demo@123

SEED: 20 books with mixed statuses, 5 members, a few loans, reservations, fines.

RULES (single config): max 5 active loans; loan 14 days, renew once; fine 5 EGP/day late; reservation held 3 days; unpaid fine blocks borrow and renew; no renew if reserved by someone else. Disable buttons with a clear reason.

PAGES
Public: Landing (hero + search bar + features), Login, Register.
Member: Dashboard (loans x of 5, unpaid fines, red banner if unpaid fine, current loans with days left), Catalog (search by title/author/subject/ISBN, available-only filter, book cards), Book details (Borrow with confirm modal showing due date, or Reserve if unavailable), My Loans (Renew, overdue days, fine), My Reservations (Cancel), My Fines (simulated Pay modal), History, Profile, notifications bell.
Librarian: Dashboard (stat cards + loans chart), Books (table, add/edit/delete), Members (table, add/edit/suspend/delete), Issue Book (pick member, pick book, rule checks, confirm), Return Book (auto fine = late days x 5 EGP, record payment), Reports (loans, overdue, fines with charts).

Role-based routing after login. Members only see their own data.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7b2cdfa3-7849-4624-9c45-1f6f3c870ca3).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
