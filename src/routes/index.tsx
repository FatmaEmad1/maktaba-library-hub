import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BellRing,
  BookMarked,
  CalendarClock,
  Moon,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { useState } from "react";
import { BookCover } from "@/components/app/book-cover";
import { Logo } from "@/components/app/logo";
import { BookStatusBadge, StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/head";
import { RULES } from "@/lib/library/config";
import { useApp } from "@/lib/library/store";
import { setDark, useDark } from "@/lib/theme";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Maktaba",
      "Search the catalog, borrow and reserve books, and run your library desk from one calm, modern app.",
    ),
  component: Landing,
});

const FEATURES = [
  {
    icon: Search,
    title: "Find any book fast",
    text: "Search by title, author, subject or ISBN and see what is on the shelf right now.",
  },
  {
    icon: BookMarked,
    title: "Borrow in two clicks",
    text: `Loans run ${RULES.loanDays} days and can be renewed once. You always see the due date first.`,
  },
  {
    icon: CalendarClock,
    title: "Reserve what's out",
    text: `Join the queue for a borrowed book. We hold it for ${RULES.reservationHoldDays} days when it's back.`,
  },
  {
    icon: Receipt,
    title: "Clear, fair fines",
    text: `${RULES.finePerDay} ${RULES.currency} per late day, worked out automatically when the book comes back.`,
  },
  {
    icon: BellRing,
    title: "Reminders that matter",
    text: "Due-soon, overdue and ready-for-pickup alerts, right where you'll see them.",
  },
  {
    icon: ShieldCheck,
    title: "Built for the desk",
    text: "Librarians issue, return, manage members and read reports without leaving the page.",
  },
];

const PREVIEW = [
  { title: "Palace Walk", author: "Naguib Mahfouz", subject: "Fiction", status: "borrowed" },
  { title: "Cosmos", author: "Carl Sagan", subject: "Science", status: "available" },
  { title: "The Muqaddimah", author: "Ibn Khaldun", subject: "History", status: "reserved" },
] as const;

function Landing() {
  const app = useApp();
  const dark = useDark();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const user = app?.db.users.find((u) => u.id === app.userId);
  const home = user?.role === "librarian" ? "/admin" : "/dashboard";

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (user?.role === "member") void navigate({ to: "/catalog", search: term ? { q: term } : {} });
    else void navigate({ to: "/login", search: term ? { q: term } : {} });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-transparent bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
            {user ? (
              <Button asChild>
                <Link to={home}>
                  Open dashboard <ArrowRight />
                </Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button asChild className="hidden sm:inline-flex">
                  <Link to="/register">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="hero-glow">
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-24">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft">
                <Sparkles className="size-3.5 text-brand-accent" /> Your library, beautifully organised
              </span>
              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                The library desk, <span className="text-primary">without the paperwork.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted-foreground text-pretty">
                Maktaba lets members find, borrow and reserve books in seconds — and gives
                librarians one clear place to issue, return and track everything.
              </p>
              <form
                onSubmit={search}
                className="mt-8 flex max-w-xl items-center gap-2 rounded-2xl border bg-card p-2 shadow-lift"
              >
                <Search className="ml-3 size-5 shrink-0 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by title, author, subject or ISBN"
                  aria-label="Search the catalog"
                  className="h-11 border-0 bg-transparent px-1 text-base shadow-none focus-visible:ring-0"
                />
                <Button type="submit" size="lg" className="h-11 rounded-xl px-5">
                  Search
                </Button>
              </form>
              <p className="mt-4 text-sm text-muted-foreground">
                New here?{" "}
                <Link to="/register" className="font-medium text-primary hover:underline">
                  Create a free member account
                </Link>
              </p>
            </div>

            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="rounded-3xl border bg-card p-5 shadow-lift">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Catalog</p>
                    <p className="text-xs text-muted-foreground">20 books · 11 available</p>
                  </div>
                  <StatusBadge tone="indigo">Live</StatusBadge>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  {PREVIEW.map((b) => (
                    <div key={b.title}>
                      <BookCover book={b} className="p-3" />
                      <div className="mt-2">
                        <BookStatusBadge status={b.status} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 space-y-2">
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
                    <span className="truncate text-sm font-medium">Sapiens</span>
                    <StatusBadge tone="red">Overdue 5 days</StatusBadge>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
                    <span className="truncate text-sm font-medium">Palace Walk</span>
                    <StatusBadge tone="yellow">2 days left</StatusBadge>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-6 -left-4 hidden rounded-2xl border bg-card px-4 py-3 shadow-lift sm:block">
                <p className="text-xs text-muted-foreground">Active loans</p>
                <p className="text-xl font-semibold tabular-nums">
                  2 <span className="text-sm font-normal text-muted-foreground">of {RULES.maxActiveLoans}</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">Features</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance">
              Everything a busy library needs, nothing it doesn't.
            </h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl border bg-card p-6 shadow-soft">
                <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
                  <f.icon className="size-5" />
                </span>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-primary px-8 py-10 text-primary-foreground shadow-lift sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Try it with a demo account</h2>
              <p className="mt-1.5 text-primary-foreground/80">
                Sign in as a member or a librarian — one click fills the details for you.
              </p>
            </div>
            <Button asChild size="lg" variant="secondary" className="shrink-0 rounded-xl">
              <Link to="/login">
                Open the demo <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <Logo />
          <p>Demo app — data stays in your browser.</p>
        </div>
      </footer>
    </div>
  );
}
