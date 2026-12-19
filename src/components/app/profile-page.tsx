import { LogOut, Moon, RotateCcw, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { fmtDate, initials } from "@/lib/library/format";
import { library } from "@/lib/library/store";
import { setDark, useDark } from "@/lib/theme";
import { PageHeader } from "./bits";
import { ConfirmDialog } from "./confirm-dialog";
import { useLibrary } from "./library-context";
import { StatusBadge } from "./status-badge";

export function ProfilePage() {
  const { user } = useLibrary();
  const dark = useDark();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [confirmReset, setConfirmReset] = useState(false);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const out = library.updateProfile(name, phone);
    if (out.ok) toast.success("Profile updated");
    else toast.error(out.reason);
  };

  return (
    <>
      <PageHeader title="Profile" description="Your account details and app settings." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-lg font-semibold text-primary-foreground">
              {initials(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{user.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <StatusBadge tone="indigo">
                  {user.role === "librarian" ? "Librarian" : "Member"}
                </StatusBadge>
                {user.status === "suspended" ? <StatusBadge tone="red">Suspended</StatusBadge> : null}
                <span>Joined {fmtDate(user.joinedAt)}</span>
              </div>
            </div>
          </div>
          <form onSubmit={save} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={user.email} disabled />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">
                <Save /> Save changes
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="font-semibold">Appearance</h2>
            <div className="mt-4 flex items-center justify-between gap-4">
              <Label htmlFor="dark" className="flex items-center gap-2 font-normal">
                <Moon className="size-4 text-muted-foreground" /> Dark mode
              </Label>
              <Switch id="dark" checked={dark} onCheckedChange={setDark} />
            </div>
          </Card>
          <Card className="p-6">
            <h2 className="font-semibold">Demo data</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Everything is saved in this browser only. Resetting restores the original sample
              books, members, loans and fines.
            </p>
            <Button variant="outline" className="mt-4 w-full" onClick={() => setConfirmReset(true)}>
              <RotateCcw /> Reset demo data
            </Button>
          </Card>
          <Button variant="ghost" className="w-full" onClick={() => library.logout()}>
            <LogOut /> Sign out
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset demo data?"
        description="All changes made in this browser will be replaced with the original sample data. Accounts you registered will be removed."
        confirmLabel="Reset data"
        destructive
        onConfirm={() => {
          library.resetDemo();
          toast.success("Demo data restored");
        }}
      />
    </>
  );
}
