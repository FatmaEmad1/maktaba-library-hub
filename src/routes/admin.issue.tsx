import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeftRight, CircleCheck, CircleX } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, Reason } from "@/components/app/bits";
import { ConfirmDialog, Summary } from "@/components/app/confirm-dialog";
import { useLibrary } from "@/components/app/library-context";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { pageHead } from "@/lib/head";
import { RULES } from "@/lib/library/config";
import { fmtDate } from "@/lib/library/format";
import { bookStatus, borrowChecks, dueDateFrom, firstFailure } from "@/lib/library/rules";
import { library } from "@/lib/library/store";

export const Route = createFileRoute("/admin/issue")({
  head: () => pageHead("Issue Book", "Lend a book to a member, with every borrowing rule checked."),
  component: Issue,
});

function Issue() {
  const { db, now } = useLibrary();
  const [memberId, setMemberId] = useState("");
  const [bookId, setBookId] = useState("");
  const [confirm, setConfirm] = useState(false);

  const members = db.users.filter((u) => u.role === "member");
  const member = members.find((m) => m.id === memberId);
  const book = db.books.find((b) => b.id === bookId);
  const checks = member && book ? borrowChecks(db, member.id, book.id) : [];
  const block = member && book ? firstFailure(checks) : "Pick a member and a book first.";
  const due = dueDateFrom(now);

  return (
    <>
      <PageHeader title="Issue Book" description="Pick a member and a book. Rules are checked before you confirm." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-5 p-6">
          <div className="space-y-2">
            <Label htmlFor="member">Member</Label>
            <Select value={memberId} onValueChange={setMemberId}>
              <SelectTrigger id="member" className="h-10 w-full">
                <SelectValue placeholder="Choose a member" />
              </SelectTrigger>
              <SelectContent>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name} — {m.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="book">Book</Label>
            <Select value={bookId} onValueChange={setBookId}>
              <SelectTrigger id="book" className="h-10 w-full">
                <SelectValue placeholder="Choose a book" />
              </SelectTrigger>
              <SelectContent>
                {db.books.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.title} · {bookStatus(db, b.id)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button className="h-11 w-full rounded-xl" disabled={!!block} onClick={() => setConfirm(true)}>
            <ArrowLeftRight /> Issue book
          </Button>
          <Reason>{block}</Reason>
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold">Rule checks</h2>
          {checks.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Checks appear here once you pick a member and a book.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {checks.map((c) => (
                <li key={c.label} className="flex items-start gap-3">
                  {c.ok ? (
                    <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" />
                  ) : (
                    <CircleX className="mt-0.5 size-5 shrink-0 text-destructive" />
                  )}
                  <div>
                    <p className="text-sm font-medium">{c.label}</p>
                    {!c.ok ? <p className="text-sm text-destructive">{c.reason}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-6 border-t pt-4 text-xs text-muted-foreground">
            Loans last {RULES.loanDays} days · up to {RULES.maxActiveLoans} books per member · late
            fine {RULES.finePerDay} {RULES.currency} per day.
          </p>
        </Card>
      </div>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Issue this book?"
        confirmLabel="Confirm issue"
        onConfirm={() => {
          if (!member || !book) return;
          const out = library.issue(member.id, book.id);
          if (out.ok) {
            toast.success(`Issued to ${member.name} — due ${fmtDate(due)}`);
            setBookId("");
          } else toast.error(out.reason);
        }}
      >
        <Summary
          rows={[
            ["Member", member?.name ?? "—"],
            ["Book", book?.title ?? "—"],
            ["Due date", fmtDate(due)],
          ]}
        />
      </ConfirmDialog>
    </>
  );
}
