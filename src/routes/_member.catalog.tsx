import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, SearchX } from "lucide-react";
import { BookCover } from "@/components/app/book-cover";
import { EmptyState, PageHeader } from "@/components/app/bits";
import { useLibrary } from "@/components/app/library-context";
import { BookStatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { pageHead } from "@/lib/head";
import { plural } from "@/lib/library/format";
import { bookStatus } from "@/lib/library/rules";

interface CatalogSearch {
  q?: string;
  available?: boolean;
}

export const Route = createFileRoute("/_member/catalog")({
  validateSearch: (search: Record<string, unknown>): CatalogSearch => {
    const out: CatalogSearch = {};
    const q = search["q"];
    if (typeof q === "string" && q) out.q = q;
    if (search["available"] === true || search["available"] === "true") out.available = true;
    return out;
  },
  head: () =>
    pageHead("Catalog", "Search the library by title, author, subject or ISBN and see what's available."),
  component: Catalog,
});

function Catalog() {
  const { db } = useLibrary();
  const { q = "", available = false } = Route.useSearch();
  const navigate = Route.useNavigate();

  const update = (next: { q: string; available: boolean }) => {
    const search: CatalogSearch = {};
    if (next.q) search.q = next.q;
    if (next.available) search.available = true;
    void navigate({ to: ".", search, replace: true });
  };

  const term = q.trim().toLowerCase();
  const books = db.books
    .map((book) => ({ book, status: bookStatus(db, book.id) }))
    .filter(({ book, status }) => {
      if (available && status !== "available") return false;
      if (!term) return true;
      return [book.title, book.author, book.subject, book.isbn, book.isbn.replace(/-/g, "")].some(
        (v) => v.toLowerCase().includes(term),
      );
    });

  return (
    <>
      <PageHeader title="Catalog" description="Search by title, author, subject or ISBN." />
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border bg-card p-3 shadow-soft sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => update({ q: e.target.value, available })}
            placeholder="Search books…"
            aria-label="Search books"
            className="h-10 border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0"
          />
        </div>
        <div className="flex items-center gap-2 border-t px-2 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <Switch
            id="available"
            checked={available}
            onCheckedChange={(v) => update({ q, available: v })}
          />
          <Label htmlFor="available" className="font-normal">
            Available only
          </Label>
        </div>
      </div>

      <p className="mb-4 text-sm text-muted-foreground">{plural(books.length, "book")} found</p>

      {books.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No books match"
          description="Try a different title, author, subject or ISBN, or turn off the available-only filter."
        >
          <Button variant="outline" onClick={() => update({ q: "", available: false })}>
            Clear search
          </Button>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {books.map(({ book, status }) => (
            <Link
              key={book.id}
              to="/books/$bookId"
              params={{ bookId: book.id }}
              className="group rounded-2xl border bg-card p-3 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BookCover book={book} />
              <div className="mt-3 min-w-0">
                <p className="truncate text-sm font-semibold">{book.title}</p>
                <p className="truncate text-xs text-muted-foreground">{book.author}</p>
                <div className="mt-2">
                  <BookStatusBadge status={status} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
