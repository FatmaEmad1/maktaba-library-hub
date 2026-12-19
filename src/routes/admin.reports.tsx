import { createFileRoute } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { EmptyState, PageHeader, StatCard } from "@/components/app/bits";
import { useLibrary } from "@/components/app/library-context";
import { StatusBadge } from "@/components/app/status-badge";
import { Card } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookMarked, Receipt, TriangleAlert, Wallet } from "lucide-react";
import { pageHead } from "@/lib/head";
import { fmtDate, money } from "@/lib/library/format";
import { fineFor, lateDays } from "@/lib/library/rules";
import { loansBySubject, monthly } from "@/lib/library/stats";

export const Route = createFileRoute("/admin/reports")({
  head: () => pageHead("Reports", "Loan, overdue and fine reports for the library."),
  component: Reports,
});

const PIE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--muted-foreground)"];

function Reports() {
  const { db, now } = useLibrary();
  const months = monthly(db, now, 6);
  const subjects = loansBySubject(db);
  const overdue = db.loans
    .filter((l) => !l.returnedAt && lateDays(l.dueAt, now) > 0)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const overdueChart = overdue.map((l) => ({
    label: (db.books.find((b) => b.id === l.bookId)?.title ?? "Book").slice(0, 14),
    days: lateDays(l.dueAt, now),
  }));
  const paid = db.fines.filter((f) => f.status === "paid").reduce((s, f) => s + f.amount, 0);
  const unpaid = db.fines.filter((f) => f.status === "unpaid").reduce((s, f) => s + f.amount, 0);
  const fines = [...db.fines].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12);
  const name = (id: string) => db.users.find((u) => u.id === id)?.name ?? "Removed member";
  const titleOfLoan = (loanId: string) => {
    const loan = db.loans.find((l) => l.id === loanId);
    return db.books.find((b) => b.id === loan?.bookId)?.title ?? "Removed book";
  };

  return (
    <>
      <PageHeader title="Reports" description="Loans, overdue books and fines over time." />
      <Tabs defaultValue="loans">
        <TabsList>
          <TabsTrigger value="loans">Loans</TabsTrigger>
          <TabsTrigger value="overdue">Overdue</TabsTrigger>
          <TabsTrigger value="fines">Fines</TabsTrigger>
        </TabsList>

        <TabsContent value="loans" className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard icon={BookMarked} label="Loans, all time" value={db.loans.length} />
            <StatCard
              icon={BookMarked}
              label="On loan now"
              value={db.loans.filter((l) => !l.returnedAt).length}
              tone="orange"
            />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="font-semibold">Loans per month</h2>
              <p className="text-sm text-muted-foreground">Last 6 months</p>
              <ChartContainer
                config={{ loans: { label: "Loans", color: "var(--chart-1)" } }}
                className="mt-4 aspect-auto h-64 w-full"
              >
                <BarChart data={months} margin={{ left: -24, right: 4 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="loans" fill="var(--color-loans)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </Card>
            <Card className="p-6">
              <h2 className="font-semibold">Most borrowed subjects</h2>
              <p className="text-sm text-muted-foreground">All time</p>
              <ChartContainer
                config={{ loans: { label: "Loans" } }}
                className="mt-4 aspect-auto h-64 w-full"
              >
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="subject" hideLabel />} />
                  <Pie data={subjects} dataKey="loans" nameKey="subject" innerRadius={55} outerRadius={90} paddingAngle={3}>
                    {subjects.map((s, i) => (
                      <Cell key={s.subject} fill={PIE[i % PIE.length] ?? "var(--chart-1)"} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {subjects.map((s, i) => (
                  <li key={s.subject} className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: PIE[i % PIE.length] }} />
                    {s.subject} ({s.loans})
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="overdue" className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard
              icon={TriangleAlert}
              label="Overdue books"
              value={overdue.length}
              tone={overdue.length ? "red" : "green"}
            />
            <StatCard
              icon={Receipt}
              label="Fines building up"
              value={money(overdue.reduce((s, l) => s + fineFor(l.dueAt, now), 0))}
              tone="orange"
              hint="Charged when the books are returned"
            />
          </div>
          {overdue.length === 0 ? (
            <EmptyState
              icon={CircleCheck}
              title="Nothing overdue"
              description="Every book on loan is still within its due date."
            />
          ) : (
            <>
              <Card className="p-6">
                <h2 className="font-semibold">Days overdue</h2>
                <ChartContainer
                  config={{ days: { label: "Days late", color: "var(--chart-5)" } }}
                  className="mt-4 aspect-auto h-56 w-full"
                >
                  <BarChart data={overdueChart} margin={{ left: -24, right: 4 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="days" fill="var(--color-days)" radius={[6, 6, 0, 0]} maxBarSize={56} />
                  </BarChart>
                </ChartContainer>
              </Card>
              <Card className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Book</TableHead>
                      <TableHead>Member</TableHead>
                      <TableHead>Due</TableHead>
                      <TableHead>Late</TableHead>
                      <TableHead className="text-right">Fine so far</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {overdue.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="font-medium">
                          {db.books.find((b) => b.id === l.bookId)?.title ?? "Removed book"}
                        </TableCell>
                        <TableCell>{name(l.memberId)}</TableCell>
                        <TableCell className="whitespace-nowrap">{fmtDate(l.dueAt)}</TableCell>
                        <TableCell>
                          <StatusBadge tone="red">{lateDays(l.dueAt, now)} days</StatusBadge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {money(fineFor(l.dueAt, now))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="fines" className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard icon={Wallet} label="Collected" value={money(paid)} tone="green" />
            <StatCard icon={Receipt} label="Unpaid" value={money(unpaid)} tone={unpaid ? "red" : "green"} />
          </div>
          <Card className="p-6">
            <h2 className="font-semibold">Fines per month</h2>
            <p className="text-sm text-muted-foreground">Paid and unpaid, last 6 months</p>
            <ChartContainer
              config={{
                paid: { label: "Paid", color: "var(--chart-3)" },
                unpaid: { label: "Unpaid", color: "var(--chart-5)" },
              }}
              className="mt-4 aspect-auto h-64 w-full"
            >
              <BarChart data={months} margin={{ left: -16, right: 4 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="paid" stackId="f" fill="var(--color-paid)" />
                <Bar dataKey="unpaid" stackId="f" fill="var(--color-unpaid)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </Card>
          <Card className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Book</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fines.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">{name(f.memberId)}</TableCell>
                    <TableCell>{titleOfLoan(f.loanId)}</TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(f.createdAt)}</TableCell>
                    <TableCell>
                      {f.status === "paid" ? (
                        <StatusBadge tone="green">Paid</StatusBadge>
                      ) : (
                        <StatusBadge tone="red">Unpaid</StatusBadge>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{money(f.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
