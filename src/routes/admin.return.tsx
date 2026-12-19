import { createFileRoute } from "@tanstack/react-router";
import { BookCheck, Search, Undo2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BookCover } from "@/components/app/book-cover";
import { EmptyState, PageHeader } from "@/components/app/bits";
import { Summary } from "@/components/app/confirm-dialog";
import { useLibrary } from "@/components/app/library-context";
import { DueBadge, StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/head";
import { RULES } from "@/lib/library/config";
import { fmtDate, money } from "@/lib/library/format";
import { daysLeft, fineFor, lateDays } from "@/lib/library/rules";
import { library } from "@/lib/library/store";

export const Route = createFileRoute("/admin/return")({
  head: () => pageHead("Return Book", "Check books back in and record any late fine."),
  component: ReturnBook,
});

function ReturnBook() {
  const { db, now } = useLibrary();
  const [q, setQ] = useState("");
  const [loanId, setLoanId] = useState<string | null>(null);
  const [payNow, setPayNow] = useState(true);

  const term = q.trim().toLowerCase();
  const rows = db.loans
    .filter((l) => !l.returnedAt)
    .map((loan) => ({
      loan,
      book: db.books.find((b) => b.id === loan.bookId),
      member: db.users.find((u) => u.id === loan.memberId),
    }))
    .filter(
      ({ book, member }) =>
        !term ||
        [book?.title, book?.isbn, member?.name, member?.email].some((v) =>
          v?.toLowerCase().includes(term),
        ),
    )
    .sort((a, b) => a.loan.dueAt.localeCompare(b.loan.dueAt));
  const unpaid = db.fines.filter((f) => f.status === "unpaid");
  const current = rows.find((r) => r.loan.id === loanId);
  const fine = current ? fineFor(current.loan.dueAt, now) : 0;
  const late = current ? lateDays(current.loan.dueAt, now) : 0;

  const confirm = () => {
    if (!current) return;
    const out = library.returnBook(current.loan.id, payNow);
    if (out.ok) {
      toast.success(
        fine > 0
          ? `Returned — fine of ${money(fine)} ${payNow ? "paid" : "recorded as unpaid"}`
          : "Returned on time — no fine",
      );
    } else toast.error(out.reason);
    setLoanId(null);
  };

  return (
    <>
      <PageHeader
        title="Return Book"
        description={`Late fine is worked out automatically: late days × ${RULES.finePerDay} ${RULES.currency}.`}
      />
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by book, ISBN or member…"
          aria-label="Search loans"
          className="pl-9"
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={BookCheck}
          title="No books to return"
          description="There are no active loans matching your search."
        />
      ) : (
        <Card className="divide-y">
          {rows.map(({ loan, book, member }) => {
            const owed = fineFor(loan.dueAt, now);
            return (
              <div
                key={loan.id}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {book ? <BookCover book={book} size="sm" /> : null}
                  <div className="min-w-0">
                    <p className="truncate font-medium">{book?.title ?? "Removed book"}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {member?.name ?? "Removed member"} · due {fmtDate(loan.dueAt)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <DueBadge daysLeft={daysLeft(loan.dueAt, now)} dueSoonDays={RULES.dueSoonDays} />
                  {owed > 0 ? <span className="text-sm font-semibold text-destructive">{money(owed)}</span> : null}
                  <Button
                    size="sm"
                    onClick={() => {
                      setPayNow(true);
                      setLoanId(loan.id);
                    }}
                  >
                    <Undo2 /> Return
                  </Button>
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {unpaid.length > 0 ? (
        <>
          <h2 className="mb-3 mt-10 text-lg font-semibold">Unpaid fines</h2>
          <Card className="divide-y">
            {unpaid.map((f) => {
              const loan = db.loans.find((l) => l.id === f.loanId);
              return (
                <div
                  key={f.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {db.users.find((u) => u.id === f.memberId)?.name ?? "Removed member"}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {db.books.find((b) => b.id === loan?.bookId)?.title ?? "Removed book"} ·{" "}
                      {f.lateDays} days late
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge tone="red">{money(f.amount)} unpaid</StatusBadge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const out = library.recordPayment(f.id);
                        if (out.ok) toast.success(`Payment of ${money(f.amount)} recorded`);
                        else toast.error(out.reason);
                      }}
                    >
                      Record payment
                    </Button>
                  </div>
                </div>
              );
            })}
          </Card>
        </>
      ) : null}

      <Dialog open={!!current} onOpenChange={(o) => !o && setLoanId(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Return this book?</DialogTitle>
            <DialogDescription>
              {fine > 0
                ? "This book is late, so a fine applies."
                : "This book is on time — no fine."}
            </DialogDescription>
          </DialogHeader>
          {current ? (
            <>
              <Summary
                rows={[
                  ["Book", current.book?.title ?? "—"],
                  ["Member", current.member?.name ?? "—"],
                  ["Due date", fmtDate(current.loan.dueAt)],
                  ["Days late", late],
                  ["Fine", fine > 0 ? `${late} × ${RULES.finePerDay} = ${money(fine)}` : money(0)],
                ]}
              />
              {fine > 0 ? (
                <div className="flex items-center gap-3 rounded-xl border p-3">
                  <Checkbox id="paynow" checked={payNow} onCheckedChange={(v) => setPayNow(v === true)} />
                  <Label htmlFor="paynow" className="font-normal">
                    Member paid the fine now ({money(fine)})
                  </Label>
                </div>
              ) : null}
            </>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setLoanId(null)}>
              Cancel
            </Button>
            <Button onClick={confirm}>Confirm return</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
