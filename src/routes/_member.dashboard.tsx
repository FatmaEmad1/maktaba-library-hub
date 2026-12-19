import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookMarked, CalendarClock, Library, Receipt, TriangleAlert } from "lucide-react";
import { BookCover } from "@/components/app/book-cover";
import { EmptyState, PageHeader, StatCard } from "@/components/app/bits";
import { useLibrary } from "@/components/app/library-context";
import { DueBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { pageHead } from "@/lib/head";
import { RULES } from "@/lib/library/config";
import { fmtDate, money } from "@/lib/library/format";
import { activeLoans, daysLeft, unpaidTotal } from "@/lib/library/rules";

export const Route = createFileRoute("/_member/dashboard")({
  head: () => pageHead("Dashboard", "Your current loans, due dates and fines at a glance."),
  component: Dashboard,
});

function Dashboard() {
  const { db, user, now } = useLibrary();
  const loans = activeLoans(db, user.id).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const owed = unpaidTotal(db, user.id);
  const reservations = db.reservations.filter(
    (r) => r.memberId === user.id && (r.status === "waiting" || r.status === "ready"),
  );

  return (
    <>
      <PageHeader
        title={`Hello, ${user.name.split(" ")[0] ?? user.name}`}
        description="Here's what's happening with your library account."
      >
        <Button asChild>
          <Link to="/catalog">
            <Library /> Browse catalog
          </Link>
        </Button>
      </PageHeader>

      {owed > 0 ? (
        <div
          role="alert"
          className="mb-6 flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-destructive sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <TriangleAlert className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-semibold">You have an unpaid fine of {money(owed)}</p>
              <p className="text-sm opacity-90">
                Borrowing and renewing are paused until it's paid.
              </p>
            </div>
          </div>
          <Button asChild variant="destructive" className="shrink-0">
            <Link to="/fines">Pay now</Link>
          </Button>
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-3">
        <StatCard
          icon={BookMarked}
          label="Active loans"
          value={
            <>
              {loans.length}{" "}
              <span className="text-base font-normal text-muted-foreground">
                of {RULES.maxActiveLoans}
              </span>
            </>
          }
        >
          <Progress value={(loans.length / RULES.maxActiveLoans) * 100} className="mt-3 h-1.5" />
        </StatCard>
        <StatCard
          icon={Receipt}
          label="Unpaid fines"
          value={money(owed)}
          tone={owed > 0 ? "red" : "green"}
          hint={owed > 0 ? "Blocks borrowing and renewing" : "Nothing to pay"}
        />
        <StatCard
          icon={CalendarClock}
          label="Reservations"
          value={reservations.length}
          tone="orange"
          hint={`${reservations.filter((r) => r.status === "ready").length} ready for pickup`}
        />
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Current loans</h2>
        <Button asChild variant="ghost" size="sm">
          <Link to="/loans">
            Manage loans <ArrowRight />
          </Link>
        </Button>
      </div>
      <div className="mt-3">
        {loans.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title="No books on loan"
            description="Find your next read in the catalog — you can borrow up to five at a time."
          >
            <Button asChild>
              <Link to="/catalog">Browse catalog</Link>
            </Button>
          </EmptyState>
        ) : (
          <Card className="divide-y">
            {loans.map((loan) => {
              const book = db.books.find((b) => b.id === loan.bookId);
              return (
                <div
                  key={loan.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {book ? <BookCover book={book} size="sm" /> : null}
                    <div className="min-w-0">
                      <p className="truncate font-medium">{book?.title ?? "Removed book"}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        Due {fmtDate(loan.dueAt)}
                      </p>
                    </div>
                  </div>
                  <DueBadge daysLeft={daysLeft(loan.dueAt, now)} dueSoonDays={RULES.dueSoonDays} />
                </div>
              );
            })}
          </Card>
        )}
      </div>
    </>
  );
}
