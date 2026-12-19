import { createFileRoute } from "@tanstack/react-router";
import { Ban, CircleCheck, MoreHorizontal, Pencil, Search, Trash2, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeader } from "@/components/app/bits";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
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
import { pageHead } from "@/lib/head";
import { memberDeleteBlock, type MemberInput } from "@/lib/library/actions";
import { RULES } from "@/lib/library/config";
import { fmtDate, initials, money } from "@/lib/library/format";
import { activeLoans, unpaidTotal } from "@/lib/library/rules";
import { library } from "@/lib/library/store";

export const Route = createFileRoute("/admin/members")({
  head: () => pageHead("Members", "Add, edit, suspend and remove library members."),
  component: Members,
});

const EMPTY: MemberInput = { name: "", email: "", phone: "", password: "" };

function Members() {
  const { db } = useLibrary();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<{ id: string | null; form: MemberInput } | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; kind: "delete" | "suspend" } | null>(null);

  const term = q.trim().toLowerCase();
  const members = db.users.filter(
    (u) =>
      u.role === "member" &&
      (!term || [u.name, u.email, u.phone].some((v) => v.toLowerCase().includes(term))),
  );
  const target = db.users.find((u) => u.id === confirm?.id);

  const set = (key: keyof MemberInput, value: string) =>
    setEditing((e) => (e ? { ...e, form: { ...e.form, [key]: value } } : e));

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const out = library.saveMember(editing.form, editing.id);
    if (!out.ok) {
      toast.error(out.reason);
      return;
    }
    toast.success(editing.id ? "Member updated" : "Member added");
    setEditing(null);
  };

  const report = (out: { ok: true } | { ok: false; reason: string }, message: string) => {
    if (out.ok) toast.success(message);
    else toast.error(out.reason);
  };

  return (
    <>
      <PageHeader
        title="Members"
        description={`${db.users.filter((u) => u.role === "member").length} registered members.`}
      >
        <Button onClick={() => setEditing({ id: null, form: EMPTY })}>
          <UserPlus /> Add member
        </Button>
      </PageHeader>

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search members…"
          aria-label="Search members"
          className="pl-9"
        />
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No members found"
          description="Try another search, or add a new member."
        />
      ) : (
        <Card className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Loans</TableHead>
                <TableHead>Unpaid fines</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((m) => {
                const block = memberDeleteBlock(db, m.id);
                const owed = unpaidTotal(db, m.id);
                return (
                  <TableRow key={m.id}>
                    <TableCell>
                      <div className="flex min-w-48 items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
                          {initials(m.name)}
                        </span>
                        <div>
                          <p className="font-medium">{m.name}</p>
                          <p className="text-xs text-muted-foreground">{m.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{m.phone || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(m.joinedAt)}</TableCell>
                    <TableCell className="tabular-nums">
                      {activeLoans(db, m.id).length} of {RULES.maxActiveLoans}
                    </TableCell>
                    <TableCell>
                      {owed > 0 ? (
                        <StatusBadge tone="red">{money(owed)}</StatusBadge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {m.status === "active" ? (
                        <StatusBadge tone="green">Active</StatusBadge>
                      ) : (
                        <StatusBadge tone="red">Suspended</StatusBadge>
                      )}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${m.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl">
                          <DropdownMenuItem
                            onSelect={() =>
                              setEditing({
                                id: m.id,
                                form: { name: m.name, email: m.email, phone: m.phone, password: "" },
                              })
                            }
                          >
                            <Pencil /> Edit
                          </DropdownMenuItem>
                          {m.status === "active" ? (
                            <DropdownMenuItem onSelect={() => setConfirm({ id: m.id, kind: "suspend" })}>
                              <Ban /> Suspend
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onSelect={() =>
                                report(library.setMemberStatus(m.id, "active"), `${m.name} reactivated`)
                              }
                            >
                              <CircleCheck /> Reactivate
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            disabled={!!block}
                            onSelect={() => setConfirm({ id: m.id, kind: "delete" })}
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
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing?.id ? "Edit member" : "Add member"}</DialogTitle>
            <DialogDescription>
              {editing?.id
                ? "Leave the password empty to keep the current one."
                : "The member signs in with this email and password."}
            </DialogDescription>
          </DialogHeader>
          {editing ? (
            <form onSubmit={save} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="m-name">Full name</Label>
                <Input id="m-name" required value={editing.form.name} onChange={(e) => set("name", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="m-email">Email</Label>
                <Input id="m-email" type="email" required value={editing.form.email} onChange={(e) => set("email", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="m-phone">Phone</Label>
                <Input id="m-phone" value={editing.form.phone} onChange={(e) => set("phone", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="m-password">Password</Label>
                <Input
                  id="m-password"
                  type="password"
                  autoComplete="new-password"
                  required={!editing.id}
                  value={editing.form.password}
                  onChange={(e) => set("password", e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit">{editing.id ? "Save changes" : "Add member"}</Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={
          confirm?.kind === "delete"
            ? `Delete ${target?.name ?? "member"}?`
            : `Suspend ${target?.name ?? "member"}?`
        }
        description={
          confirm?.kind === "delete"
            ? "Their account is removed and any open reservations are cancelled."
            : "They can still sign in and pay fines, but can't borrow, renew or reserve."
        }
        confirmLabel={confirm?.kind === "delete" ? "Delete member" : "Suspend member"}
        destructive
        onConfirm={() => {
          if (!confirm) return;
          if (confirm.kind === "delete") report(library.deleteMember(confirm.id), "Member deleted");
          else report(library.setMemberStatus(confirm.id, "suspended"), "Member suspended");
          setConfirm(null);
        }}
      />
    </>
  );
}
