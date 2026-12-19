import { cn } from "@/lib/utils";
import type { BookStatus } from "@/lib/library/types";

export type Tone = "green" | "yellow" | "red" | "gray" | "indigo";

const tones: Record<Tone, string> = {
  green: "bg-success/12 text-success ring-success/25",
  yellow: "bg-warning/14 text-warning ring-warning/30",
  red: "bg-destructive/10 text-destructive ring-destructive/25",
  gray: "bg-muted text-muted-foreground ring-border",
  indigo: "bg-primary-soft text-primary ring-primary/20",
};

export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

const bookTone: Record<BookStatus, Tone> = {
  available: "green",
  reserved: "yellow",
  borrowed: "gray",
};
const bookLabel: Record<BookStatus, string> = {
  available: "Available",
  reserved: "Reserved",
  borrowed: "Borrowed",
};

export function BookStatusBadge({ status }: { status: BookStatus }) {
  return <StatusBadge tone={bookTone[status]}>{bookLabel[status]}</StatusBadge>;
}

/** Badge for a loan's due date: days left, due soon or overdue. */
export function DueBadge({ daysLeft, dueSoonDays }: { daysLeft: number; dueSoonDays: number }) {
  if (daysLeft < 0)
    return (
      <StatusBadge tone="red">
        Overdue {-daysLeft} day{daysLeft === -1 ? "" : "s"}
      </StatusBadge>
    );
  if (daysLeft === 0) return <StatusBadge tone="yellow">Due today</StatusBadge>;
  return (
    <StatusBadge tone={daysLeft <= dueSoonDays ? "yellow" : "gray"}>
      {daysLeft} day{daysLeft === 1 ? "" : "s"} left
    </StatusBadge>
  );
}
