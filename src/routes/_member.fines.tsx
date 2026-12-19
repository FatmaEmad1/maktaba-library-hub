import { createFileRoute } from "@tanstack/react-router";
import { CreditCard, Lock, PartyPopper } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeader, StatCard } from "@/components/app/bits";
import { Summary } from "@/components/app/confirm-dialog";
import { useLibrary } from "@/components/app/library-context";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { fmtDate, money, plural } from "@/lib/library/format";
import { library } from "@/lib/library/store";

export const Route = createFileRoute("/_member/fines")({
  head: () => pageHead("My Fines", "Your late fines and payment history."),
  component: Fines,
});

function Fines() {
  const { db, user } = useLibrary();
  const [payId, setPayId] = useState<string | null>(null);
  const fines = db.fines
    .filter((f) => f.memberId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unpaid = fines.filter((f) => f.status === "unpaid");
  const owed = unpaid.reduce((s, f) => s + f.amount, 0);
  const paid = fines.filter((f) => f.status === "paid").reduce((s, f) => s + f.amount, 0);
  const paying = fines.find((f) => f.id === payId);
  const titleOf = (loanId: string) => {
    const loan = db.loans.find((l) => l.id === loanId);
    return db.books.find((b) => b.id === loan?.bookId)?.title ?? "Removed book";
  };

  const pay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paying) return;
    const out = library.payFine(paying.id);
    if (out.ok) toast.success(`Payment of ${money(paying.amount)} received`);
    else toast.error(out.reason);
    setPayId(null);
  };

  return (
    <>
      <PageHeader
        title="My Fines"
        description={`Late returns cost ${RULES.finePerDay} ${RULES.currency} per day. Unpaid fines pause borrowing and renewing.`}
      />
      <div className="mb-6 grid gap-5 sm:grid-cols-2">
        <StatCard
          icon={CreditCard}
          label="Unpaid"
          value={money(owed)}
          tone={owed > 0 ? "red" : "green"}
          hint={owed > 0 ? plural(unpaid.length, "fine") + " to pay" : "You're all clear"}
        />
        <StatCard icon={CreditCard} label="Paid to date" value={money(paid)} tone="green" />
      </div>

      {fines.length === 0 ? (
        <EmptyState
          icon={PartyPopper}
          title="No fines"
          description="Return your books on time and this page stays empty."
        />
      ) : (
        <Card className="divide-y">
          {fines.map((fine) => (
            <div
              key={fine.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{titleOf(fine.loanId)}</p>
                <p className="text-sm text-muted-foreground">
                  {plural(fine.lateDays, "day")} late · {fmtDate(fine.createdAt)}
                  {fine.paidAt ? ` · paid ${fmtDate(fine.paidAt)}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-semibold tabular-nums">{money(fine.amount)}</span>
                {fine.status === "paid" ? (
                  <StatusBadge tone="green">Paid</StatusBadge>
                ) : (
                  <>
                    <StatusBadge tone="red">Unpaid</StatusBadge>
                    <Button size="sm" onClick={() => setPayId(fine.id)}>
                      Pay
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      <Dialog open={!!paying} onOpenChange={(o) => !o && setPayId(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pay fine</DialogTitle>
            <DialogDescription>
              This is a simulated payment — no card is charged and nothing you type is saved.
            </DialogDescription>
          </DialogHeader>
          {paying ? (
            <form onSubmit={pay} className="space-y-4">
              <Summary
                rows={[
                  ["Book", titleOf(paying.loanId)],
                  ["Days late", paying.lateDays],
                  ["Amount", money(paying.amount)],
                ]}
              />
              <div className="space-y-2">
                <Label htmlFor="card">Card number</Label>
                <Input id="card" inputMode="numeric" placeholder="4242 4242 4242 4242" required minLength={12} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="exp">Expiry</Label>
                  <Input id="exp" placeholder="MM/YY" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cvc">CVC</Label>
                  <Input id="cvc" inputMode="numeric" placeholder="123" required />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setPayId(null)}>
                  Cancel
                </Button>
                <Button type="submit">
                  <Lock /> Pay {money(paying.amount)}
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
