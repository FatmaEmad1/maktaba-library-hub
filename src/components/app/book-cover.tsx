import { cn } from "@/lib/utils";
import type { Book } from "@/lib/library/types";

const COVERS = ["cover-0", "cover-1", "cover-2", "cover-3", "cover-4", "cover-5"];

function coverClass(subject: string): string {
  let hash = 0;
  for (const ch of subject) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  return COVERS[hash % COVERS.length] ?? "cover-0";
}

export function BookCover({
  book,
  size = "md",
  className,
}: {
  book: Pick<Book, "title" | "author" | "subject">;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  if (size === "sm") {
    return (
      <div
        aria-hidden
        className={cn(
          "grid h-12 w-9 shrink-0 place-items-center rounded-md text-[10px] font-bold text-cover-foreground/90 shadow-soft",
          coverClass(book.subject),
          className,
        )}
      >
        {book.title.charAt(0)}
      </div>
    );
  }
  return (
    <div
      aria-hidden
      className={cn(
        "relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-xl p-4 text-cover-foreground shadow-soft",
        coverClass(book.subject),
        className,
      )}
    >
      <span className="absolute inset-y-0 left-0 w-2 bg-black/15" />
      <span className="pl-2 text-[10px] font-medium uppercase tracking-[0.18em] text-cover-foreground/75">
        {book.subject}
      </span>
      <div className="pl-2">
        <p
          className={cn(
            "font-semibold leading-tight text-balance",
            size === "lg" ? "text-2xl" : "text-base",
          )}
        >
          {book.title}
        </p>
        <p className="mt-1.5 text-xs text-cover-foreground/75">{book.author}</p>
      </div>
    </div>
  );
}
