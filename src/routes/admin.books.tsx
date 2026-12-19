import { createFileRoute } from "@tanstack/react-router";
import { BookCopy, MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BookCover } from "@/components/app/book-cover";
import { EmptyState, PageHeader } from "@/components/app/bits";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { useLibrary } from "@/components/app/library-context";
import { BookStatusBadge } from "@/components/app/status-badge";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/head";
import { bookDeleteBlock, type BookInput } from "@/lib/library/actions";
import { bookStatus } from "@/lib/library/rules";
import { library } from "@/lib/library/store";

export const Route = createFileRoute("/admin/books")({
  head: () => pageHead("Books", "Add, edit and remove books in the library catalog."),
  component: Books,
});

const EMPTY: BookInput = { title: "", author: "", subject: "", isbn: "", year: 2024, description: "" };

function Books() {
  const { db } = useLibrary();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<{ id: string | null; form: BookInput } | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const term = q.trim().toLowerCase();
  const books = db.books.filter(
    (b) =>
      !term ||
      [b.title, b.author, b.subject, b.isbn].some((v) => v.toLowerCase().includes(term)),
  );
  const deleting = db.books.find((b) => b.id === deleteId);

  const set = <K extends keyof BookInput>(key: K, value: BookInput[K]) =>
    setEditing((e) => (e ? { ...e, form: { ...e.form, [key]: value } } : e));

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const out = library.saveBook(editing.form, editing.id);
    if (!out.ok) {
      toast.error(out.reason);
      return;
    }
    toast.success(editing.id ? "Book updated" : "Book added");
    setEditing(null);
  };

  return (
    <>
      <PageHeader title="Books" description={`${db.books.length} books in the catalog.`}>
        <Button onClick={() => setEditing({ id: null, form: EMPTY })}>
          <Plus /> Add book
        </Button>
      </PageHeader>

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search books…"
          aria-label="Search books"
          className="pl-9"
        />
      </div>

      {books.length === 0 ? (
        <EmptyState
          icon={BookCopy}
          title="No books found"
          description="Try another search, or add a new book to the catalog."
        />
      ) : (
        <Card className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>ISBN</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {books.map((book) => {
                const block = bookDeleteBlock(db, book.id);
                return (
                  <TableRow key={book.id}>
                    <TableCell>
                      <div className="flex min-w-48 items-center gap-3">
                        <BookCover book={book} size="sm" />
                        <div>
                          <p className="font-medium">{book.title}</p>
                          <p className="text-xs text-muted-foreground">{book.author}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{book.subject}</TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">{book.isbn}</TableCell>
                    <TableCell>{book.year}</TableCell>
                    <TableCell>
                      <BookStatusBadge status={bookStatus(db, book.id)} />
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${book.title}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl">
                          <DropdownMenuItem
                            onSelect={() => {
                              const { id, addedAt: _added, ...form } = book;
                              setEditing({ id, form });
                            }}
                          >
                            <Pencil /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={!!block}
                            onSelect={() => setDeleteId(book.id)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 /> {block ? `Delete — ${block.toLowerCase()}` : "Delete"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="rounded-2xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing?.id ? "Edit book" : "Add book"}</DialogTitle>
            <DialogDescription>Book details shown to members in the catalog.</DialogDescription>
          </DialogHeader>
          {editing ? (
            <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" required value={editing.form.title} onChange={(e) => set("title", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="author">Author</Label>
                <Input id="author" required value={editing.form.author} onChange={(e) => set("author", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input id="subject" required value={editing.form.subject} onChange={(e) => set("subject", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="isbn">ISBN</Label>
                <Input id="isbn" value={editing.form.isbn} onChange={(e) => set("isbn", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="year">Year</Label>
                <Input
                  id="year"
                  type="number"
                  required
                  value={editing.form.year}
                  onChange={(e) => set("year", Number(e.target.value))}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  rows={3}
                  value={editing.form.description}
                  onChange={(e) => set("description", e.target.value)}
                />
              </div>
              <DialogFooter className="sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit">{editing.id ? "Save changes" : "Add book"}</Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title={`Delete "${deleting?.title ?? ""}"?`}
        description="The book is removed from the catalog and any open reservations for it are cancelled."
        confirmLabel="Delete book"
        destructive
        onConfirm={() => {
          if (!deleteId) return;
          const out = library.deleteBook(deleteId);
          if (out.ok) toast.success("Book deleted");
          else toast.error(out.reason);
          setDeleteId(null);
        }}
      />
    </>
  );
}
