import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarClock, CalendarX } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BookCover } from "@/components/app/book-cover";
import { EmptyState, PageHeader } from "@/components/app/bits";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { useLibrary } from "@/components/app/library-context";
import { StatusBadge, type Tone } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { pageHead } from "@/lib/head";
import { RULES } from "@/lib/library/config";
import { fmtDate } from "@/lib/library/format";
import { openReservations } from "@/lib/library/rules";
import { library } from "@/lib/library/store";
import type { ReservationStatus } from "@/lib/library/types";

export const Route = createFileRoute("/_member/reservations")({
  head: () => pageHead("My Reservations", "Books you've reserved and your place in each queue."),
  component: Reservations,
});

const closed: Record<Exclude<ReservationStatus, "waiting" | "ready">, [Tone, string]> = {
  fulfilled: ["green", "Borrowed"],
  cancelled: ["gray", "Cancelled"],
  expired: ["red", "Expired"],
};

function Reservations() {
  const { db, user } = useLibrary();
  const [cancelId, setCancelId] = useState<string | null>(null);
  const mine = db.reservations
    .filter((r) => r.memberId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = mine.filter((r) => r.status === "waiting" || r.status === "ready");
  const past = mine.filter((r) => r.status !== "waiting" && r.status !== "ready");
  const bookOf = (id: string) => db.books.find((b) => b.id === id);

  return (
    <>
      <PageHeader
        title="My Reservations"
        description={`When a reserved book is back, we hold it for you for ${RULES.reservationHoldDays} days.`}
      />
      {open.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No active reservations"
          description="Reserve a book that's currently borrowed and it will appear here."
        >
          <Button asChild>
            <Link to="/catalog">Browse catalog</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {open.map((r) => {
            const book = bookOf(r.bookId);
            const position = openReservations(db, r.bookId).findIndex((x) => x.id === r.id) + 1;
            return (
              <Card
                key={r.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-4">
                  {book ? <BookCover book={book} size="sm" /> : null}
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{book?.title ?? "Removed book"}</p>
                    <p className="text-sm text-muted-foreground">
                      Reserved {fmtDate(r.createdAt)}
                      {r.status === "ready" && r.expiresAt
                        ? ` · held until ${fmtDate(r.expiresAt)}`
                        : ` · number ${position} in the queue`}
                    </p>
                    <div className="mt-2">
                      {r.status === "ready" ? (
                        <StatusBadge tone="green">Ready for pickup</StatusBadge>
                      ) : (
                        <StatusBadge tone="yellow">Reserved · waiting</StatusBadge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  {r.status === "ready" && book ? (
                    <Button asChild>
                      <Link to="/books/$bookId" params={{ bookId: book.id }}>
                        Borrow now
                      </Link>
                    </Button>
                  ) : null}
                  <Button variant="outline" onClick={() => setCancelId(r.id)}>
                    <CalendarX /> Cancel
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {past.length > 0 ? (
        <>
          <h2 className="mb-3 mt-10 text-lg font-semibold">Past reservations</h2>
          <Card className="divide-y">
            {past.map((r) => {
              const [tone, label] = closed[r.status as keyof typeof closed];
              return (
                <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {bookOf(r.bookId)?.title ?? "Removed book"}
                    </p>
                    <p className="text-xs text-muted-foreground">Reserved {fmtDate(r.createdAt)}</p>
                  </div>
                  <StatusBadge tone={tone}>{label}</StatusBadge>
                </div>
              );
            })}
          </Card>
        </>
      ) : null}

      <ConfirmDialog
        open={!!cancelId}
        onOpenChange={(o) => !o && setCancelId(null)}
        title="Cancel reservation?"
        description="You'll lose your place in the queue for this book."
        confirmLabel="Cancel reservation"
        destructive
        onConfirm={() => {
          if (!cancelId) return;
          const out = library.cancelReservation(cancelId);
          if (out.ok) toast.success("Reservation cancelled");
          else toast.error(out.reason);
          setCancelId(null);
        }}
      />
    </>
  );
}
