import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  BookCheck,
  BookCopy,
  BookMarked,
  CircleCheck,
  Receipt,
  TriangleAlert,
  Undo2,
  Users,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { EmptyState, PageHeader, StatCard } from "@/components/app/bits";
import { useLibrary } from "@/components/app/library-context";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { pageHead } from "@/lib/head";
import { money } from "@/lib/library/format";
import { bookStatus, daysLeft } from "@/lib/library/rules";
import { loansPerDay } from "@/lib/library/stats";

export const Route = createFileRoute("/admin/")({
  head: () => pageHead("Librarian dashboard", "Books, loans, overdue items and fines at a glance."),
  component: AdminDashboard,
});

function AdminDashboard() {
  const { db, now } = useLibrary();
  const active = db.loans.filter((l) => !l.returnedAt);
  const overdue = active
    .filter((l) => daysLeft(l.dueAt, now) < 0)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const available = db.books.filter((b) => bookStatus(db, b.id) === "available").length;
  const members = db.users.filter((u) => u.role === "member");
  const unpaid = db.fines.filter((f) => f.status === "unpaid").reduce((s, f) => s + f.amount, 0);
  const chart = loansPerDay(db, now, 14);

  return (
    <>
      <PageHeader title="Dashboard" description="A live overview of the library.">
        <Button asChild variant="outline">
          <Link to="/admin/return">
            <Undo2 /> Return book
          </Link>
        </Button>
        <Button asChild>
          <Link to="/admin/issue">
            <ArrowLeftRight /> Issue book
          </Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard icon={BookCopy} label="Total books" value={db.books.length} />
        <StatCard icon={BookCheck} label="Available" value={available} tone="green" />
        <StatCard icon={BookMarked} label="Active loans" value={active.length} tone="orange" />
        <StatCard
          icon={TriangleAlert}
          label="Overdue"
          value={overdue.length}
          tone={overdue.length ? "red" : "green"}
        />
        <StatCard
          icon={Users}
          label="Members"
          value={members.length}
          hint={`${members.filter((m) => m.status === "suspended").length} suspended`}
        />
        <StatCard
          icon={Receipt}
          label="Unpaid fines"
          value={money(unpaid)}
          tone={unpaid ? "red" : "green"}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="p-6 lg:col-span-3">
          <h2 className="font-semibold">Loans issued</h2>
          <p className="text-sm text-muted-foreground">Last 14 days</p>
          <ChartContainer
            config={{ loans: { label: "Loans", color: "var(--chart-1)" } }}
            className="mt-4 aspect-auto h-64 w-full"
          >
            <BarChart data={chart} margin={{ left: -24, right: 4 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="loans" fill="var(--color-loans)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="font-semibold">Overdue now</h2>
          <p className="text-sm text-muted-foreground">Books past their due date</p>
          <div className="mt-4">
            {overdue.length === 0 ? (
              <EmptyState
                icon={CircleCheck}
                title="Nothing overdue"
                description="Every book on loan is still within its due date."
              />
            ) : (
              <ul className="divide-y">
                {overdue.map((loan) => (
                  <li
                    key={loan.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {db.books.find((b) => b.id === loan.bookId)?.title ?? "Removed book"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {db.users.find((u) => u.id === loan.memberId)?.name ?? "Removed member"}
                      </p>
                    </div>
                    <StatusBadge tone="red">{-daysLeft(loan.dueAt, now)}d late</StatusBadge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
