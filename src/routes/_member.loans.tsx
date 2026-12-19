import { createFileRoute, Link } from "@tanstack/react-router";
import { BookMarked, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { addDays } from "date-fns";
import { BookCover } from "@/components/app/book-cover";
import { EmptyState, PageHeader, Reason } from "@/components/app/bits";
import { ConfirmDialog, Summary } from "@/components/app/confirm-dialog";
import { useLibrary } from "@/components/app/library-context";
import { DueBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { pageHead } from "@/lib/head";
import { RULES } from "@/lib/library/config";
import { fmtDate, money } from "@/lib/library/format";
import { activeLoans, daysLeft, fineFor, firstFailure, lateDays, renewChecks } from "@/lib/library/rules";
import { library } from "@/lib/library/store";

export const Route = createFileRoute("/_member/loans")({
  head: () => pageHead("My Loans", "Books you have on loan, their due dates and renewals."),
  component: Loans,
});

function Loans() {
  const { db, user, now } = useLibrary();
  const [renewId, setRenewId] = useState<string | null>(null);
  const loans = activeLoans(db, user.id).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const renewing = loans.find((l) => l.id === renewId);
  const renewingBook = db.books.find((b) => b.id === renewing?.bookId);

  return (
    <>
      <PageHeader
        title="My Loans"
        description={`${loans.length} of ${RULES.maxActiveLoans} loans in use. Return books at the library desk.`}
      />
      {loans.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title="No active loans"
          description="Books you borrow will show up here with their due dates."
        >
          <Button asChild>
            <Link to="/catalog">Browse catalog</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {loans.map((loan) => {
            const book = db.books.find((b) => b.id === loan.bookId);
            const block = firstFailure(renewChecks(db, loan.id, now));
            const late = lateDays(loan.dueAt, now);
            return (
              <Card key={loan.id} className="p-5">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    {book ? <BookCover book={book} size="sm" /> : null}
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{book?.title ?? "Removed book"}</p>
                      <p className="truncate text-sm text-muted-foreground">{book?.author}</p>
                      <div className="mt-2">
                        <DueBadge
                          daysLeft={daysLeft(loan.dueAt, now)}
                          dueSoonDays={RULES.dueSoonDays}
                        />
                      </div>
                    </div>
                  </div>
                  <dl className="grid grid-cols-3 gap-4 text-sm sm:gap-8">
                    <div>
                      <dt className="text-muted-foreground">Borrowed</dt>
                      <dd className="font-medium">{fmtDate(loan.borrowedAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Due</dt>
                      <dd className="font-medium">{fmtDate(loan.dueAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Fine so far</dt>
                      <dd className={late > 0 ? "font-medium text-destructive" : "font-medium"}>
                        {money(fineFor(loan.dueAt, now))}
                      </dd>
                    </div>
                  </dl>
                  <div className="sm:w-48 sm:shrink-0">
                    <Button
                      variant="outline"
                      className="w-full"
                      disabled={!!block}
                      onClick={() => setRenewId(loan.id)}
                    >
                      <RefreshCw /> Renew
                    </Button>
                    <Reason className="mt-2">{block}</Reason>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!renewing}
        onOpenChange={(o) => !o && setRenewId(null)}
        title="Renew this loan?"
        description={`A loan can be renewed once, for ${RULES.loanDays} more days.`}
        confirmLabel="Renew loan"
        onConfirm={() => {
          if (!renewing) return;
          const out = library.renew(renewing.id);
          if (out.ok) toast.success("Loan renewed");
          else toast.error(out.reason);
          setRenewId(null);
        }}
      >
        {renewing ? (
          <Summary
            rows={[
              ["Book", renewingBook?.title ?? "—"],
              ["Current due date", fmtDate(renewing.dueAt)],
              ["New due date", fmtDate(addDays(new Date(renewing.dueAt), RULES.loanDays))],
            ]}
          />
        ) : null}
      </ConfirmDialog>
    </>
  );
}
