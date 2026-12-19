import { Link, Navigate } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  BookCopy,
  BookMarked,
  CalendarClock,
  History,
  LayoutDashboard,
  Library,
  LogOut,
  type LucideIcon,
  Menu,
  Moon,
  Receipt,
  Sun,
  Undo2,
  User as UserIcon,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { initials } from "@/lib/library/format";
import { noticesFor } from "@/lib/library/notifications";
import { library, useApp } from "@/lib/library/store";
import type { Role } from "@/lib/library/types";
import { setDark, useDark } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { PageLoader } from "./bits";
import { LibraryContext } from "./library-context";
import { Logo } from "./logo";

const MEMBER_NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, primary: true },
  { to: "/catalog", label: "Catalog", icon: Library, primary: true },
  { to: "/loans", label: "My Loans", icon: BookMarked, primary: true },
  { to: "/reservations", label: "Reservations", icon: CalendarClock, primary: false },
  { to: "/fines", label: "My Fines", icon: Receipt, primary: true },
  { to: "/history", label: "History", icon: History, primary: false },
  { to: "/profile", label: "Profile", icon: UserIcon, primary: false },
] as const;

const LIBRARIAN_NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, primary: true },
  { to: "/admin/books", label: "Books", icon: BookCopy, primary: true },
  { to: "/admin/members", label: "Members", icon: Users, primary: false },
  { to: "/admin/issue", label: "Issue Book", icon: ArrowLeftRight, primary: true },
  { to: "/admin/return", label: "Return Book", icon: Undo2, primary: true },
  { to: "/admin/reports", label: "Reports", icon: BarChart3, primary: false },
  { to: "/admin/profile", label: "Profile", icon: UserIcon, primary: false },
] as const;

type NavItem = (typeof MEMBER_NAV)[number] | (typeof LIBRARIAN_NAV)[number];

const toneDot = { red: "bg-destructive", yellow: "bg-warning", green: "bg-success" };

function SideLink({ item, onClick }: { item: NavItem; onClick?: () => void }) {
  const Icon: LucideIcon = item.icon;
  return (
    <Link
      to={item.to}
      activeOptions={{ exact: item.to === "/admin" }}
      {...(onClick ? { onClick } : {})}
      className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground data-[status=active]:bg-primary-soft data-[status=active]:text-primary"
    >
      <Icon className="size-4 shrink-0" />
      {item.label}
    </Link>
  );
}

export function AppShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const app = useApp();
  const dark = useDark();
  const [moreOpen, setMoreOpen] = useState(false);
  const user = app?.db.users.find((u) => u.id === app.userId);
  const context = useMemo(
    () => (app && user ? { db: app.db, user, now: new Date() } : null),
    [app, user],
  );

  if (!app) return <PageLoader />;
  if (!user || !context) return <Navigate to="/login" />;
  if (user.role !== role) return <Navigate to={user.role === "librarian" ? "/admin" : "/dashboard"} />;

  const nav: readonly NavItem[] = role === "librarian" ? LIBRARIAN_NAV : MEMBER_NAV;
  const profileTo = role === "librarian" ? "/admin/profile" : "/profile";
  const notices = noticesFor(app.db, user, context.now);

  return (
    <LibraryContext.Provider value={context}>
      <div className="min-h-screen bg-background">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-sidebar lg:flex">
          <div className="flex h-16 items-center px-5">
            <Link to={role === "librarian" ? "/admin" : "/dashboard"}>
              <Logo />
            </Link>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Main">
            <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
              {role === "librarian" ? "Librarian" : "Member"}
            </p>
            {nav.map((item) => (
              <SideLink key={item.to} item={item} />
            ))}
          </nav>
          <div className="border-t p-3">
            <div className="flex items-center gap-3 rounded-xl px-2 py-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
                {initials(user.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
          </div>
        </aside>

        <div className="lg:pl-64">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <Link to={role === "librarian" ? "/admin" : "/dashboard"} className="lg:hidden">
              <Logo />
            </Link>
            <span className="hidden text-sm text-muted-foreground lg:block">
              Welcome back, <span className="font-medium text-foreground">{user.name}</span>
            </span>
            <div className="flex items-center gap-1">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative rounded-full"
                    aria-label={`Notifications (${notices.length})`}
                  >
                    <Bell />
                    {notices.length > 0 ? (
                      <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-brand-accent px-1 text-[10px] font-semibold leading-4 text-brand-accent-foreground">
                        {notices.length}
                      </span>
                    ) : null}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 rounded-2xl p-0">
                  <div className="border-b px-4 py-3">
                    <p className="text-sm font-semibold">Notifications</p>
                  </div>
                  {notices.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                      You're all caught up.
                    </p>
                  ) : (
                    <ul className="max-h-80 divide-y overflow-y-auto">
                      {notices.map((n) => (
                        <li key={n.id} className="flex gap-3 px-4 py-3">
                          <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", toneDot[n.tone])} />
                          <div className="min-w-0">
                            <p className="text-sm font-medium">{n.title}</p>
                            <p className="text-xs text-muted-foreground">{n.body}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </PopoverContent>
              </Popover>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                onClick={() => setDark(!dark)}
              >
                {dark ? <Sun /> : <Moon />}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="ml-1 grid size-9 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Account menu"
                  >
                    {initials(user.name)}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-xl">
                  <DropdownMenuLabel>
                    <p className="truncate text-sm">{user.name}</p>
                    <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to={profileTo}>
                      <UserIcon /> Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => library.logout()}>
                    <LogOut /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
            {children}
          </main>
        </div>

        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        >
          {nav
            .filter((i) => i.primary)
            .map((item) => {
              const Icon: LucideIcon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  activeOptions={{ exact: item.to === "/admin" }}
                  className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground data-[status=active]:text-primary"
                >
                  <Icon className="size-5" />
                  <span className="max-w-full truncate px-1">{item.label.replace("My ", "")}</span>
                </Link>
              );
            })}
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground">
                <Menu className="size-5" />
                More
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl">
              <SheetHeader>
                <SheetTitle>More</SheetTitle>
              </SheetHeader>
              <div className="space-y-1 px-2 pb-6">
                {nav
                  .filter((i) => !i.primary)
                  .map((item) => (
                    <SideLink key={item.to} item={item} onClick={() => setMoreOpen(false)} />
                  ))}
                <button
                  onClick={() => library.logout()}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent"
                >
                  <LogOut className="size-4" /> Sign out
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </nav>
      </div>
    </LibraryContext.Provider>
  );
}
