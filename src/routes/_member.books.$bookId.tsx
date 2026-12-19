import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BookMarked, BookX, CalendarClock, CalendarX } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BookCover } from "@/components/app/book-cover";
import { EmptyState, Reason } from "@/components/app/bits";
import { ConfirmDialog, Summary } from "@/components/app/confirm-dialog";
import { useLibrary } from "@/components/app/library-context";
import { BookStatusBadge, StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { pageHead } from "@/lib/head";
import { RULES } from "@/lib/library/config";
import { fmtDate, plural } from "@/lib/library/format";
import {
  activeLoanForBook,
  bookFreeFor,
  bookStatus,
  borrowChecks,
  dueDateFrom,
  firstFailure,
  openReservations,
  reserveChecks,
} from "@/lib/library/rules";
import { library } from "@/lib/library/store";

export const Route = createFileRoute("/_member/books/$bookId")({
  head: () => pageHead("Book details", "Book details, availability, and borrow or reserve options."),
  component: BookDetails,
});

function BookDetails() {
  const { bookId } = Route.useParams();
  const { db, user, now } = useLibrary();
  const [dialog, setDialog] = useState<"borrow" | "reserve" | "cancel" | null>(null);
  const book = db.books.find((b) => b.id === bookId);

  if (!book) {
    return (
      <EmptyState
        icon={BookX}
        title="Book not found"
        description="This book may have been removed from the catalog."
      >
        <Button asChild>
          <Link to="/catalog">Back to catalog</Link>
        </Button>
      </EmptyState>
    );
  }

  const status = bookStatus(db, book.id);
  const loan = activeLoanForBook(db, book.id);
  const mine = loan?.memberId === user.id;
  const queue = openReservations(db, book.id);
  const myReservation = queue.find((r) => r.memberId === user.id);
  const canTake = bookFreeFor(db, book.id, user.id);
  const borrowBlock = firstFailure(borrowChecks(db, user.id, book.id));
  const reserveBlock = firstFailure(reserveChecks(db, user.id, book.id));
  const dueDate = dueDateFrom(now);

  const act = (out: { ok: true } | { ok: false; reason: string }, success: string) => {
    if (out.ok) toast.success(success);
    else toast.error(out.reason);
  };

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4">
        <Link to="/catalog">
          <ArrowLeft /> Catalog
        </Link>
      </Button>
      <div className="grid gap-8 md:grid-cols-[260px_minmax(0,1fr)]">
        <BookCover book={book} size="lg" className="mx-auto max-w-[260px] rounded-2xl p-6" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <BookStatusBadge status={status} />
            <StatusBadge tone="indigo">{book.subject}</StatusBadge>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance">{book.title}</h1>
          <p className="mt-1 text-lg text-muted-foreground">{book.author}</p>
          <p className="mt-5 max-w-prose leading-relaxed text-muted-foreground">
            {book.description}
          </p>

          <dl className="mt-6 grid max-w-md grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">ISBN</dt>
              <dd className="font-medium tabular-nums">{book.isbn || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Published</dt>
              <dd className="font-medium">{book.year}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Expected back</dt>
              <dd className="font-medium">{loan ? fmtDate(loan.dueAt) : "On the shelf"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Waiting list</dt>
              <dd className="font-medium">{plural(queue.length, "reservation")}</dd>
            </div>
          </dl>

          <Card className="mt-8 max-w-md p-5">
            {mine && loan ? (
              <>
                <p className="font-medium">You have this book</p>
                <p className="mt-1 text-sm text-muted-foreground">Due {fmtDate(loan.dueAt)}.</p>
                <Button asChild variant="outline" className="mt-4 w-full">
                  <Link to="/loans">View my loans</Link>
                </Button>
              </>
            ) : canTake ? (
              <>
                {myReservation?.status === "ready" ? (
                  <p className="mb-3 text-sm font-medium text-success">
                    Held for you until {myReservation.expiresAt ? fmtDate(myReservation.expiresAt) : ""}.
                  </p>
                ) : null}
                <Button
                  className="h-11 w-full rounded-xl"
                  disabled={!!borrowBlock}
                  onClick={() => setDialog("borrow")}
                >
                  <BookMarked /> Borrow this book
                </Button>
                <Reason className="mt-3">{borrowBlock}</Reason>
                {!borrowBlock ? (
                  <p className="mt-3 text-xs text-muted-foreground">
                    {RULES.loanDays}-day loan · due {fmtDate(dueDate)}
                  </p>
                ) : null}
              </>
            ) : myReservation ? (
              <>
                <p className="font-medium">You reserved this book</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  You're number {queue.findIndex((r) => r.id === myReservation.id) + 1} in the
                  queue. We'll hold it for {RULES.reservationHoldDays} days once it's back.
                </p>
                <Button variant="outline" className="mt-4 w-full" onClick={() => setDialog("cancel")}>
                  <CalendarX /> Cancel reservation
                </Button>
              </>
            ) : (
              <>
                <Button
                  className="h-11 w-full rounded-xl"
                  disabled={!!reserveBlock}
                  onClick={() => setDialog("reserve")}
                >
                  <CalendarClock /> Reserve this book
                </Button>
                <Reason className="mt-3">{reserveBlock}</Reason>
                {!reserveBlock ? (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Not available right now. Reserve it and we'll hold it for{" "}
                    {RULES.reservationHoldDays} days when it's back.
                  </p>
                ) : null}
              </>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={dialog === "borrow"}
        onOpenChange={(o) => setDialog(o ? "borrow" : null)}
        title="Borrow this book?"
        description="Please return it by the due date to avoid a late fine."
        confirmLabel="Confirm borrow"
        onConfirm={() => act(library.borrow(book.id), `Borrowed — due ${fmtDate(dueDate)}`)}
      >
        <Summary
          rows={[
            ["Book", book.title],
            ["Due date", fmtDate(dueDate)],
            ["Late fine", `${RULES.finePerDay} ${RULES.currency} per day`],
          ]}
        />
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === "reserve"}
        onOpenChange={(o) => setDialog(o ? "reserve" : null)}
        title="Reserve this book?"
        description={`You'll join the queue. When the book is back we hold it for you for ${RULES.reservationHoldDays} days.`}
        confirmLabel="Reserve"
        onConfirm={() => act(library.reserve(book.id), "Reserved — we'll let you know when it's ready")}
      />
      <ConfirmDialog
        open={dialog === "cancel"}
        onOpenChange={(o) => setDialog(o ? "cancel" : null)}
        title="Cancel reservation?"
        description="You'll lose your place in the queue for this book."
        confirmLabel="Cancel reservation"
        destructive
        onConfirm={() => {
          if (myReservation) act(library.cancelReservation(myReservation.id), "Reservation cancelled");
        }}
      />
    </>
  );
}
