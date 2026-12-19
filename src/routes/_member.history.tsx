import { createFileRoute } from "@tanstack/react-router";
import { History as HistoryIcon } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/app/bits";
import { useLibrary } from "@/components/app/library-context";
import { StatusBadge } from "@/components/app/status-badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { pageHead } from "@/lib/head";
import { fmtDate, money, plural } from "@/lib/library/format";

export const Route = createFileRoute("/_member/history")({
  head: () => pageHead("History", "Every book you've borrowed and returned."),
  component: HistoryPage,
});

function HistoryPage() {
  const { db, user } = useLibrary();
  const past = db.loans
    .filter((l) => l.memberId === user.id && l.returnedAt)
    .sort((a, b) => (b.returnedAt ?? "").localeCompare(a.returnedAt ?? ""));

  return (
    <>
      <PageHeader title="History" description={`${plural(past.length, "book")} returned so far.`} />
      {past.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="No history yet"
          description="Books you return will be listed here."
        />
      ) : (
        <Card className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book</TableHead>
                <TableHead>Borrowed</TableHead>
                <TableHead>Returned</TableHead>
                <TableHead>Result</TableHead>
                <TableHead className="text-right">Fine</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {past.map((loan) => {
                const book = db.books.find((b) => b.id === loan.bookId);
                const fine = db.fines.find((f) => f.loanId === loan.id);
                return (
                  <TableRow key={loan.id}>
                    <TableCell>
                      <p className="font-medium">{book?.title ?? "Removed book"}</p>
                      <p className="text-xs text-muted-foreground">{book?.author}</p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(loan.borrowedAt)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {loan.returnedAt ? fmtDate(loan.returnedAt) : "—"}
                    </TableCell>
                    <TableCell>
                      {fine ? (
                        <StatusBadge tone="red">{plural(fine.lateDays, "day")} late</StatusBadge>
                      ) : (
                        <StatusBadge tone="green">On time</StatusBadge>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {fine ? `${money(fine.amount)} · ${fine.status}` : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  );
}
